
const $ = id => document.getElementById(id);

const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const VALUES = { A: 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9, "10": 10, J: 11, Q: 12, K: 13 };

let players = [];
let deck = [];
let discardPile = [];
let indicator = null;
let gameJokerIds = new Set();
let jokerRank = null;
let extraJokerRank = null;
let extraJokerSuit = null;
let currentPlayer = 0;
let round = 1;
let selectedIds = [];
let groups = [];
let phase = "setup";
let hasDrawn = false;
let timerValue = 30;
let timerInterval = null;
let roundFinished = false;
let roundScores = [];
let totalScores = [];
let busy = false;

function makeDeck() {
  const cards = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cards.push({
        id: `${rank}${suit}`,
        rank,
        suit,
        realJoker: false
      });
    }
  }
  cards.push({ id: "REAL_JOKER", rank: "JOKER", suit: "★", realJoker: true });
  return shuffle(cards);
}

function shuffle(array) {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nextRank(rank) {
  return RANKS[(RANKS.indexOf(rank) + 1) % RANKS.length];
}

function cardValue(card) {
  if (card.realJoker) return indicator ? VALUES[indicator.rank] : 0;
  if (gameJokerIds.has(card.id)) return 14;
  return VALUES[card.rank];
}

function isWild(card) {
  return card.realJoker || gameJokerIds.has(card.id);
}

function isRed(card) {
  return card.suit === "♥" || card.suit === "♦";
}

function createCardElement(card, options = {}) {
  const el = document.createElement("div");
  el.className = `card ${isRed(card) ? "red" : "black"}`;
  if (options.selected) el.classList.add("selected");
  if (options.grouped) el.classList.add("grouped");

  const rank = card.realJoker ? "JOKER" : card.rank;
  const suit = card.realJoker ? "★" : card.suit;
  el.innerHTML = `
    <span class="corner">${rank}<br>${suit}</span>
    <span class="suit">${suit}</span>
    <span class="corner bottom">${rank}<br>${suit}</span>
  `;
  return el;
}

function buildNameInputs() {
  const count = Number($("playerCount").value);
  $("nameInputs").innerHTML = "";
  for (let i = 0; i < count; i++) {
    const input = document.createElement("input");
    input.className = "name-input";
    input.id = `playerName${i}`;
    input.placeholder = i === 0 ? "Your name" : `Player ${i + 1} name (optional)`;
    input.maxLength = 16;
    if (i === 0) input.value = "You";
    $("nameInputs").appendChild(input);
  }
}

$("playerCount").addEventListener("change", buildNameInputs);
buildNameInputs();

$("startBtn").addEventListener("click", () => {
  const count = Number($("playerCount").value);
  players = [];
  for (let i = 0; i < count; i++) {
    const entered = $(`playerName${i}`).value.trim();
    players.push({
      name: entered || (i === 0 ? "You" : `Player ${i + 1}`),
      hand: [],
      total: 0,
      isHuman: i === 0
    });
  }

  totalScores = players.map(() => 0);
  round = 1;
  $("setupScreen").classList.add("hidden");
  $("gameScreen").classList.remove("hidden");
  startRound();
});

function startRound() {
  stopTimer();
  busy = false;
  roundFinished = false;
  deck = makeDeck();
  discardPile = [];
  gameJokerIds = new Set();
  groups = [];
  selectedIds = [];
  hasDrawn = false;
  phase = "draw";
  roundScores = players.map(() => 0);

  players.forEach(player => {
    player.hand = deck.splice(0, 7);
  });

  indicator = deck.shift();
  while (indicator.realJoker && deck.length) {
    deck.push(indicator);
    indicator = deck.shift();
  }

  setGameJokers();
  discardPile.push(deck.shift());

  currentPlayer = 0;
  updateDisplay();
  setStatus("Your turn: draw one card from the deck or take the top discard.");
  $("timerBox").classList.remove("warning");
}

function setGameJokers() {
  jokerRank = nextRank(indicator.rank);
  extraJokerRank = jokerRank === "A" ? "2" : "A";
  extraJokerSuit = players.length === 5 ? indicator.suit : null;

  for (const player of players) {
    for (const card of player.hand) {
      if (card.rank === jokerRank) gameJokerIds.add(card.id);
      if (
        players.length === 5 &&
        card.rank === extraJokerRank &&
        card.suit === extraJokerSuit
      ) {
        gameJokerIds.add(card.id);
      }
    }
  }

  for (const card of deck) {
    if (card.rank === jokerRank) gameJokerIds.add(card.id);
    if (
      players.length === 5 &&
      card.rank === extraJokerRank &&
      card.suit === extraJokerSuit
    ) {
      gameJokerIds.add(card.id);
    }
  }

  for (const card of discardPile) {
    if (card.rank === jokerRank) gameJokerIds.add(card.id);
    if (
      players.length === 5 &&
      card.rank === extraJokerRank &&
      card.suit === extraJokerSuit
    ) {
      gameJokerIds.add(card.id);
    }
  }
}

function setStatus(message) {
  $("status").textContent = message;
}

function updateDisplay() {
  $("roundLabel").textContent = `ROUND ${round} / 5`;
  $("scoreRound").textContent = `Round ${round}`;
  $("humanName").textContent = players[0]?.name || "You";
  $("handCount").textContent = `${players[0]?.hand.length || 0} cards`;
  $("deckCount").textContent = `${deck.length} cards`;
  $("discardCount").textContent = `${discardPile.length} cards`;

  if (indicator) {
    $("indicatorCard").replaceChildren(createCardElement(indicator));
    $("jokerInfo").textContent =
      players.length === 5
        ? `All ${jokerRank}s + ${extraJokerRank}${extraJokerSuit}`
        : `All four suits of ${jokerRank}`;
  }

  const topDiscard = discardPile[discardPile.length - 1];
  const discardButton = $("discardPile");
  discardButton.innerHTML = "";
  if (topDiscard) {
    discardButton.appendChild(createCardElement(topDiscard));
    discardButton.disabled = phase !== "draw" || currentPlayer !== 0 || hasDrawn || busy;
  } else {
    discardButton.textContent = "—";
    discardButton.disabled = true;
  }

  const handArea = $("hand");
  handArea.innerHTML = "";
  const groupedIds = new Set(groups.flatMap(group => group.ids));

  players[0].hand.forEach(card => {
    const el = createCardElement(card, {
      selected: selectedIds.includes(card.id),
      grouped: groupedIds.has(card.id)
    });
    el.addEventListener("click", () => selectCard(card.id));
    handArea.appendChild(el);
  });

  renderOpponents();
  renderGroups();
  renderScoreboard();

  const canDraw = phase === "draw" && currentPlayer === 0 && !hasDrawn && !busy;
  $("drawDeckBtn").disabled = !canDraw || deck.length === 0;
  $("drawDiscardBtn").disabled = !canDraw || discardPile.length === 0;
  $("discardBtn").disabled = phase !== "discard" || currentPlayer !== 0 || selectedIds.length !== 1 || busy;
  $("group3Btn").disabled = phase !== "arrange" || selectedIds.length !== 3;
  $("group4Btn").disabled = phase !== "arrange" || selectedIds.length !== 4;
  $("clearGroupsBtn").disabled = groups.length === 0;
  $("declareBtn").disabled = phase !== "arrange" || busy;
  $("finishTurnBtn").disabled = phase !== "arrange" || busy;

  $("turnLabel").textContent = currentPlayer === 0 ? "Your turn" : `${players[currentPlayer].name}'s turn`;
}

function renderOpponents() {
  const area = $("opponents");
  area.innerHTML = "";
  players.slice(1).forEach((player, index) => {
    const realIndex = index + 1;
    const box = document.createElement("div");
    box.className = "opponent";
    if (currentPlayer === realIndex) box.classList.add("active");
    box.innerHTML = `
      <div class="avatar">👤</div>
      <strong>${escapeHTML(player.name)}</strong>
      <div class="opponent-count">${player.hand.length} cards</div>
      <div class="opponent-count">Score: ${totalScores[realIndex] || 0}</div>
    `;
    area.appendChild(box);
  });
}

function renderGroups() {
  const area = $("groups");
  area.innerHTML = "";

  if (!groups.length) {
    area.innerHTML = '<p class="empty-groups">No groups created yet. Select cards in your hand to make a group.</p>';
    return;
  }

  groups.forEach((group, index) => {
    const box = document.createElement("div");
    box.className = "group-box";
    const title = document.createElement("div");
    title.className = "group-title";
    title.innerHTML = `<span>GROUP ${index + 1} · ${group.ids.length} CARDS</span>`;
    const cards = document.createElement("div");
    cards.className = "group-cards";

    group.ids.forEach(id => {
      const card = players[0].hand.find(c => c.id === id);
      if (card) cards.appendChild(createCardElement(card));
    });

    const remove = document.createElement("button");
    remove.className = "remove-group";
    remove.textContent = "Remove group";
    remove.addEventListener("click", () => {
      groups.splice(index, 1);
      selectedIds = [];
      updateDisplay();
      setStatus("Group removed. You can select those cards again.");
    });

    box.append(title, cards, remove);
    area.appendChild(box);
  });
}

function renderScoreboard() {
  const area = $("scoreboard");
  area.innerHTML = `
    <div class="score-row header">
      <span>PLAYER</span><span>ROUND</span><span>TOTAL</span>
    </div>
  `;
  players.forEach((player, index) => {
    const row = document.createElement("div");
    row.className = "score-row";
    row.innerHTML = `
      <span>${escapeHTML(player.name)}</span>
      <span>${roundScores[index] ?? 0}</span>
      <span>${totalScores[index] ?? 0}</span>
    `;
    area.appendChild(row);
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

function selectCard(id) {
  if (currentPlayer !== 0 || busy || roundFinished) return;

  if (phase === "discard") {
    selectedIds = selectedIds.includes(id) ? [] : [id];
    updateDisplay();
    setStatus(selectedIds.length
      ? "Card selected. Press Discard selected."
      : "Select one card to discard.");
    return;
  }

  if (phase === "arrange") {
    const grouped = groups.some(group => group.ids.includes(id));
    if (grouped) {
      setStatus("That card is already in a group. Remove the group first to rearrange it.");
      return;
    }
    selectedIds = selectedIds.includes(id)
      ? selectedIds.filter(item => item !== id)
      : [...selectedIds, id];
    updateDisplay();
    setStatus(`${selectedIds.length} card(s) selected for grouping.`);
  }
}

$("drawDeckBtn").addEventListener("click", () => drawCard("deck"));
$("drawDiscardBtn").addEventListener("click", () => drawCard("discard"));
$("discardPile").addEventListener("click", () => drawCard("discard"));

function drawCard(source) {
  if (phase !== "draw" || currentPlayer !== 0 || hasDrawn || busy) return;

  let card;
  if (source === "deck") {
    if (!deck.length) {
      reshuffleDiscardIntoDeck();
      if (!deck.length) return;
    }
    card = deck.pop();
  } else {
    card = discardPile.pop();
    if (!card) return;
  }

  players[0].hand.push(card);
  hasDrawn = true;
  phase = "discard";
  selectedIds = [];
  groups = [];
  startTimer();
  updateDisplay();
  setStatus("You drew a card. Select exactly one card and discard it within 30 seconds.");
}

function reshuffleDiscardIntoDeck() {
  if (discardPile.length <= 1) return;
  const top = discardPile.pop();
  deck = shuffle([...deck, ...discardPile]);
  discardPile = [top];
  setStatus("Draw pile reshuffled from the discard pile.");
}

function startTimer() {
  stopTimer();
  timerValue = 30;
  updateTimer();
  timerInterval = setInterval(() => {
    timerValue--;
    updateTimer();
    if (timerValue <= 0) {
      stopTimer();
      autoDiscard();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
}

function updateTimer() {
  $("timer").textContent = timerValue;
  $("timerBox").classList.toggle("warning", timerValue <= 10);
}

function autoDiscard() {
  if (phase !== "discard" || currentPlayer !== 0 || !hasDrawn) return;

  const hand = players[0].hand;
  const candidates = hand.filter(card => !isWild(card));
  const pool = candidates.length ? candidates : hand;
  pool.sort((a, b) => cardValue(b) - cardValue(a));
  const card = pool[0];

  selectedIds = [card.id];
  updateDisplay();
  discardSelectedCard(true);
  setStatus(`Time is up! ${card.rank}${card.suit} was automatically discarded.`);
}

$("discardBtn").addEventListener("click", () => discardSelectedCard(false));

function discardSelectedCard(automatic) {
  if (phase !== "discard" || currentPlayer !== 0 || !hasDrawn) return;
  if (selectedIds.length !== 1) {
    setStatus("Please select exactly one card to discard.");
    return;
  }

  const id = selectedIds[0];
  const hand = players[0].hand;
  const index = hand.findIndex(card => card.id === id);
  if (index < 0) {
    selectedIds = [];
    updateDisplay();
    setStatus("That card is no longer in your hand. Select another card.");
    return;
  }

  const [card] = hand.splice(index, 1);
  discardPile.push(card);
  stopTimer();
  selectedIds = [];
  hasDrawn = false;
  phase = "arrange";
  groups = [];
  updateDisplay();
  setStatus(automatic
    ? "Automatic discard complete. Arrange your 7 cards or finish your turn."
    : "Card discarded. Arrange your 7 cards, declare, or finish your turn.");
}

$("group3Btn").addEventListener("click", () => createGroup(3));
$("group4Btn").addEventListener("click", () => createGroup(4));

function createGroup(size) {
  if (phase !== "arrange" || selectedIds.length !== size) return;

  const alreadyGrouped = new Set(groups.flatMap(group => group.ids));
  if (selectedIds.some(id => alreadyGrouped.has(id))) {
    setStatus("A selected card is already in another group.");
    return;
  }

  const cards = selectedIds.map(id => players[0].hand.find(card => card.id === id));
  if (cards.some(card => !card) || !isValidGroup(cards)) {
    setStatus("Invalid group. Make a valid sequence or set. Jokers can fill missing cards.");
    return;
  }

  if (groups.some(group => group.ids.length === size)) {
    setStatus(`You already have a group of ${size}. Remove it before creating another.`);
    return;
  }

  groups.push({ ids: [...selectedIds] });
  selectedIds = [];
  updateDisplay();
  setStatus(`Valid group of ${size} created.`);
}

$("clearGroupsBtn").addEventListener("click", () => {
  groups = [];
  selectedIds = [];
  updateDisplay();
  setStatus("All groups cleared. You can arrange your cards again.");
});

function isValidGroup(cards) {
  if (cards.length !== 3 && cards.length !== 4) return false;

  const wilds = cards.filter(isWild);
  const natural = cards.filter(card => !isWild(card));
  if (!natural.length) return true;

  if (isSet(natural, wilds.length)) return true;
  if (isSequence(natural, wilds.length)) return true;
  return false;
}

function isSet(natural, wildCount) {
  const rank = natural[0].rank;
  if (!natural.every(card => card.rank === rank)) return false;
  const suits = new Set(natural.map(card => card.suit));
  if (suits.size !== natural.length) return false;
  return natural.length + wildCount <= 4;
}

function isSequence(natural, wildCount) {
  const suit = natural[0].suit;
  if (!natural.every(card => card.suit === suit)) return false;

  const values = natural.map(card => VALUES[card.rank]).sort((a, b) => a - b);
  if (new Set(values).size !== values.length) return false;

  let gaps = 0;
  for (let i = 1; i < values.length; i++) {
    gaps += values[i] - values[i - 1] - 1;
  }
  const span = values[values.length - 1] - values[0] + 1;
  return gaps <= wildCount && span <= cardsLengthLimit(natural.length + wildCount);
}

function cardsLengthLimit(total) {
  return total;
}

function getArrangementFromIds() {
  if (groups.length !== 2) return null;
  const sizes = groups.map(group => group.ids.length).sort((a, b) => a - b);
  if (sizes[0] !== 3 || sizes[1] !== 4) return null;

  const allIds = groups.flatMap(group => group.ids);
  const handIds = players[0].hand.map(card => card.id);
  if (new Set(allIds).size !== 7 || handIds.length !== 7) return null;
  if (!handIds.every(id => allIds.includes(id))) return null;

  const groupCards = groups.map(group =>
    group.ids.map(id => players[0].hand.find(card => card.id === id))
  );
  if (!groupCards.every(isValidGroup)) return null;
  return groupCards;
}

$("declareBtn").addEventListener("click", () => {
  if (phase !== "arrange" || busy) return;
  const arrangement = getArrangementFromIds();
  if (!arrangement) {
    setStatus("To declare, arrange all 7 cards into exactly one valid group of 3 and one valid group of 4.");
    return;
  }
  finishRound(0, "You declared a valid 4 + 3 arrangement!");
});

$("finishTurnBtn").addEventListener("click", () => {
  if (phase !== "arrange" || busy) return;
  groups = [];
  selectedIds = [];
  nextTurn();
});

function nextTurn() {
  stopTimer();
  hasDrawn = false;
  selectedIds = [];
  groups = [];
  currentPlayer = (currentPlayer + 1) % players.length;

  if (currentPlayer === 0) {
    phase = "draw";
    updateDisplay();
    setStatus("Your turn: draw one card from the deck or take the top discard.");
  } else {
    phase = "bot";
    updateDisplay();
    setTimeout(botTurn, 650);
  }
}

function botTurn() {
  if (roundFinished || currentPlayer === 0) return;
  const player = players[currentPlayer];

  if (!deck.length) reshuffleDiscardIntoDeck();
  const takeDiscard = discardPile.length > 0 && Math.random() < 0.28;
  const drawn = takeDiscard ? discardPile.pop() : deck.pop();

  if (drawn) player.hand.push(drawn);

  const arrangement = findFullArrangement(player.hand);
  if (arrangement && Math.random() < 0.65) {
    finishRound(currentPlayer, `${player.name} declared a valid arrangement!`);
    return;
  }

  const choices = player.hand.filter(card => !isWild(card));
  const pool = choices.length ? choices : player.hand;
  pool.sort((a, b) => cardValue(b) - cardValue(a));
  const discard = pool[0];
  player.hand = player.hand.filter(card => card.id !== discard.id);
  discardPile.push(discard);

  currentPlayer = (currentPlayer + 1) % players.length;
  if (currentPlayer === 0) {
    phase = "draw";
    updateDisplay();
    setStatus("Your turn: draw one card from the deck or take the top discard.");
  } else {
    updateDisplay();
    setTimeout(botTurn, 650);
  }
}

function combinations(items, size) {
  const result = [];
  function build(start, chosen) {
    if (chosen.length === size) {
      result.push([...chosen]);
      return;
    }
    for (let i = start; i <= items.length - (size - chosen.length); i++) {
      chosen.push(items[i]);
      build(i + 1, chosen);
      chosen.pop();
    }
  }
  build(0, []);
  return result;
}

function findFullArrangement(hand) {
  if (hand.length !== 7) return null;
  for (const three of combinations(hand, 3)) {
    const threeIds = new Set(three.map(card => card.id));
    const four = hand.filter(card => !threeIds.has(card.id));
    if (isValidGroup(three) && isValidGroup(four)) {
      return [three, four];
    }
  }
  return null;
}

function finishRound(declarerIndex, message) {
  if (roundFinished) return;
  roundFinished = true;
  busy = true;
  stopTimer();

  players.forEach((player, index) => {
    if (index === declarerIndex) {
      roundScores[index] = 0;
    } else {
      roundScores[index] = calculatePenalty(player.hand);
    }
    totalScores[index] += roundScores[index];
  });

  updateDisplay();
  const sorted = players.map((player, index) => ({
    name: player.name,
    score: roundScores[index],
    total: totalScores[index]
  }));

  $("modalTitle").textContent = `Round ${round} result`;
  $("modalBody").innerHTML = `
    <p>${escapeHTML(message)}</p>
    ${sorted.map(player => `
      <p><strong>${escapeHTML(player.name)}</strong>: ${player.score} points this round · ${player.total} total</p>
    `).jo

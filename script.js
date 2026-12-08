
"use strict";

// ========================================
// GAME VARIABLES
// ========================================

const suits = ["♥", "♦", "♣", "♠"];
const ranks = [
  "A", "2", "3", "4", "5", "6", "7",
  "8", "9", "10", "J", "Q", "K"
];

let deck = [];
let players = [];
let discardPile = [];

let currentPlayer = 0;
let numberOfPlayers = 2;
let roundNumber = 1;

let hasDrawn = false;
let roundOver = false;
let gameOver = false;

let selectedIds = [];
let arrangedGroups = [];

let cardIdCounter = 0;
let indicatorCard = null;
let jokerRank = null;
let extraJokerRank = null;
let extraJokerSuit = null;


// ========================================
// DECK AND CARD FUNCTIONS
// ========================================

function createDeck() {
  deck = [];
  cardIdCounter = 0;

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        id: ++cardIdCounter,
        rank,
        suit,
        isRealJoker: false
      });
    }
  }

  deck.push({
    id: ++cardIdCounter,
    rank: "JOKER",
    suit: "★",
    isRealJoker: true
  });
}

function shuffleDeck() {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

function cardName(card) {
  return card.isRealJoker
    ? "REAL JOKER"
    : card.rank + card.suit;
}

function getCardValue(rank) {
  const values = {
    A: 1, "2": 2, "3": 3, "4": 4,
    "5": 5, "6": 6, "7": 7, "8": 8,
    "9": 9, "10": 10, J: 11, Q: 12, K: 13
  };

  return values[rank] || 0;
}

function getNextRank(rank) {
  const index = ranks.indexOf(rank);
  return ranks[(index + 1) % ranks.length];
}


// ========================================
// JOKER RULES
// ========================================

function setGameJokers(card) {
  jokerRank = getNextRank(card.rank);

  extraJokerRank = jokerRank === "A" ? "2" : "A";

  extraJokerSuit = numberOfPlayers === 5
    ? card.suit
    : null;
}

function isGameJoker(card) {
  if (card.isRealJoker) return false;

  if (card.rank === jokerRank) return true;

  if (
    numberOfPlayers === 5 &&
    card.rank === extraJokerRank &&
    card.suit === extraJokerSuit
  ) {
    return true;
  }

  return false;
}

function isWildCard(card) {
  return card.isRealJoker || isGameJoker(card);
}

function jokerDescription() {
  let message =
    "Indicator: " + cardName(indicatorCard) +
    " | All four " + jokerRank + "s are Jokers";

  if (numberOfPlayers === 5) {
    message +=
      " | Extra: " + extraJokerRank + extraJokerSuit;
  }

  return message;
}


// ========================================
// START GAME AND ROUND
// ========================================

function startGame() {
  numberOfPlayers = Number(
    document.getElementById("playerCount").value
  );

  players = [];
  roundNumber = 1;
  gameOver = false;

  for (let i = 0; i < numberOfPlayers; i++) {
    players.push({
      name: i === 0 ? "You" : "Player " + (i + 1),
      hand: [],
      roundScore: 0,
      totalScore: 0
    });
  }

  document.getElementById("setup").hidden = true;
  document.getElementById("gameTable").hidden = false;

  startRound();
}

function startRound() {
  createDeck();
  shuffleDeck();

  discardPile = [];
  indicatorCard = null;

  currentPlayer = 0;
  hasDrawn = false;
  roundOver = false;

  selectedIds = [];
  arrangedGroups = [];

  jokerRank = null;
  extraJokerRank = null;
  extraJokerSuit = null;

  for (const player of players) {
    player.hand = [];
    player.roundScore = 0;
  }

  // Deal seven cards to each player.
  for (let i = 0; i < 7; i++) {
    for (const player of players) {
      player.hand.push(deck.pop());
    }
  }

  // Turn a non-real-Joker card face up.
  let openingCard = deck.pop();

  while (openingCard && openingCard.isRealJoker) {
    deck.unshift(openingCard);
    openingCard = deck.pop();
  }

  indicatorCard = openingCard;
  discardPile.push(openingCard);

  setGameJokers(indicatorCard);

  document.getElementById("roundLabel").textContent =
    "Round " + roundNumber + " of 5";

  document.getElementById("roundResult").hidden = true;
  document.getElementById("arrangementMessage").textContent = "";

  showMessage("Your turn. Draw one card.");

  updateDisplay();
}


// ========================================
// DISCARD PILE AND DRAWING
// ========================================

function recycleDiscardPile() {
  if (deck.length > 0 || discardPile.length <= 1) {
    return;
  }

  const topCard = discardPile.pop();

  deck = discardPile;
  discardPile = [topCard];

  shuffleDeck();
}

function clearArrangement() {
  arrangedGroups = [];
  selectedIds = [];

  document.getElementById("arrangementMessage").textContent =
    "Your previous groups were cleared because your hand changed.";
}

function drawFromDeck() {
  if (roundOver || currentPlayer !== 0 || hasDrawn) return;

  recycleDiscardPile();

  if (deck.length === 0) {
    showMessage("No cards left in the deck.");
    return;
  }

  clearArrangement();

  players[0].hand.push(deck.pop());
  hasDrawn = true;
  selectedIds = [];

  showMessage("You drew a card. Select exactly one card to discard.");

  updateDisplay();
}

function drawFromDiscard() {
  if (roundOver || currentPlayer !== 0 || hasDrawn) return;

  if (discardPile.length === 0) {
    showMessage("Discard pile is empty.");
    return;
  }

  clearArrangement();

  // Only the top discard card can be taken.
  players[0].hand.push(discardPile.pop());

  hasDrawn = true;
  selectedIds = [];

  showMessage("You took the top discard. Select one card to discard.");

  updateDisplay();
}


// ========================================
// CARD SELECTION
// ========================================

function getGroupedCardIds() {
  return arrangedGroups.flatMap(group => group.ids);
}

function selectCard(index) {
  if (roundOver || currentPlayer !== 0) return;

  const hand = players[0].hand;
  const card = hand[index];

  if (!card) return;

  // After drawing, selection is only for discarding.
  if (hasDrawn) {
    if (selectedIds.includes(card.id)) {
      selectedIds = [];
    } else {
      selectedIds = [card.id];
    }

    updateDisplay();
    return;
  }

  // Before drawing, selection is for making groups.
  if (hand.length !== 7) return;

  const groupedIds = getGroupedCardIds();

  if (groupedIds.includes(card.id)) {
    showMessage("This card is already in a group. Remove that group first.");
    return;
  }

  if (selectedIds.includes(card.id)) {
    selectedIds = selectedIds.filter(id => id !== card.id);
  } else {
    selectedIds.push(card.id);
  }

  showMessage(
    selectedIds.length + " card(s) selected for grouping."
  );

  updateDisplay();
}

function clearSelection() {
  selectedIds = [];
  updateDisplay();
  showMessage("Selection cleared.");
}


// ========================================
// DISCARD SELECTED CARD
// ========================================

function discardSelectedCard() {
  if (roundOver || currentPlayer !== 0) return;

  if (!hasDrawn) {
    showMessage("Draw a card before discarding.");
    return;
  }

  if (selectedIds.length !== 1) {
    showMessage("Select exactly one card to discard.");
    return;
  }

  const hand = players[0].hand;
  const index = hand.findIndex(card => card.id === selectedIds[0]);

  if (index === -1) {
    showMessage("Selected card not found. Select again.");
    selectedIds = [];
    updateDisplay();
    return;
  }

  const removed = hand.splice(index, 1)[0];

  discardPile.push(removed);

  selectedIds = [];
  hasDrawn = false;
  arrangedGroups = [];

  showMessage(
    "You discarded " + cardName(removed) +
    ". Arrange your cards or end your turn."
  );

  updateDisplay();
}


// ========================================
// VALID SEQUENCES, TRIOS AND FOURS
// ========================================

function isSequence(cards) {
  if (cards.length !== 3 && cards.length !== 4) {
    return false;
  }

  const normal = cards.filter(card => !isWildCard(card));
  const jokerCount = cards.length - normal.length;

  if (normal.length === 0) return true;

  const suit = normal[0].suit;

  if (!normal.every(card => card.suit === suit)) {
    return false;
  }

  const values = normal
    .map(card => getCardValue(card.rank))
    .sort((a, b) => a - b);

  if (new Set(values).size !== values.length) {
    return false;
  }

  const missing =
    values[values.length - 1] -
    values[0] + 1 -
    values.length;

  return missing <= jokerCount;
}

function isSet(cards) {
  if (cards.length !== 3 && cards.length !== 4) {
    return false;
  }

  const normal = cards.filter(card => !isWildCard(card));

  if (normal.length === 0) return true;

  const rank = normal[0].rank;
  const usedSuits = normal.map(card => card.suit);

  return (
    normal.every(card => card.rank === rank) &&
    new Set(usedSuits).size === normal.length
  );
}

function isValidGroup(cards) {
  return isSequence(cards) || isSet(cards);
}


// ========================================
// MANUAL GROUPING
// ========================================

function createGroup(size) {
  if (roundOver || currentPlayer !== 0) return;

  if (hasDrawn) {
    showMessage("Discard your drawn card before grouping.");
    return;
  }

  if (players[0].hand.length !== 7) {
    showMessage("You need exactly 7 cards to arrange groups.");
    return;
  }

  if (selectedIds.length !== size) {
    showMessage("Select exactly " + size + " cards first.");
    return;
  }

  const groupedIds = getGroupedCardIds();

  if (selectedIds.some(id => groupedIds.includes(id))) {
    showMessage("One or more cards are already grouped.");
    return;
  }

  const selectedCards = selectedIds.map(id =>
    players[0].hand.find(card => card.id === id)
  );

  if (selectedCards.some(card => !card)) {
    showMessage("Some selected cards could not be found.");
    return;
  }

  if (!isValidGroup(selectedCards)) {
    showMessage("Invalid group. Check your sequence, trio or four.");
    return;
  }

  arrangedGroups.push({
    size,
    ids: [...selectedIds]
  });

  selectedIds = [];

  document.getElementById("arrangementMessage").textContent =
    "Valid " + size + "-card group created!";

  showMessage("Group created. Select the remaining cards.");

  updateDisplay();
}

function removeGroup(groupIndex) {
  if (roundOver || currentPlayer !== 0 || hasDrawn) return;

  arrangedGroups.splice(groupIndex, 1);
  selectedIds = [];

  document.getElementById("arrangementMessage").textContent =
    "Group removed. You can select those cards again.";

  updateDisplay();
}

function renderGroups() {
  const container = document.getElementById("groups");
  container.innerHTML = "";

  arrangedGroups.forEach((group, index) => {
    const groupDiv = document.createElement("div");
    groupDiv.className = "group-item";

    const title = document.createElement("div");
    title.className = "group-title";
    title.textContent = "Group " + (index + 1) +
      " (" + group.size + " cards)";

    const cardsText = document.createElement("div");
    cardsText.className = "group-cards";

    cardsText.textContent = group.ids.map(id => {
      const card = players[0].hand.find(item => item.id === id);
      return card ? cardName(card) : "?";
    }).join("  •  ");

    const removeButton = document.createElement("button");
    removeButton.textContent = "Remove Group";
    removeButton.disabled = roundOver || currentPlayer !== 0 || hasDrawn;

    removeButton.addEventListener("click", () => {
      removeGroup(index);
    });

    groupDiv.appendChild(title);
    groupDiv.appendChild(cardsText);
    groupDiv.appendChild(removeButton);

    container.appendChild(groupDiv);
  });
}


// ========================================
// VALIDATE 4 + 3 DECLARATION
// ========================================

function validateManualArrangement() {
  if (arrangedGroups.length !== 2) {
    return {
      valid: false,
      message: "Create exactly two groups: one of 3 cards and one of 4."
    };
  }

  const sizes = arrangedGroups
    .map(group => group.size)
    .sort((a, b) => a - b);

  if (sizes[0] !== 3 || sizes[1] !== 4) {
    return {
      valid: false,
      message: "Your groups must contain 3 cards and 4 cards."
    };
  }

  const allIds = arrangedGroups.flatMap(group => group.ids);
  const handIds = players[0].hand.map(card => card.id);

  if (
    allIds.length !== 7 ||
    new Set(allIds).size !== 7 ||
    handIds.some(id => !allIds.includes(id))
  ) {
    return {
      valid: false,
      message: "Every card in your hand must belong to one group."
    };
  }

  for (const group of arrangedGroups) {
    const cards = group.ids.map(id =>
      players[0].hand.find(card => card.id === id)
    );

    if (!isValidGroup(cards)) {
      return {
        valid: false,
        message: "One of your groups is no longer valid."
      };
    }
  }

  return { valid: true, message: "Valid 4 + 3 arrangement!" };
}

function declareGame() {
  if (roundOver || currentPlayer !== 0) return;

  if (hasDrawn || players[0].hand.length !== 7) {
    showMessage("You must have exactly 7 cards and finish discarding.");
    return;
  }

  const result = validateManualArrangement();

  document.getElementById("arrangementMessage").textContent =
    result.message;

  if (!result.valid) {
    showMessage(result.message);
    return;
  }

  finishRound(0);
}


// ========================================
// AUTOMATIC ARRANGEMENT CHECK FOR OPPONENTS
// ========================================

function getCombinations(items, size) {
  const result = [];

  function build(start, chosen) {
    if (chosen.length === size) {
      result.push([...chosen]);
      return;
    }

    for (let i = start; i < items.length; i++) {
      chosen.push(items[i]);
      build(i + 1, chosen);
      chosen.pop();
    }
  }

  build(0, []);
  return result;
}

function findFullArrangement(hand) {
  if (hand.length !== 7) return false;

  const indexes = [0, 1, 2, 3, 4, 5, 6];

  for (const group4Indexes of getCombinations(indexes, 4)) {
    const group3Indexes = indexes.filter(
      index => !group4Indexes.includes(index)
    );

    const group4 = group4Indexes.map(index => hand[index]);
    const group3 = group3Indexes.map(index => hand[index]);

    if (isValidGroup(group4) && isValidGroup(group3)) {
      return true;
    }
  }

  return false;
}


// ========================================
// SCORING
// ========================================

function getCardScore(card) {
  if (card.isRealJoker) {
    return getCardValue(indicatorCard.rank);
  }

  if (isGameJoker(card)) {
    return 14;
  }

  return getCardValue(card.rank);
}

function calculateRoundScore(player, isDeclarer) {
  if (isDeclarer) return 0;

  const hand = player.hand;
  const indexes = hand.map((card, index) => index);

  let bestGroup = [];

  for (const size of [4, 3]) {
    for (const groupIndexes of getCombinations(indexes, size)) {
      const cards = groupIndexes.map(index => hand[index]);

      if (isValidGroup(cards) && groupIndexes.length > bestGroup.length) {
        bestGroup = groupIndexes;
      }
    }

    if (bestGroup.length === 4) break;
  }

  let score = 0;

  hand.forEach((card, index) => {
    if (!bestGroup.includes(index)) {
      score += getCardScore(card);
    }
  });

  return score;
}


// ========================================
// FINISH ROUND AND SHOW SCORES
// ========================================

function finishRound(declarerIndex) {
  if (roundOver) return;

  roundOver = true;
  selectedIds = [];

  players.forEach((player, index) => {
    player.roundScore = calculateRoundScore(
      player,
      index === declarerIndex
    );

    player.totalScore += player.roundScore;
  });

  const declarer = players[declarerIndex];

  let message = declarer.name + " declared successfully!";

  message += "\n";

  players.forEach(player => {
    message +=
      player.name + ": " +
      player.roundScore + " points. ";
  });

  document.getElementById("resultMessage").textContent = message;
  document.getElementById("roundResult").hidden = false;

  if (roundNumber < 5) {
    document.getElementById("nextRoundButton").hidden = false;
    document.getElementById("playAgainButton").hidden = true;
  } else {
    gameOver = true;

    const sorted = [...players].sort(
      (a, b) => a.totalScore - b.totalScore
    );

    document.getElementById("resultMessage").textContent +=
      "\nGame over! Winner: " +
      sorted[0].name +
      " with " + sorted[0].totalScore + " points.";

    document.getElementById("nextRoundButton").hidden = true;
    document.getElementById("playAgainButton").hidden = false;
  }

  showMessage("Round finished.");
  updateDisplay();
}


// ========================================
// OPPONENT TURNS
// ========================================

function endHumanTurn() {
  if (roundOver || currentPlayer !== 0) return;

  if (hasDrawn) {
    showMessage("Discard a card before ending your turn.");
    return;
  }

  if (players[0].hand.length !== 7) {
    showMessage("You must have 7 cards.");
    return;
  }

  selectedIds = [];
  arrangedGroups = [];

  currentPlayer = 1;
  playNextOpponent();
}

function playNextOpponent() {
  if (roundOver) return;

  if (currentPlayer >= players.length) {
    currentPlayer = 0;
    hasDrawn = false;
    selectedIds = [];
    arrangedGroups = [];

    showMessage("Your turn! Draw a card.");
    updateDisplay();
    return;
  }

  const player = players[currentPlayer];

  showMessage(player.name + " is playing...");
  updateDisplay();

  setTimeout(() => {
    if (roundOver) return;

    recycleDiscardPile();

    const takeDiscard =
      discardPile.length > 0 &&
      (deck.length === 0 || Math.random() < 0.5);

    if (takeDiscard) {
      player.hand.push(discardPile.pop());
    } else if (deck.length > 0) {
      player.hand.push(deck.pop());
    } else if (discardPile.length > 0) {
      player.hand.push(discardPile.pop());
    } else {
      currentPlayer++;
      playNextOpponent();
      return;
    }

    updateDisplay();

    setTimeout(() => {
      if (roundOver) return;

      const randomIndex = Math.floor(
        Math.random() * player.hand.length
      );

      const discarded = player.hand.splice(randomIndex, 1)[0];
      discardPile.push(discarded);

      updateDisplay();

      if (findFullArrangement(player.hand)) {
        finishRound(currentPlayer);
        return;
      }

      currentPlayer++;
      playNextOpponent();
    }, 700);

  }, 700);
}


// ========================================
// SCOREBOARD AND DISPLAY
// ========================================

function renderScoreboard() {
  const body = document.getElementById("scoreboard");
  body.innerHTML = "";

  players.forEach(player => {
    const row = document.createElement("tr");

    [player.name, player.roundScore, player.totalScore]
      .forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });

    body.appendChild(row);
  });
}

function updateDisplay() {
  if (!players.length) return;

  // Opponents
  const opponents = document.getElementById("opponents");
  opponents.innerHTML = "";

  players.slice(1).forEach((player, index) => {
    const realIndex = index + 1;
    const div = document.createElement("div");

    div.className = "opponent";

    if (currentPlayer === realIndex && !roundOver) {
      div.classList.add("active");
    }

    div.innerHTML =
      "<strong>" + player.name + "</strong><br>" +
      "🂠 🂠 🂠 🂠<br>" +
      player.hand.length + " cards";

    opponents.appendChild(div);
  });

  // Player's cards
  const myCards = document.getElementById("myCards");
  myCards.innerHTML = "";

  const groupedIds = getGroupedCardIds();

  players[0].hand.forEach((card, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "playi


"use strict";

// =====================================
// 1. GAME SETTINGS AND VARIABLES
// =====================================

const suits = ["♥", "♦", "♣", "♠"];
const ranks = [
  "A", "2", "3", "4", "5", "6", "7",
  "8", "9", "10", "J", "Q", "K"
];

let deck = [];
let players = [];
let discardPile = [];

let selectedCardIndex = null;
let currentPlayer = 0;
let hasDrawn = false;

let roundNumber = 1;
let numberOfPlayers = 2;
let roundOver = false;
let gameOver = false;

let indicatorCard = null;
let jokerRank = null;
let extraJokerRank = null;
let extraJokerSuit = null;


// =====================================
// 2. CARD AND DECK FUNCTIONS
// =====================================

function createDeck() {
  deck = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        rank,
        suit,
        isRealJoker: false
      });
    }
  }

  deck.push({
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

function getCardValue(rank) {
  const values = {
    A: 1,
    "2": 2,
    "3": 3,
    "4": 4,
    "5": 5,
    "6": 6,
    "7": 7,
    "8": 8,
    "9": 9,
    "10": 10,
    J: 11,
    Q: 12,
    K: 13
  };

  return values[rank] || 0;
}

function getNextRank(rank) {
  const index = ranks.indexOf(rank);
  return ranks[(index + 1) % ranks.length];
}

function cardName(card) {
  if (card.isRealJoker) return "REAL JOKER";
  return card.rank + card.suit;
}


// =====================================
// 3. SPECIAL JOKER RULES
// =====================================

function setGameJokers(card) {
  jokerRank = getNextRank(card.rank);

  // In a five-player game, the extra Joker
  // is the next rank after the normal Joker rank.
  extraJokerRank = getNextRank(jokerRank);

  extraJokerSuit = numberOfPlayers === 5
    ? card.suit
    : null;
}

function isGameJoker(card) {
  if (card.isRealJoker) return false;

  if (card.rank === jokerRank) {
    return true;
  }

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

function getJokerDescription() {
  let description =
    "Indicator: " + cardName(indicatorCard) +
    " | All four " + jokerRank + "s are Jokers";

  if (numberOfPlayers === 5) {
    description +=
      " | Extra Joker: " +
      extraJokerRank + extraJokerSuit;
  }

  return description;
}


// =====================================
// 4. START GAME AND START ROUND
// =====================================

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
  selectedCardIndex = null;
  hasDrawn = false;
  roundOver = false;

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

  // Turn up the opening card.
  let openingCard = deck.pop();

  // If the real Joker appears, keep it in the
  // discard pile and turn another card.
  if (openingCard.isRealJoker) {
    discardPile.push(openingCard);
    openingCard = deck.pop();
  }

  indicatorCard = openingCard;
  discardPile.push(openingCard);

  setGameJokers(indicatorCard);

  document.getElementById("roundLabel").textContent =
    "Round " + roundNumber + " of 5";

  document.getElementById("roundResult").hidden = true;
  document.getElementById("arrangementMessage").textContent = "";

  showMessage("Your turn! Draw one card or declare if your 4 + 3 is ready.");

  updateDisplay();
}


// =====================================
// 5. DRAWING AND DISCARDING
// =====================================

function recycleDiscardPile() {
  if (deck.length > 0 || discardPile.length <= 1) {
    return;
  }

  // Keep the top discard card.
  const topCard = discardPile.pop();

  deck = discardPile;
  discardPile = [topCard];

  shuffleDeck();
}

function drawFromDeck() {
  if (roundOver || currentPlayer !== 0 || hasDrawn) {
    return;
  }

  recycleDiscardPile();

  if (deck.length === 0) {
    showMessage("No cards available in the deck.");
    return;
  }

  players[0].hand.push(deck.pop());

  hasDrawn = true;
  selectedCardIndex = null;

  showMessage("Card drawn. Select one card to discard.");

  updateDisplay();
}

function drawFromDiscard() {
  if (roundOver || currentPlayer !== 0 || hasDrawn) {
    return;
  }

  if (discardPile.length === 0) {
    showMessage("Discard pile is empty.");
    return;
  }

  // Only the top discard can be taken.
  players[0].hand.push(discardPile.pop());

  hasDrawn = true;
  selectedCardIndex = null;

  showMessage("Top discard taken. Select one card to discard.");

  updateDisplay();
}

function selectCard(index) {
  if (
    roundOver ||
    currentPlayer !== 0 ||
    !hasDrawn
  ) {
    return;
  }

  selectedCardIndex = index;
  updateDisplay();
}

function discardSelectedCard() {
  if (roundOver || currentPlayer !== 0) return;

  if (!hasDrawn) {
    showMessage("Draw a card first.");
    return;
  }

  if (selectedCardIndex === null) {
    showMessage("Select a card to discard.");
    return;
  }

  const removed = players[0].hand.splice(
    selectedCardIndex,
    1
  )[0];

  discardPile.push(removed);

  selectedCardIndex = null;
  hasDrawn = false;

  showMessage(
    "You discarded " + cardName(removed) +
    ". You may declare or end your turn."
  );

  updateDisplay();
}


// =====================================
// 6. SEQUENCE, TRIO AND FOUR CHECKING
// =====================================

function isSequence(cards) {
  if (cards.length !== 3 && cards.length !== 4) {
    return false;
  }

  const normalCards = cards.filter(card => !isWildCard(card));
  const jokerCount = cards.length - normalCards.length;

  if (normalCards.length === 0) {
    return true;
  }

  const suit = normalCards[0].suit;

  if (!normalCards.every(card => card.suit === suit)) {
    return false;
  }

  const values = normalCards
    .map(card => getCardValue(card.rank))
    .sort((a, b) => a - b);

  if (new Set(values).size !== values.length) {
    return false;
  }

  const missingCards =
    values[values.length - 1] -
    values[0] + 1 -
    values.length;

  return missingCards <= jokerCount;
}

function isSet(cards) {
  if (cards.length !== 3 && cards.length !== 4) {
    return false;
  }

  const normalCards = cards.filter(card => !isWildCard(card));

  if (normalCards.length === 0) {
    return true;
  }

  const rank = normalCards[0].rank;
  const usedSuits = normalCards.map(card => card.suit);

  return (
    normalCards.every(card => card.rank === rank) &&
    new Set(usedSuits).size === normalCards.length
  );
}

function isValidGroup(cards) {
  if (cards.length !== 3 && cards.length !== 4) {
    return false;
  }

  return isSequence(cards) || isSet(cards);
}


// =====================================
// 7. FIND A VALID 4 + 3 ARRANGEMENT
// =====================================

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
  if (hand.length !== 7) return null;

  const indexes = [0, 1, 2, 3, 4, 5, 6];
  const groupsOfFour = getCombinations(indexes, 4);

  for (const group4Indexes of groupsOfFour) {
    const group3Indexes = indexes.filter(
      index => !group4Indexes.includes(index)
    );

    const group4 = group4Indexes.map(index => hand[index]);
    const group3 = group3Indexes.map(index => hand[index]);

    if (
      isValidGroup(group4) &&
      isValidGroup(group3)
    ) {
      return {
        group4,
        group3,
        group4Indexes,
        group3Indexes
      };
    }
  }

  return null;
}


// =====================================
// 8. SCORING
// =====================================

function getCardScore(card) {
  // Real Joker scores the opening indicator's value.
  if (card.isRealJoker) {
    return getCardValue(indicatorCard.rank);
  }

  // Unused game Joker scores 14.
  if (isGameJoker(card)) {
    return 14;
  }

  return getCardValue(card.rank);
}

function calculateRoundScore(player, isDeclarer) {
  if (isDeclarer) return 0;

  // If the player has a complete 4 + 3 arrangement,
  // all seven cards are arranged.
  const fullArrangement = findFullArrangement(player.hand);

  if (fullArrangement) return 0;

  // Otherwise, find the largest valid group.
  // Cards outside that group are unarranged.
  const indexes = player.hand.map((card, index) => index);

  let bestGroupIndexes = [];

  for (const size of [4, 3]) {
    const combinations = getCombinations(indexes, size);

    for (const groupIndexes of combinations) {
      const group = groupIndexes.map(
        index => player.hand[index]
      );

      if (
        isValidGroup(group) &&
        groupIndexes.length > bestGroupIndexes.length
      ) {
        bestGroupIndexes = groupIndexes;
      }
    }

    if (bestGroupIndexes.length === 4) break;
  }

  let total = 0;

  player.hand.forEach((card, index) => {
    if (!bestGroupIndexes.includes(index)) {
      total += getCardScore(card);
    }
  });

  return total;
}


// =====================================
// 9. DECLARATION AND ROUND RESULT
// =====================================

function declareGame() {
  if (roundOver || currentPlayer !== 0) return;

  if (hasDrawn || players[0].hand.length !== 7) {
    showMessage("You must have exactly 7 cards to declare.");
    return;
  }

  const arrangement = findFullArrangement(players[0].hand);

  if (!arrangement) {
    document.getElementById("arrangementMessage").textContent =
      "Invalid! Your cards cannot form a valid 4 + 3 arrangement.";

    return;
  }

  document.getElementById("arrangementMessage").textContent =
    "Valid arrangement!";

  finishRound(0, arrangement);
}

function finishRound(declarerIndex, arrangement) {
  if (roundOver) return;

  roundOver = true;

  players.forEach((player, index) => {
    player.roundScore = calculateRoundScore(
      player,
      index === declarerIndex
    );

    player.totalScore += player.roundScore;
  });

  const declarer = players[declarerIndex];

  let result =
    declarer.name + " declared successfully!";

  if (arrangement) {
    result +=
      " Valid groups: " +
      arrangement.group4.map(cardName).join(" ") +
      " + " +
      arrangement.group3.map(cardName).join(" ");
  }

  document.getElementById("resultMessage").textContent = result;

  document.getElementById("roundResult").hidden = false;

  if (roundNumber < 5) {
    document.getElementById("nextRoundButton").hidden = false;
    document.getElementById("playAgainButton").hidden = true;
  } else {
    gameOver = true;

    const winner = [...players].sort(
      (a, b) => a.totalScore - b.totalScore
    )[0];

    document.getElementById("resultMessage").textContent +=
      " Game over! Winner: " +
      winner.name +
      " with " +
      winner.totalScore +
      " points.";

    document.getElementById("nextRoundButton").hidden = true;
    document.getElementById("playAgainButton").hidden = false;
  }

  showMessage("Round finished.");
  updateDisplay();
}


// =====================================
// 10. OPPONENT AUTOMATIC TURNS
// =====================================

function playOpponentTurns() {
  if (roundOver) return;

  currentPlayer = 1;
  playNextOpponent();
}

function playNextOpponent() {
  if (roundOver) return;

  if (currentPlayer >= players.length) {
    currentPlayer = 0;
    hasDrawn = false;
    selectedCardIndex = null;

    showMessage("Your turn! Draw a card or declare.");

    updateDisplay();
    return;
  }

  const player = players[currentPlayer];

  showMessage(player.name + " is playing...");
  updateDisplay();

  setTimeout(() => {
    if (roundOver) return;

    recycleDiscardPile();

    // Opponent randomly chooses deck or top discard.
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

      const discarded = player.hand.splice(
        randomIndex,
        1
      )[0];

      discardPile.push(discarded);

      updateDisplay();

      // Opponent checks whether their 7 cards can be arranged.
      const arrangement = findFullArrangement(player.hand);

      if (arrangement) {
        finishRound(currentPlayer, arrangement);
        return;
      }

      currentPlayer++;
      playNextOpponent();

    }, 800);

  }, 800);
}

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

  playOpponentTurns();
}


// =====================================
// 11. DISPLAY AND SCOREBOARD
// =====================================

function updateDisplay() {
  if (!players.length) return;

  // Opponent display.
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

  // Human hand.
  const myCards = document.getElementById("myCards");
  myCards.innerHTML = "";

  players[0].hand.forEach((card, index) => {
    const button = document.createElement("button");

    button.className = "playing-card";

    if (["♥", "♦"].includes(card.suit)) {
      button.classList.add("red-card");
    }

    if (card.isRealJoker) {
      button.classList.add("real-joker");
      button.textContent = "REAL\nJOKER";
    } else if (isGameJoker(card)) {
      button.classList.add("joker-card");
      button.textContent = "JOKER\n" + cardName(card);
    } else {
      button.textContent = cardName(card);
    }

    if (selectedCardIndex === index) {
      button.classList.add("selected-card");
    }

    button.addEventListener("click", () => selectCard(index));

    myCards.appendChild(button);
  });

  // Deck and discard.
  document.getElementById("deckPile").textContent =
    "🂠\n" + deck.length + " cards";

  const topCard = discardPile[discardPile.length - 1];

  document.getElementById("discardPile").textContent =
    topCard ? cardName(topCard) : "Empty";

  document.getElementById("jokerInfo").textContent =
    indicatorCard ? getJokerDescription() : "";

  // Scoreboard.
  renderScoreboard();

  // Buttons.
  const humanTurn = currentPlayer === 0 && !roundOver;

  document.getElementById("drawDeck").disabled =
    !humanTurn || hasDrawn;

  document.getElementById("drawDiscard").disabled =
    !humanTurn || hasDrawn || discardPile.length === 0;

  document.getElementById("discardButton").disabled =
    !humanTurn || !hasDrawn || selectedCardIndex === null;

  document.getElementById("declareButton").disabled =
    !humanTurn ||
    hasDrawn ||
    players[0].hand.length !== 7;

  document.getElementById("endTurnButton").disabled =
    !humanTurn ||
    hasDrawn ||
    players[0].hand.length !== 7;

  document.getElementById("roundLabel").textContent =
    "Round " + roundNumber + " of 5";
}

function renderScoreboard() {
  const body = document.getElementById("scoreboard");
  body.innerHTML = "";

  players.forEach(player => {
    const row = document.createElement("tr");

    const name = document.createElement("td");
    const round = document.createElement("td");
    const total = document.createElement("td");

    name.textContent = player.name;
    round.textContent = player.roundScore;
    total.textContent = player.totalScore;

    row.appendChild(name);
    row.appendChild(round);
    row.appendChild(total);

    body.appendChild(row);
  });
}

function showMessage(message) {
  document.getElementById("gameMessage").textContent = message;
}


// =====================================
// 12. NEXT ROUND AND RESTART
// =====================================

function nextRound() {
  if (!roundOver || roundNumber >= 5) return;

  roundNumber++;
  startRound();
}

function playAgain() {
  document.getElementById("roundResult").hidden = true;
  startGame();
}


// =====================================
// 13. BUTTON EVENTS
// =====================================

document.getElementById("playButton").addEventListener(
  "click",
  startGame
);

document.getElementById("drawDeck").addEventListener(
  "click",
  drawFromDeck
);

document.getElementById("drawDiscard").addEventListener(
  "click",
  drawFromDiscard
);

document.getElementById("discardButton").addEventListener(
  "click",
  discardSelectedCard
);

document.getElementById("declareButton").addEventListener(
  "click",
  declareGame
);

document.getElementById("endTurnButton").addEventListener(
  "click",
  endHumanTurn
);

document.getElementById("nextRoundButton").addEventListener(
  "click",
  nextRound
);

document.getElementById("playAgainButton").addEventListener(
  "click",
  playAgain
);


const suits = ["♥", "♦", "♣", "♠"];
const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

let deck = [];
let players = [];
let discardPile = [];
let selectedCards = [];
let selectedCard = null;
let roundFaceUpCard = null;
let currentPlayer = 0;
let hasDrawn = false;
let gameRunning = false;


let jokerRank = null;
let extraJokerRank = null;
let extraJokerSuit = null;

function getNextRank(rank) {
  const order = [
    "A","2","3","4","5","6","7",
    "8","9","10","J","Q","K"
  ];

  const index = order.indexOf(rank);
  return order[(index + 1) % 13];
}

function setGameJokers(card, numberOfPlayers) {
  if (card.isRealJoker) return false;

  jokerRank = getNextRank(card.rank);

  extraJokerRank = jokerRank === "A" ? "2" : "A";

  extraJokerSuit = numberOfPlayers === 5
    ? card.suit
    : null;

  return true;
}

function isGameJoker(card, numberOfPlayers) {
  if (card.isRealJoker) return true;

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

function isTrio(cards, numberOfPlayers) {
  if (cards.length !== 3) return false;

  const normal = cards.filter(card =>
    !isGameJoker(card, numberOfPlayers)
  );

  if (normal.length === 0) return true;

  const rank = normal[0].rank;
  const suitsUsed = normal.map(card => card.suit);

  return (
    normal.every(card => card.rank === rank) &&
    new Set(suitsUsed).size === normal.length
  );
}

function isFour(cards, numberOfPlayers) {
  if (cards.length !== 4) return false;

  const normal = cards.filter(card =>
    !isGameJoker(card, numberOfPlayers)
  );

  if (normal.length === 0) return true;

  const rank = normal[0].rank;
  const suitsUsed = normal.map(card => card.suit);

  return (
    normal.every(card => card.rank === rank) &&
    new Set(suitsUsed).size === normal.length
  );
}


function createDeck() {
  deck = [];

  for (let suit of suits) {
    for (let rank of ranks) {
      deck.push({ rank, suit, isRealJoker: false });
    }
  }

  deck.push({ rank: "JOKER", suit: "★", isRealJoker: true });
}

function shuffleDeck() {
  for (let i = deck.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

function startGame(numberOfPlayers) {
  createDeck();
  shuffleDeck();

  players = [];
  discardPile = [];
  currentPlayer = 0;
  hasDrawn = false;
  selectedCard = null;
  gameRunning = true;

  for (let i = 0; i < numberOfPlayers; i++) {
    players.push({
      name: i === 0 ? "You" : "Player " + (i + 1),
      hand: []
    });
  }

  for (let i = 0; i < 7; i++) {
    for (let player of players) {
      player.hand.push(deck.pop());
    }
  }

  
let openingCard = deck.pop();

while (openingCard.isRealJoker && deck.length > 0) {
  deck.push(openingCard);
  openingCard = deck.pop();
}

discardPile.push(openingCard);

setGameJokers(openingCard, numberOfPlayers);
  

  document.getElementById("setup").hidden = true;
  document.getElementById("gameTable").hidden = false;

  updateDisplay();
  showMessage("Your turn! Draw a card.");
}

function drawFromDeck() {
  if (!gameRunning || currentPlayer !== 0 || hasDrawn) return;

  if (deck.length === 0) {
    showMessage("Deck is empty!");
    return;
  }

  players[0].hand.push(deck.pop());
  hasDrawn = true;
  selectedCard = null;

  updateDisplay();
  showMessage("Select a card to discard.");
}

function drawFromDiscard() {
  if (!gameRunning || currentPlayer !== 0 || hasDrawn) return;

  if (discardPile.length === 0) {
    showMessage("Discard pile is empty!");
    return;
  }

  players[0].hand.push(discardPile.pop());
  hasDrawn = true;
  selectedCard = null;

  updateDisplay();
  showMessage("Select a card to discard.");
}

function selectCard(index) {
  if (currentPlayer !== 0 || hasDrawn) return;

  if (selectedCards.includes(index)) {
    selectedCards = selectedCards.filter(i => i !== index);
  } else {
    selectedCards.push(index);
  }

  selectedCard = index;
  updateDisplay();
}

function discardSelectedCard() {
  if (!gameRunning || currentPlayer !== 0) return;

  if (!hasDrawn) {
    showMessage("Draw a card first!");
    return;
  }

  if (selectedCard === null) {
    showMessage("Select a card first!");
    return;
  }

  let removed = players[0].hand.splice(selectedCard, 1)[0];

  discardPile.push(removed);
  selectedCard = null;
  hasDrawn = false;

  updateDisplay();
  showMessage("Your turn is complete.");

  if (players.length > 1) {
    setTimeout(playNextOpponent, 1000);
  } else {
    showMessage("Your turn again!");
  }
}

function playNextOpponent() {
  if (!gameRunning) return;

  currentPlayer++;

  if (currentPlayer >= players.length) {
    currentPlayer = 0;
    updateDisplay();
    showMessage("Your turn! Draw a card.");
    return;
  }

  let player = players[currentPlayer];

  showMessage(player.name + " is playing...");

  // Opponent chooses either the deck or the top discard card.
  let takeDiscard =
    discardPile.length > 0 && Math.random() < 0.5;

  if (takeDiscard) {
    player.hand.push(discardPile.pop());
  } else if (deck.length > 0) {
    player.hand.push(deck.pop());
  } else if (discardPile.length > 0) {
    player.hand.push(discardPile.pop());
  } else {
    showMessage("No cards left to draw!");
    return;
  }

  updateDisplay();

  setTimeout(() => {
    let randomIndex = Math.floor(Math.random() * player.hand.length);
    let discarded = player.hand.splice(randomIndex, 1)[0];

    discardPile.push(discarded);

    updateDisplay();
    showMessage(player.name + " discarded a card.");

    setTimeout(playNextOpponent, 1000);
  }, 1000);
}

function updateDisplay() {
  const opponents = document.getElementById("opponents");
  opponents.innerHTML = "";

  players.slice(1).forEach((player, index) => {
    opponents.innerHTML += `
      <div class="opponent">
        ${player.name}<br>
        🂠 🂠 🂠 🂠 🂠 🂠 🂠
      </div>
    `;
  });

  const myCards = document.getElementById("myCards");
  myCards.innerHTML = "";

  players[0].hand.forEach((card, index) => {
    const div = document.createElement("div");

    div.className =
      "playing-card " +
      (["♥", "♦"].includes(card.suit) ? "red-card" : "black-card");

    if (selectedCard === index) {
      div.classList.add("selected-card");
    }

    
if (card.isRealJoker) {
  div.textContent = "REAL JOKER";
  div.classList.add("real-joker");

} else if (isGameJoker(card, players.length)) {
  div.textContent = "JOKER\n" + card.rank + card.suit;
  div.classList.add("game-joker");

} else {
  div.textContent = card.rank + card.suit;
}
    

    div.addEventListener("click", () => selectCard(index));

    myCards.appendChild(div);
  });

  const topCard = discardPile[discardPile.length - 1];

  document.getElementById("discardPile").textContent =
    topCard
      ? "Discard: " + topCard.rank + topCard.suit
      : "Discard: Empty";

  document.getElementById("deckPile").textContent =
    "Deck: " + deck.length;
}

function isValidGroup(cards, numberOfPlayers) {
  return (
    isSequence(cards, numberOfPlayers) ||
    isTrio(cards, numberOfPlayers) ||
    isFour(cards, numberOfPlayers)
  );
}

function showMessage(message) {
  document.getElementById("gameMessage").textContent = message;
}

document.getElementById("playButton").addEventListener("click", () => {
  startGame(Number(document.getElementById("playerCount").value));
});

document.getElementById("drawDeck").addEventListener("click", drawFromDeck);
document.getElementById("drawDiscard").addEventListener("click", drawFromDiscard);
document.getElementById("discardButton").addEventListener("click", discardSelectedCard);

let arrangedGroups = [];

function createGroup(size) {
  if (currentPlayer !== 0 || hasDrawn) {
    showMessage("Finish your turn before arranging cards.");
    return;
  }

  const selected = players[0].hand
    .map((card, index) => ({ card, index }))
    .filter(item => selectedCards.includes(item.index));

  if (selected.length !== size) {
    showMessage("Select exactly " + size + " cards.");
    return;
  }

  const cards = selected.map(item => item.card);

  if (!isValidGroup(cards, players.length)) {
    showMessage("These cards do not form a valid group.");
    return;
  }

  arrangedGroups.push(cards);

  const indexes = selected.map(item => item.index);
  players[0].hand = players[0].hand.filter(
    (card, index) => !indexes.includes(index)
  );

  selectedCards = [];
  updateDisplay();
  displayGroups();
  showMessage("Group created successfully!");
}

function displayGroups() {
  const area = document.getElementById("groups");
  area.innerHTML = "";

  arrangedGroups.forEach((group, index) => {
    const div = document.createElement("div");
    div.className = "arrangement-group";

    div.textContent =
      "Group " + (index + 1) + ": " +
      group.map(card => card.rank + card.suit).join(" ");

    area.appendChild(div);
  });
}

function checkArrangement() {
  if (arrangedGroups.length !== 2) {
    showMessage("You need exactly two groups.");
    return;
  }

  const sizes = arrangedGroups
    .map(group => group.length)
    .sort((a, b) => a - b);

  if (sizes[0] === 3 && sizes[1] === 4) {
    document.getElementById("arrangementMessage").textContent =
      "Valid 4 + 3 arrangement!";
  } else {
    document.getElementById("arrangementMessage").textContent =
      "Invalid arrangement. You need 3 + 4 cards.";
  }
}


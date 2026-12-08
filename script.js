
const suits = ["♥", "♦", "♣", "♠"];
const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

let deck = [];
let players = [];
let discardPile = [];
let selectedCard = null;
let currentPlayer = 0;
let hasDrawn = false;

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

  // Turn one card face-up
  discardPile.push(deck.pop());

  document.getElementById("setup").hidden = true;
  document.getElementById("gameTable").hidden = false;

  updateDisplay();
}

function drawFromDeck() {
  if (currentPlayer !== 0 || hasDrawn) return;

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
  if (currentPlayer !== 0 || hasDrawn) return;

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

function discardSelectedCard() {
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
}

function selectCard(index) {
  selectedCard = index;
  updateDisplay();
}

function updateDisplay() {
  const opponents = document.getElementById("opponents");
  opponents.innerHTML = "";

  players.slice(1).forEach(player => {
    opponents.innerHTML += `
      <div class="opponent">
        ${player.name}<br>
        🂠 🂠 🂠 🂠 🂠 🂠 🂠
      </div>`;
  });

  const myCards = document.getElementById("myCards");
  myCards.innerHTML = "";

  players[0].hand.forEach((card, index) => {
    const div = document.createElement("div");

    div.className = "playing-card " +
      (["♥", "♦"].includes(card.suit) ? "red-card" : "black-card");

    if (selectedCard === index) {
      div.classList.add("selected-card");
    }

    div.textContent = card.rank === "JOKER"
      ? "JOKER"
      : card.rank + card.suit;

    div.addEventListener("click", () => selectCard(index));

    myCards.appendChild(div);
  });

  const topCard = discardPile[discardPile.length - 1];

  document.getElementById("discardPile").textContent =
    topCard ? "Discard: " + topCard.rank + topCard.suit : "Discard: Empty";

  document.getElementById("deckPile").textContent =
    "Deck: " + deck.length;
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

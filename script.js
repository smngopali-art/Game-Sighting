
const suits = ["♥", "♦", "♣", "♠"];
const ranks = ["A","2","3","4","5","6","7","8","9","10","J","Q","K"];

let deck = [];
let players = [];

function createDeck() {
  deck = [];

  for (let suit of suits) {
    for (let rank of ranks) {
      deck.push({rank, suit, isRealJoker: false});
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
    let j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

function startGame(numberOfPlayers) {
  createDeck();
  shuffleDeck();

  players = [];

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

  displayGame();
}

function displayGame() {
  document.getElementById("setup").hidden = true;
  document.getElementById("gameTable").hidden = false;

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

  players[0].hand.forEach(card => {
    const div = document.createElement("div");
    div.className = "playing-card " +
      (["♥", "♦"].includes(card.suit) ? "red-card" : "black-card");

    div.textContent = card.isRealJoker
      ? "JOKER"
      : card.rank + card.suit;

    myCards.appendChild(div);
  });
}

document.getElementById("playButton").addEventListener("click", () => {
  const count = Number(document.getElementById("playerCount").value);
  startGame(count);
});

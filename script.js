
document.getElementById("playButton").addEventListener("click", function() {
  alert("Welcome! Your card game is starting.");
});
// CARD GAME DECK

const suits = ["♥", "♦", "♣", "♠"];

const ranks = [
  "A", "2", "3", "4", "5", "6",
  "7", "8", "9", "10", "J", "Q", "K"
];

// Create standard 52 cards
let deck = [];

for (let suit of suits) {
  for (let rank of ranks) {
    deck.push({
      rank: rank,
      suit: suit,
      isRealJoker: false
    });
  }
}

// Add one real Joker
deck.push({
  rank: "JOKER",
  suit: "★",
  isRealJoker: true
});

// Shuffle deck
function shuffleDeck() {
  for (let i = deck.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));

    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
}

// Test deck
shuffleDeck();

console.log("Total cards:", deck.length);
console.log(deck);
// PLAYER MANAGEMENT

let players = [];

function startGame(numberOfPlayers) {

  if (numberOfPlayers < 2 || numberOfPlayers > 5) {
    console.log("Players must be between 2 and 5.");
    return;
  }

  // Reset deck
  deck = [];

  for (let suit of suits) {
    for (let rank of ranks) {
      deck.push({
        rank: rank,
        suit: suit,
        isRealJoker: false
      });
    }
  }

  deck.push({
    rank: "JOKER",
    suit: "★",
    isRealJoker: true
  });

  // Shuffle cards
  shuffleDeck();

  // Create players
  players = [];

  for (let i = 0; i < numberOfPlayers; i++) {
    players.push({
      id: i + 1,
      name: i === 0 ? "You" : "Player " + (i + 1),
      hand: []
    });
  }

  // Deal 7 cards to each player
  for (let round = 0; round < 7; round++) {
    for (let player of players) {
      player.hand.push(deck.pop());
    }
  }

  console.log("Game started!");
  console.log(players);
  console.log("Remaining cards:", deck.length);
}

// Test with 4 players
startGame(4);

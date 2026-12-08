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

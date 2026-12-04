// ECHO WORDS — every tuning number in one place, so the duel can be
// re-balanced without touching the rules or the renderer.
export const TURNS = 10;
export const TURN_SECONDS = 25;
export const MIN_WORD_LEN = 3;
export const MAX_WORD_LEN = 12;
export const INVALID_PENALTY_SECONDS = 3;
export const HINTS_PER_TURN = 1;

// Scoring: a word earns 10 points a letter, rare letters pay extra, long
// words pay a bonus, and a hot streak (good words turn after turn) pays more.
export const POINTS_PER_LETTER = 10;
export const RARE_LETTER_POINTS = { q: 8, z: 8, x: 8, j: 6, k: 5, v: 3, w: 3 };
export const LONG_WORD_BONUS = { 6: 10, 7: 25 };
export const STREAK_POINT = 5;
export const STREAK_CAP = 25;

// End-of-duel titles, by final score.
export const TITLES = [
  { min: 1500, title: "ECHO MASTER" },
  { min: 1000, title: "WORDSMITH" },
  { min: 600, title: "WORDLING" },
  { min: 0, title: "APPRENTICE ECHO" },
];

export const BEST_KEY = "echo-words.best";
export const PALETTE = {
  paper: "#f7f1e3",
  ink: "#22302a",
  muted: "#6b7a72",
  coral: "#e4572e",
  teal: "#2a9d8f",
  gold: "#e9c46a",
  you: "#2a9d8f",
  echo: "#7b5ea7",
  danger: "#c0392b",
};

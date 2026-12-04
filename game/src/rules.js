// ECHO WORDS — the pure rules: no browser, no drawing, no state. Node can
// import this file directly, which is how the rules are playtested.
import {
  LONG_WORD_BONUS,
  MAX_WORD_LEN,
  MIN_WORD_LEN,
  POINTS_PER_LETTER,
  RARE_LETTER_POINTS,
  STREAK_CAP,
  STREAK_POINT,
} from "./config.js";

/** Lowercase, trimmed, letters only — or "" when the input holds anything else. */
export function normalizeWord(raw) {
  if (typeof raw !== "string") return "";
  const word = raw.trim().toLowerCase();
  return /^[a-z]+$/.test(word) ? word : "";
}

export const REASONS = {
  TOO_SHORT: "too-short",
  TOO_LONG: "too-long",
  WRONG_LETTER: "wrong-letter",
  NOT_A_WORD: "not-a-word",
  ALREADY_USED: "already-used",
  NOT_LETTERS: "not-letters",
};

/**
 * Is `raw` a legal next word? `requiredLetter` is null on a free-letter turn
 * (ECHO ran out of words). Returns { ok: true } or { ok: false, reason }.
 */
export function validateWord(raw, requiredLetter, usedWords, wordSet) {
  const word = normalizeWord(raw);
  if (raw.trim() !== "" && word === "") return { ok: false, reason: REASONS.NOT_LETTERS, word: "" };
  if (word.length < MIN_WORD_LEN) return { ok: false, reason: REASONS.TOO_SHORT, word };
  if (word.length > MAX_WORD_LEN) return { ok: false, reason: REASONS.TOO_LONG, word };
  if (requiredLetter !== null && word[0] !== requiredLetter) {
    return { ok: false, reason: REASONS.WRONG_LETTER, word };
  }
  if (usedWords.has(word)) return { ok: false, reason: REASONS.ALREADY_USED, word };
  if (!wordSet.has(word)) return { ok: false, reason: REASONS.NOT_A_WORD, word };
  return { ok: true, reason: null, word };
}

/** Human-readable feedback for a failed word, naming the word when it helps. */
export function reasonText(result, requiredLetter) {
  const word = result.word ? ` “${result.word.toUpperCase()}”` : "";
  switch (result.reason) {
    case REASONS.TOO_SHORT:
      return `Too short — words need at least ${MIN_WORD_LEN} letters.`;
    case REASONS.TOO_LONG:
      return `Too long — ${MAX_WORD_LEN} letters at most.`;
    case REASONS.WRONG_LETTER:
      return requiredLetter === null
        ? "That word does not fit the chain."
        : `It must start with ${requiredLetter.toUpperCase()}.`;
    case REASONS.NOT_A_WORD:
      return `${word} is not in ECHO's word list. Try another.`;
    case REASONS.ALREADY_USED:
      return `${word} is already in the chain. Find a fresh word.`;
    case REASONS.NOT_LETTERS:
      return "Letters only, please.";
    default:
      return "That word does not play.";
  }
}

/**
 * Points for a played word. `streak` counts the good words in a row before
 * this one, so the first word of a streak earns no streak bonus.
 */
export function scoreWord(word, streak) {
  const letters = word.length * POINTS_PER_LETTER;
  let rare = 0;
  for (const letter of word) rare += RARE_LETTER_POINTS[letter] ?? 0;
  let longBonus = 0;
  for (const [len, bonus] of Object.entries(LONG_WORD_BONUS)) {
    if (word.length >= Number(len)) longBonus = bonus;
  }
  const streakBonus = Math.min(STREAK_CAP, streak * STREAK_POINT);
  return {
    letters,
    rare,
    longBonus,
    streakBonus,
    total: letters + rare + longBonus + streakBonus,
  };
}

/** The last letter of a word — the letter the next word must start with. */
export function lastLetter(word) {
  return word[word.length - 1];
}

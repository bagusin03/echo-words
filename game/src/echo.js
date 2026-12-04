// ECHO — the rival. It answers every word you play with a word of its own
// that starts with your word's last letter. It is not clever: it picks from
// the same word list you play from, seeded, so its replies are repeatable.
// When it has no fresh word for a letter, it passes — and the next turn is a
// free letter, any word at all.
import { pickRandom } from "./random.js";
import { SEED_WORDS } from "./words.js";

/** Group the word list by first letter once, so replies are a lookup. */
export function buildIndex(words) {
  const index = new Map();
  for (const word of words) {
    const first = word[0];
    if (!index.has(first)) index.set(first, []);
    index.get(first).push(word);
  }
  return index;
}

/**
 * ECHO's reply to a letter: a fresh word starting with it, or null when it
 * has none left. It prefers words of 4+ letters and, later in the duel,
 * longer words, so the chain does not stall on three-letter replies.
 */
export function pickEchoReply(index, letter, usedWords, random, round) {
  const candidates = (index.get(letter) ?? []).filter((word) => !usedWords.has(word));
  if (candidates.length === 0) return null;
  const long = candidates.filter((word) => word.length >= (round >= 7 ? 5 : 4));
  const pool = long.length > 0 ? long : candidates;
  return pickRandom(random, pool);
}

/** The word that opens the duel, picked by seed. */
export function pickSeedWord(random) {
  return pickRandom(random, SEED_WORDS);
}

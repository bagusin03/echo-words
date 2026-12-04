// The screenshot scenes behind ?shot=start|play|end (with &seed=N). Each one
// stages a real duel state — a chain whose every link starts with the last
// letter of the one before it, with points scored by the same scoreWord the
// live game uses — and the renderer paints it, so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { scoreWord } from "./rules.js";
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, createDuel } from "./game.js";
import { createRandom } from "./random.js";

/** Build a duel state from a hand-checked chain: [word, by] links in order. */
function stageChain(seed, links, timeLeft, turn, typed) {
  const duel = createDuel(createRandom(seed));
  const state = duel.state;
  let score = 0;
  let streak = 0;
  let bestWord = "";
  let bestPoints = 0;
  for (const [word, by] of links) {
    let points = 0;
    if (by === "you") {
      points = scoreWord(word, streak).total;
      streak += 1;
      score += points;
      if (points > bestPoints) {
        bestPoints = points;
        bestWord = word;
      }
    }
    state.chain.push({ word, by, points });
    state.usedWords.add(word);
  }
  const last = links[links.length - 1][0];
  state.screen = SCREEN_PLAY;
  state.seedWord = links[0][0];
  state.turn = turn;
  state.score = score;
  state.streak = streak;
  state.bestWord = bestWord;
  state.bestPoints = bestPoints;
  state.timeLeft = timeLeft;
  state.requiredLetter = last[last.length - 1];
  state.hintsLeft = 1;
  state.message = `ECHO opens the chain — answer with a word starting with ${state.requiredLetter.toUpperCase()}.`;
  state.messageKind = "info";
  return { state, best: 0, typed: typed ?? "" };
}

// planet → tiger → rabbit → table → eagle → echo → ocean (you to play: night)
const PLAY_CHAIN = [
  ["planet", "seed"],
  ["tiger", "you"],
  ["rabbit", "echo"],
  ["table", "you"],
  ["eagle", "echo"],
  ["echo", "you"],
  ["ocean", "echo"],
];

// The full ten-turn duel: the play chain, then night → tower → rose → earth
// → happy → yellow → window → water → river → rocket → train → north → house.
const END_CHAIN = [
  ...PLAY_CHAIN,
  ["night", "you"],
  ["tower", "echo"],
  ["rose", "you"],
  ["earth", "echo"],
  ["happy", "you"],
  ["yellow", "echo"],
  ["window", "you"],
  ["water", "echo"],
  ["river", "you"],
  ["rocket", "echo"],
  ["train", "you"],
  ["north", "echo"],
  ["house", "you"],
];

/**
 * Set up the named scene (start, play or end; any other name is start) and
 * return the state to draw, the best score to show and the typed input.
 */
export function stageShot(name, seed) {
  if (name === "play") {
    const staged = stageChain(seed, PLAY_CHAIN, 17, 3, "night");
    staged.state.message = "ECHO answers OCEAN — your turn, start with N.";
    return staged;
  }
  if (name === "end") {
    const staged = stageChain(seed, END_CHAIN, 0, 10, "");
    staged.state.screen = SCREEN_OVER;
    staged.state.finalTitle = "WORDLING";
    staged.state.message = "Duel over — 684 points, WORDLING.";
    staged.best = 684;
    return staged;
  }
  const duel = createDuel(createRandom(seed));
  return { state: { ...duel.state, screen: SCREEN_TITLE }, best: 0, typed: "" };
}

export { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE };

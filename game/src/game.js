// ECHO WORDS — the duel's state machine, with no DOM in it: screens,
// turns, the timer, the chain, the score. The renderer only paints this.
import {
  INVALID_PENALTY_SECONDS,
  HINTS_PER_TURN,
  TITLES,
  TURN_SECONDS,
  TURNS,
} from "./config.js";
import { buildIndex, pickEchoReply, pickSeedWord } from "./echo.js";
import { lastLetter, reasonText, scoreWord, validateWord } from "./rules.js";
import { WORDS } from "./words.js";

export const SCREEN_TITLE = "title";
export const SCREEN_PLAY = "play";
export const SCREEN_PAUSED = "paused";
export const SCREEN_OVER = "over";

const WORD_SET = new Set(WORDS);

export function createDuel(random) {
  const index = buildIndex(WORDS);
  const state = {
    screen: SCREEN_TITLE,
    seedWord: "",
    chain: [], // { word, by: "seed" | "you" | "echo", points }
    usedWords: new Set(),
    turn: 0, // your turns played (1..TURNS)
    score: 0,
    streak: 0,
    bestWord: "",
    bestPoints: 0,
    timeLeft: TURN_SECONDS,
    requiredLetter: null, // null = free letter (ECHO passed)
    hintsLeft: HINTS_PER_TURN,
    message: "",
    messageKind: "info", // info | good | bad
    echoPassed: false,
    paused: false,
    finalTitle: "",
  };

  function requiredLetter() {
    if (state.chain.length === 0) return null;
    return lastLetter(state.chain[state.chain.length - 1].word);
  }

  function start() {
    state.seedWord = pickSeedWord(random);
    state.chain = [{ word: state.seedWord, by: "seed", points: 0 }];
    state.usedWords = new Set([state.seedWord]);
    state.turn = 0;
    state.score = 0;
    state.streak = 0;
    state.bestWord = "";
    state.bestPoints = 0;
    state.timeLeft = TURN_SECONDS;
    state.requiredLetter = lastLetter(state.seedWord);
    state.hintsLeft = HINTS_PER_TURN;
    state.echoPassed = false;
    state.paused = false;
    state.message = `ECHO opens with ${state.seedWord.toUpperCase()} — answer with a word starting with ${state.requiredLetter.toUpperCase()}.`;
    state.messageKind = "info";
    state.screen = SCREEN_PLAY;
  }

  /** ECHO answers the chain's last word, or passes when it has no word. */
  function echoTurn() {
    const letter = requiredLetter();
    const reply = pickEchoReply(index, letter, state.usedWords, random, state.turn);
    if (reply === null) {
      state.echoPassed = true;
      state.requiredLetter = null;
      state.message = `ECHO is stuck on ${letter.toUpperCase()} — free letter! Play any word.`;
      state.messageKind = "good";
      return;
    }
    state.echoPassed = false;
    state.usedWords.add(reply);
    state.chain.push({ word: reply, by: "echo", points: 0 });
    state.requiredLetter = lastLetter(reply);
    state.message = `ECHO answers ${reply.toUpperCase()} — your turn, start with ${state.requiredLetter.toUpperCase()}.`;
    state.messageKind = "info";
  }

  function finish() {
    state.screen = SCREEN_OVER;
    state.timeLeft = 0;
    const title = TITLES.find((entry) => state.score >= entry.min) ?? TITLES[TITLES.length - 1];
    state.finalTitle = title.title;
    state.message = `Duel over — ${state.score} points, ${state.finalTitle}.`;
    state.messageKind = "good";
  }

  /**
   * Play a word. Returns { ok, feedback } — the renderer shows the feedback
   * and shakes the input on a miss. A good word scores, then ECHO answers.
   */
  function playWord(raw) {
    if (state.screen !== SCREEN_PLAY) return { ok: false, feedback: "Press Start to play." };
    const check = validateWord(raw, state.requiredLetter, state.usedWords, WORD_SET);
    if (!check.ok) {
      state.timeLeft = Math.max(1, state.timeLeft - INVALID_PENALTY_SECONDS);
      state.message = `${reasonText(check, state.requiredLetter)} (−${INVALID_PENALTY_SECONDS}s)`;
      state.messageKind = "bad";
      return { ok: false, feedback: state.message };
    }
    const word = check.word;
    const points = scoreWord(word, state.streak);
    state.usedWords.add(word);
    state.chain.push({ word, by: "you", points: points.total });
    state.score += points.total;
    state.streak += 1;
    if (points.total > state.bestPoints) {
      state.bestPoints = points.total;
      state.bestWord = word;
    }
    state.turn += 1;
    state.hintsLeft = HINTS_PER_TURN;
    if (state.turn >= TURNS) {
      finish();
      return { ok: true, feedback: state.message, points };
    }
    state.timeLeft = TURN_SECONDS;
    echoTurn();
    return { ok: true, feedback: state.message, points };
  }

  /** A masked hint for this turn: first letter + length of a word that fits. */
  function hint() {
    if (state.screen !== SCREEN_PLAY) return null;
    if (state.hintsLeft <= 0) {
      state.message = "No hints left this turn.";
      state.messageKind = "bad";
      return null;
    }
    const letter = state.requiredLetter;
    const pool = letter === null
      ? WORDS.filter((word) => !state.usedWords.has(word))
      : (index.get(letter) ?? []).filter((word) => !state.usedWords.has(word));
    if (pool.length === 0) {
      state.message = "No hint — ECHO is stuck too. Play anything.";
      state.messageKind = "info";
      return null;
    }
    state.hintsLeft -= 1;
    const word = pool[Math.floor(random() * pool.length)];
    const masked = `${word[0].toUpperCase()}${"•".repeat(word.length - 1)} (${word.length} letters)`;
    state.message = `Hint: try ${masked}`;
    state.messageKind = "info";
    return masked;
  }

  /** Advance the clock; on timeout ECHO steals the turn. Returns true on timeout. */
  function tick(seconds) {
    if (state.screen !== SCREEN_PLAY || state.paused) return false;
    state.timeLeft -= seconds;
    if (state.timeLeft > 0) return false;
    state.streak = 0;
    state.turn += 1;
    state.hintsLeft = HINTS_PER_TURN;
    if (state.turn >= TURNS) {
      state.message = "Time! The last turn slips away.";
      state.messageKind = "bad";
      finish();
      return true;
    }
    state.timeLeft = TURN_SECONDS;
    state.message = "Time! ECHO steals the turn.";
    state.messageKind = "bad";
    echoTurn();
    // ECHO's steal message wins over its answer message when it passes.
    if (state.echoPassed) state.message = "Time! ECHO steals the turn — and ECHO is stuck. Free letter!";
    return true;
  }

  function pause() {
    if (state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_PAUSED;
      state.paused = true;
    }
  }

  function resume() {
    if (state.screen === SCREEN_PAUSED) {
      state.screen = SCREEN_PLAY;
      state.paused = false;
    }
  }

  return {
    state,
    start,
    playWord,
    hint,
    tick,
    pause,
    resume,
    wordCount: () => WORDS.length,
  };
}

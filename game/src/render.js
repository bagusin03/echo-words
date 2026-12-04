// ECHO WORDS — the DOM renderer: the duel's state in, pixels out. It never
// changes the state; it only paints it, so the screenshot scenes can reuse
// it with a staged state.
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from "./game.js";
import { TURN_SECONDS, TURNS } from "./config.js";

const MAX_CHAIN_SHOWN = 9;
const MAX_FINAL_SHOWN = 7;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function speakerLabel(by) {
  return by === "you" ? "YOU" : by === "echo" ? "ECHO" : "SEED";
}

export function createRenderer(ids) {
  const root = document.getElementById(ids.root);
  const chainList = document.getElementById(ids.chain);
  const requiredLetter = document.getElementById(ids.requiredLetter);
  const requiredNote = document.getElementById(ids.requiredNote);
  const scoreValue = document.getElementById(ids.score);
  const turnValue = document.getElementById(ids.turn);
  const timerFill = document.getElementById(ids.timerFill);
  const timerText = document.getElementById(ids.timerText);
  const message = document.getElementById(ids.message);
  const bestValue = document.getElementById(ids.best);
  const hintButton = document.getElementById(ids.hint);
  const status = document.getElementById(ids.status);

  const titleScreen = document.getElementById(ids.titleScreen);
  const playScreen = document.getElementById(ids.playScreen);
  const overScreen = document.getElementById(ids.overScreen);
  const finalScore = document.getElementById(ids.finalScore);
  const finalTitle = document.getElementById(ids.finalTitle);
  const finalBest = document.getElementById(ids.finalBest);
  const finalWords = document.getElementById(ids.finalWords);
  const finalChain = document.getElementById(ids.finalChain);

  function renderChain(state) {
    chainList.replaceChildren();
    const shown = state.chain.slice(-MAX_CHAIN_SHOWN);
    for (const link of shown) {
      const row = el("li", `chain-row ${link.by}`);
      row.append(el("span", "chain-who", speakerLabel(link.by)));
      row.append(el("span", "chain-word", link.word.toUpperCase()));
      row.append(el("span", "chain-points", link.by === "you" ? `+${link.points}` : ""));
      chainList.append(row);
    }
    if (state.chain.length > MAX_CHAIN_SHOWN) {
      const more = el("li", "chain-more", `… ${state.chain.length - MAX_CHAIN_SHOWN} earlier words`);
      chainList.prepend(more);
    }
  }

  function renderHud(state) {
    scoreValue.textContent = String(state.score);
    turnValue.textContent = `Turn ${Math.min(state.turn + 1, TURNS)} / ${TURNS}`;
    const seconds = Math.max(0, Math.ceil(state.timeLeft));
    timerText.textContent = `${seconds}s`;
    timerFill.style.width = `${Math.max(0, Math.min(100, (state.timeLeft / TURN_SECONDS) * 100))}%`;
    timerFill.classList.toggle("low", state.timeLeft <= 8);
    if (state.requiredLetter === null) {
      requiredLetter.textContent = "?";
      requiredNote.textContent = "FREE LETTER — play any word";
    } else {
      requiredLetter.textContent = state.requiredLetter.toUpperCase();
      requiredNote.textContent = "your word must start with this letter";
    }
    message.textContent = state.message;
    message.className = `message ${state.messageKind}`;
    hintButton.textContent = state.hintsLeft > 0 ? `Hint (${state.hintsLeft} left)` : "Hint (used)";
    hintButton.disabled = state.hintsLeft <= 0;
  }

  function renderOver(state) {
    finalScore.textContent = String(state.score);
    finalTitle.textContent = state.finalTitle;
    finalBest.textContent = state.bestWord
      ? `${state.bestWord.toUpperCase()} (+${state.bestPoints})`
      : "—";
    finalWords.textContent = String(state.chain.filter((link) => link.by === "you").length);
    finalChain.replaceChildren();
    const shownFinal = state.chain.slice(-MAX_FINAL_SHOWN);
    if (state.chain.length > MAX_FINAL_SHOWN) {
      finalChain.append(el("li", "chain-more", `… ${state.chain.length - MAX_FINAL_SHOWN} earlier words`));
    }
    for (const link of shownFinal) {
      const row = el("li", `chain-row ${link.by}`);
      row.append(el("span", "chain-who", speakerLabel(link.by)));
      row.append(el("span", "chain-word", link.word.toUpperCase()));
      row.append(el("span", "chain-points", link.by === "you" ? `+${link.points}` : ""));
      finalChain.append(row);
    }
  }

  /** Paint one frame of the duel. */
  function draw(state, best) {
    bestValue.textContent = String(best);
    titleScreen.hidden = state.screen !== SCREEN_TITLE;
    playScreen.hidden = state.screen !== SCREEN_PLAY && state.screen !== SCREEN_PAUSED;
    overScreen.hidden = state.screen !== SCREEN_OVER;
    root.dataset.screen = state.screen;
    if (state.screen === SCREEN_TITLE) {
      status.textContent = "ECHO WORDS. Press Start to play the word-chain duel.";
      return;
    }
    renderChain(state);
    renderHud(state);
    if (state.screen === SCREEN_PAUSED) {
      status.textContent = "Paused. Press P or Resume to keep playing.";
    } else if (state.screen === SCREEN_OVER) {
      renderOver(state);
      status.textContent = `Duel over. ${state.score} points, ${state.finalTitle}.`;
    } else {
      status.textContent = state.message;
    }
  }

  return { draw };
}

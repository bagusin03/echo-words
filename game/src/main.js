// ECHO WORDS — boot and the one loop: the timer ticks every frame, the
// renderer repaints only when something changed, and the duel's state
// machine does the rest. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop and sets window.__shotReady.
import { BEST_KEY } from "./config.js";
import { createDuel } from "./game.js";
import { createRandom } from "./random.js";
import { createRenderer } from "./render.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const seedParam = Number.parseInt(params.get("seed") ?? "", 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const input = document.getElementById("word-input");
const playButton = document.getElementById("play-button");
const hintButton = document.getElementById("hint-button");
const pauseButton = document.getElementById("pause-button");
const startButton = document.getElementById("start-button");
const againButton = document.getElementById("again-button");
const resumeButton = document.getElementById("resume-button");
const rulesToggle = document.getElementById("rules-toggle");
const rulesPanel = document.getElementById("rules-panel");

const renderer = createRenderer({
  root: "game",
  chain: "chain",
  requiredLetter: "required-letter",
  requiredNote: "required-note",
  score: "score-value",
  turn: "turn-value",
  timerFill: "timer-fill",
  timerText: "timer-text",
  message: "message",
  best: "best-value",
  hint: "hint-button",
  status: "status",
  titleScreen: "title-screen",
  playScreen: "play-screen",
  overScreen: "over-screen",
  finalScore: "final-score",
  finalTitle: "final-title",
  finalBest: "final-best",
  finalWords: "final-words",
  finalChain: "final-chain",
});

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, seed);
  if (staged.typed) input.value = staged.typed;
  input.disabled = true;
  playButton.disabled = true;
  hintButton.disabled = true;
  renderer.draw(staged.state, staged.best);
  // Paint twice (fonts, layout) and then signal the screenshot is ready.
  requestAnimationFrame(() => {
    renderer.draw(staged.state, staged.best);
    window.__shotReady = true;
  });
}

function runGame() {
  const duel = createDuel(createRandom(seed));
  const state = duel.state;
  let best = readBest();
  let lastSignature = "";
  let lastTime = performance.now();

  function signature() {
    return [
      state.screen,
      state.chain.length,
      state.score,
      state.message,
      Math.ceil(state.timeLeft),
      state.hintsLeft,
    ].join("|");
  }

  function drawIfChanged() {
    const next = signature();
    if (next === lastSignature) return;
    lastSignature = next;
    renderer.draw(state, best);
    if (state.screen === "over" && state.score > best) {
      best = state.score;
      saveBest(best);
      renderer.draw(state, best);
    }
  }

  function submitWord() {
    const raw = input.value;
    if (raw.trim() === "") return;
    const result = duel.playWord(raw);
    if (result.ok) {
      input.value = "";
      input.classList.remove("shake");
    } else {
      input.classList.remove("shake");
      // Restart the shake animation so a second miss shakes again.
      void input.offsetWidth;
      input.classList.add("shake");
    }
    input.focus();
    drawIfChanged();
  }

  playButton.addEventListener("click", submitWord);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submitWord();
    }
  });
  hintButton.addEventListener("click", () => {
    duel.hint();
    drawIfChanged();
  });
  pauseButton.addEventListener("click", () => {
    if (state.screen === "play") duel.pause();
    else if (state.screen === "paused") duel.resume();
    drawIfChanged();
  });
  startButton.addEventListener("click", () => {
    duel.start();
    input.disabled = false;
    playButton.disabled = false;
    input.focus();
    drawIfChanged();
  });
  againButton.addEventListener("click", () => {
    duel.start();
    input.disabled = false;
    playButton.disabled = false;
    input.value = "";
    input.focus();
    drawIfChanged();
  });
  resumeButton.addEventListener("click", () => {
    duel.resume();
    drawIfChanged();
  });
  rulesToggle.addEventListener("click", () => {
    rulesPanel.hidden = !rulesPanel.hidden;
    rulesToggle.textContent = rulesPanel.hidden ? "How to play ?" : "Hide the rules ▲";
  });
  window.addEventListener("keydown", (event) => {
    if (event.target === input) return;
    if (event.key === "h" || event.key === "H") {
      duel.hint();
      drawIfChanged();
    } else if (event.key === "p" || event.key === "P") {
      if (state.screen === "play") duel.pause();
      else if (state.screen === "paused") duel.resume();
      drawIfChanged();
    } else if (event.key === " " || event.key === "Enter") {
      if (state.screen === "title") startButton.click();
      else if (state.screen === "over") againButton.click();
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.screen === "play") {
      duel.pause();
      drawIfChanged();
    }
  });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - lastTime) / 1000, 0.25);
    lastTime = now;
    duel.tick(dt);
    drawIfChanged();
  }

  renderer.draw(state, best);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

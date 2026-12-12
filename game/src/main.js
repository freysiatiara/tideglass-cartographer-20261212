// Tideglass Cartographer — game orchestration: run state, the tide clock that
// swaps the coral gates, smooth walking, scoring, HUD updates, and the win
// banner. Rendering lives in render-board.js and minimap.js; the maze itself
// is generated in maze-generator.js.

import { CHARTS, gradeRun, scoreRun } from "./charts.js";
import { canWalk, cellKey, findRoute, generateMaze } from "./maze-generator.js";
import { boardGeometry, burstParticles, cellCenter, drawBoard, stepParticles } from "./render-board.js";
import { drawMinimap } from "./minimap.js";
import { bindBoardClick, bindKeyboard } from "./input.js";
import { isSoundEnabled, playBump, playFinishFanfare, playHintPing, playStarChime, playStep, playTideWash, setSoundEnabled } from "./sound.js";
import { readShotRequest, stageShotRun } from "./demo-shots.js";

const board = document.getElementById("board");
const boardCtx = board.getContext("2d");
const minimap = document.getElementById("minimap");
const minimapCtx = minimap.getContext("2d");
const hud = {
  chartName: document.getElementById("chart-name"),
  time: document.getElementById("stat-time"),
  steps: document.getElementById("stat-steps"),
  stars: document.getElementById("stat-stars"),
  charted: document.getElementById("stat-charted"),
  tide: document.getElementById("stat-tide"),
  message: document.getElementById("message"),
  banner: document.getElementById("banner"),
  bannerTitle: document.getElementById("banner-title"),
  bannerStats: document.getElementById("banner-stats"),
  bannerNext: document.getElementById("banner-next"),
  soundButton: document.getElementById("btn-sound"),
};

let state = null;
let lastFrameMs = performance.now();

function startChart(chartIndex, seedOverride) {
  const chart = CHARTS[chartIndex];
  const maze = generateMaze(chart.cols, chart.rows, seedOverride || chart.seed, chart.gates);
  state = {
    chart,
    chartIndex,
    maze,
    player: { ...maze.start },
    playerPixel: { px: 0, py: 0 },
    facing: { dx: 1, dy: 0 },
    trail: [{ ...maze.start }],
    charted: new Set([cellKey(maze.start.x, maze.start.y)]),
    steps: 0,
    starsCollected: 0,
    hintsUsed: 0,
    elapsedSeconds: 0,
    tidePhase: 0,
    tideClock: 0,
    running: true,
    finished: false,
    walkQueue: [],
    hintRoute: null,
    hintUntilMs: 0,
    pendingHint: false,
    particles: [],
    bumpUntilMs: 0,
  };
  snapPlayerPixel();
  hud.banner.hidden = true;
  hud.chartName.textContent = chart.name + " · reach the EXIT";
  setMessage("Chart the gold ink to the EXIT. Mind the coral tide-gates.");
  markActiveChartButton();
  updateHud();
}

function snapPlayerPixel() {
  const geo = boardGeometry(board, state.maze);
  state.playerPixel = cellCenter(geo, state.player.x, state.player.y);
}

function setMessage(text) {
  hud.message.textContent = text;
}

function markActiveChartButton() {
  document.querySelectorAll("#levels button").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.level) === state.chartIndex);
  });
}

function tryWalk(direction) {
  if (!state.running || state.finished) return;
  state.walkQueue = [];
  if (!canWalk(state.maze, state.player.x, state.player.y, direction, state.tidePhase)) {
    state.facing = { dx: direction.dx, dy: direction.dy };
    state.bumpUntilMs = performance.now() + 140;
    playBump();
    setMessage(blockedReason(direction));
    return;
  }
  walkOneCell(
    { x: state.player.x + direction.dx, y: state.player.y + direction.dy },
    { direction },
  );
}

function blockedReason(direction) {
  const nx = state.player.x + direction.dx;
  const ny = state.player.y + direction.dy;
  const cell = state.maze.cells[state.player.y][state.player.x];
  if (!cell.walls[direction.wall] && nx >= 0 && ny >= 0) {
    return "That coral tide-gate is shut — wait for the tide to turn, or go around.";
  }
  return "Glass wall. The chart only opens where the corridor does.";
}

function walkOneCell(next, options) {
  const opts = options || {};
  if (opts.direction) state.facing = { dx: opts.direction.dx, dy: opts.direction.dy };
  else state.facing = { dx: Math.sign(next.x - state.player.x), dy: Math.sign(next.y - state.player.y) };
  state.player = { x: next.x, y: next.y };
  state.steps += 1;
  state.trail.push({ x: next.x, y: next.y });
  state.charted.add(cellKey(next.x, next.y));
  if (opts.instant) snapPlayerPixel();
  if (!opts.silent) playStep();
  collectStarAt(next, opts);
  if (next.x === state.maze.exit.x && next.y === state.maze.exit.y) {
    finishRun(opts);
  }
  updateHud();
}

function collectStarAt(cell, opts) {
  for (const star of state.maze.stars) {
    if (star.taken || star.x !== cell.x || star.y !== cell.y) continue;
    star.taken = true;
    state.starsCollected += 1;
    const geo = boardGeometry(board, state.maze);
    burstParticles(state, geo, cell, "#ffc94d", 26);
    if (!opts.silent) {
      playStarChime();
      setMessage("Compass star charted! +250. " + state.starsCollected + " of " + state.maze.stars.length + " found.");
    }
  }
}

function walkToCell(target) {
  if (!state.running || state.finished) return;
  const route = findRoute(state.maze, state.player, target, state.tidePhase);
  if (!route || route.length === 0) {
    setMessage("No open corridor reaches there right now — the tide may change that.");
    return;
  }
  state.walkQueue = route;
  setMessage("Walking the charted route… any key takes back control.");
}

function useHint() {
  if (!state.running || state.finished) return;
  const route = findRoute(state.maze, state.player, state.maze.exit, state.tidePhase);
  if (!route) {
    setMessage("No route while this tide holds. Wait for the gates to swap.");
    return;
  }
  state.hintsUsed += 1;
  state.elapsedSeconds += 5;
  state.hintRoute = route;
  state.hintUntilMs = performance.now() + 2600;
  playHintPing();
  setMessage("Hint route inked in white dashes (+5s). It fades — memorize the turns.");
  updateHud();
}

function finishRun(opts) {
  if (state.finished) return;
  state.finished = true;
  state.running = false;
  state.walkQueue = [];
  const geo = boardGeometry(board, state.maze);
  burstParticles(state, geo, state.maze.exit, "#2ee6c8", 46);
  burstParticles(state, geo, state.maze.exit, "#ffc94d", 34);
  if (!opts || !opts.silent) playFinishFanfare();
  const score = scoreRun(state.chart, state.elapsedSeconds, state.steps, state.starsCollected, state.hintsUsed);
  const grade = gradeRun(state.chart, state.elapsedSeconds, state.starsCollected);
  hud.bannerTitle.textContent = "You reached the Tidegate";
  hud.bannerStats.innerHTML =
    state.chart.name + "<br>" +
    "Time <b>" + formatTime(state.elapsedSeconds) + "</b> · Steps <b>" + state.steps + "</b> · Stars <b>" +
    state.starsCollected + "/" + state.maze.stars.length + "</b> · Charted <b>" + chartedPercent() + "%</b><br>" +
    "Score <b>" + score.toLocaleString("en-US") + "</b> · " + grade;
  hud.bannerNext.textContent = state.chartIndex < CHARTS.length - 1 ? "Next chart →" : "Sail Chart I again →";
  hud.banner.hidden = false;
  setMessage("Chart complete. The gold ink is the map you made.");
  updateHud();
}

function chartedPercent() {
  return Math.round((state.charted.size / (state.maze.cols * state.maze.rows)) * 100);
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return minutes + ":" + rest.toFixed(1).padStart(4, "0");
}

function updateHud() {
  hud.time.textContent = formatTime(state.elapsedSeconds);
  hud.steps.textContent = String(state.steps);
  hud.stars.textContent = "★ " + state.starsCollected + "/" + state.maze.stars.length;
  hud.charted.textContent = chartedPercent() + "%";
  const tideLeft = Math.max(0, state.chart.tideSeconds - state.tideClock);
  hud.tide.textContent = tideLeft.toFixed(1) + "s";
}

function advanceTide(deltaSeconds) {
  state.tideClock += deltaSeconds;
  if (state.tideClock >= state.chart.tideSeconds) {
    state.tideClock = 0;
    state.tidePhase = state.tidePhase === 0 ? 1 : 0;
    playTideWash();
    setMessage("The tide turns — coral gates swap open and shut.");
    // A queued click-route may now cross a shut gate; re-plan it or drop it.
    if (state.walkQueue.length > 0) {
      const target = state.walkQueue[state.walkQueue.length - 1];
      const replanned = findRoute(state.maze, state.player, target, state.tidePhase);
      state.walkQueue = replanned || [];
    }
  }
}

let walkCooldown = 0;
function advanceWalkQueue(deltaSeconds) {
  walkCooldown -= deltaSeconds;
  if (state.walkQueue.length === 0 || walkCooldown > 0 || state.finished) return;
  const next = state.walkQueue.shift();
  const dx = next.x - state.player.x;
  const dy = next.y - state.player.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) {
    state.walkQueue = [];
    return;
  }
  walkOneCell(next, {});
  walkCooldown = 0.11;
}

function easePlayerPixel(deltaSeconds) {
  const geo = boardGeometry(board, state.maze);
  const target = cellCenter(geo, state.player.x, state.player.y);
  const blend = Math.min(1, deltaSeconds * 14);
  state.playerPixel.px += (target.px - state.playerPixel.px) * blend;
  state.playerPixel.py += (target.py - state.playerPixel.py) * blend;
}

function frame(nowMs) {
  const deltaSeconds = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;
  if (state.running && !state.finished) {
    state.elapsedSeconds += deltaSeconds;
    advanceTide(deltaSeconds);
    advanceWalkQueue(deltaSeconds);
    updateHud();
  }
  easePlayerPixel(deltaSeconds);
  stepParticles(state);
  drawBoard(boardCtx, board, state, nowMs);
  drawMinimap(minimapCtx, minimap, state);
  requestAnimationFrame(frame);
}

function toggleSound() {
  setSoundEnabled(!isSoundEnabled());
  hud.soundButton.textContent = isSoundEnabled() ? "Sound: on (M)" : "Sound: off (M)";
  setMessage(isSoundEnabled() ? "Sound on — glass steps and tide washes." : "Sound off.");
}

function bindControls() {
  bindKeyboard({
    onWalk: tryWalk,
    onHint: useHint,
    onRestart: () => startChart(state.chartIndex),
    onToggleSound: toggleSound,
    onConfirm: () => {
      if (state.finished) startChart((state.chartIndex + 1) % CHARTS.length);
    },
    onSelectChart: (index) => startChart(index),
  });
  bindBoardClick(board, () => boardGeometry(board, state.maze), () => state.maze, {
    onWalkTo: walkToCell,
  });
  document.getElementById("btn-hint").addEventListener("click", useHint);
  document.getElementById("btn-restart").addEventListener("click", () => startChart(state.chartIndex));
  hud.soundButton.addEventListener("click", toggleSound);
  document.querySelectorAll("#levels button").forEach((button) => {
    button.addEventListener("click", () => startChart(Number(button.dataset.level)));
  });
  document.getElementById("banner-next").addEventListener("click", () => {
    startChart((state.chartIndex + 1) % CHARTS.length);
  });
  document.getElementById("banner-replay").addEventListener("click", () => startChart(state.chartIndex));
}

function boot() {
  const shot = readShotRequest(window.location.search);
  bindControls();
  if (shot) {
    startChart(shot.chartIndex);
    stageShotRun(state, shot, walkOneCell, finishRun);
    if (state.pendingHint) {
      state.pendingHint = false;
      const route = findRoute(state.maze, state.player, state.maze.exit, state.tidePhase);
      state.hintRoute = route;
      state.hintUntilMs = performance.now() + 60000;
      state.hintsUsed = 1;
      setMessage("Hint route inked in white dashes (+5s). It fades — memorize the turns.");
    }
    if (shot.finish) {
      // Keep the banner stats honest for the staged finishing time.
      state.elapsedSeconds = shot.elapsedSeconds;
      state.finished = false;
      finishRun({ silent: true });
    }
    snapPlayerPixel();
    updateHud();
  } else {
    startChart(0);
  }
  requestAnimationFrame(frame);
}

boot();

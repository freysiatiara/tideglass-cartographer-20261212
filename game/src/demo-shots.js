// Screenshot staging: ?shot=cover|hint|deep|win walks the real solution route
// partway (or to the gate) so screenshots show a genuine mid-run state — gold
// ink laid down, chart partly filled, stars collected on the way.

import { findRoute } from "./maze-generator.js";

export const SHOT_STATES = {
  cover: { chartIndex: 1, routeFraction: 0.62, elapsedSeconds: 47.3, extraSteps: 6, starDetour: true },
  hint: { chartIndex: 0, routeFraction: 0.42, elapsedSeconds: 26.8, extraSteps: 5, showHint: true },
  deep: { chartIndex: 2, routeFraction: 0.55, elapsedSeconds: 83.5, extraSteps: 10, starDetour: true },
  win: { chartIndex: 1, routeFraction: 1, elapsedSeconds: 96.4, extraSteps: 8, finish: true, starDetour: true },
};

export function readShotRequest(search) {
  const params = new URLSearchParams(search);
  const name = params.get("shot");
  if (!name || !SHOT_STATES[name]) return null;
  return { name, ...SHOT_STATES[name] };
}

function walkStarDetour(state, walkOneCell) {
  // Detour to the nearest compass star and back, as a real run would: the
  // gold trail gains a branch and the star counter shows the reward.
  let best = null;
  for (const star of state.maze.stars) {
    const there = findRoute(state.maze, state.player, star, state.tidePhase);
    if (there && (!best || there.length < best.there.length)) best = { star, there };
  }
  if (!best) return;
  for (const cell of best.there) walkOneCell(cell, { silent: true, instant: true });
  const back = findRoute(state.maze, state.player, state.maze.start, state.tidePhase) || [];
  for (const cell of back) walkOneCell(cell, { silent: true, instant: true });
}

export function stageShotRun(state, shot, walkOneCell, finishRun) {
  if (shot.starDetour) walkStarDetour(state, walkOneCell);
  const route = findRoute(state.maze, state.maze.start, state.maze.exit, state.tidePhase) || [];
  const targetSteps = Math.max(4, Math.floor(route.length * shot.routeFraction));
  for (let i = 0; i < targetSteps && i < route.length; i++) {
    walkOneCell(route[i], { silent: true, instant: true });
  }
  // A few honest wrong turns in the step count, as a real run would have.
  state.steps += shot.extraSteps;
  state.elapsedSeconds = shot.elapsedSeconds;
  if (shot.showHint) state.pendingHint = true;
  if (shot.finish) finishRun({ staged: true });
}

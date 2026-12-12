// The side chart: dark parchment that fills with gold ink on every corridor
// the player has walked, with the exit, stars and player always marked.

import { cellKey, gateIsOpen } from "./maze-generator.js";

export function drawMinimap(ctx, canvas, state) {
  const { maze } = state;
  const pad = 10;
  const cell = Math.min((canvas.width - pad * 2) / maze.cols, (canvas.height - pad * 2) / maze.rows);
  const originX = (canvas.width - cell * maze.cols) / 2;
  const originY = (canvas.height - cell * maze.rows) / 2;

  ctx.fillStyle = "#04101b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Uncharted sea stays dark; charted cells fill with gold.
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const charted = state.charted.has(cellKey(x, y));
      ctx.fillStyle = charted ? "rgba(255, 183, 54, 0.92)" : "rgba(38, 84, 104, 0.55)";
      ctx.fillRect(originX + x * cell + 0.5, originY + y * cell + 0.5, cell - 1, cell - 1);
    }
  }

  // Wall ticks on charted cells so the filled map keeps the maze's shape.
  ctx.strokeStyle = "rgba(6, 26, 38, 0.85)";
  ctx.lineWidth = Math.max(1, cell * 0.16);
  ctx.beginPath();
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      if (!state.charted.has(cellKey(x, y))) continue;
      const left = originX + x * cell;
      const top = originY + y * cell;
      const walls = maze.cells[y][x].walls;
      if (walls.n) { ctx.moveTo(left, top); ctx.lineTo(left + cell, top); }
      if (walls.w) { ctx.moveTo(left, top); ctx.lineTo(left, top + cell); }
      if (walls.e) { ctx.moveTo(left + cell, top); ctx.lineTo(left + cell, top + cell); }
      if (walls.s) { ctx.moveTo(left, top + cell); ctx.lineTo(left + cell, top + cell); }
    }
  }
  ctx.stroke();

  // Tide-gates as coral ticks, bright when shut.
  for (const gate of maze.gates.values()) {
    const mx = originX + ((gate.ax + gate.bx) / 2 + 0.5) * cell;
    const my = originY + ((gate.ay + gate.by) / 2 + 0.5) * cell;
    ctx.fillStyle = gateIsOpen(gate, state.tidePhase) ? "rgba(255,122,102,0.45)" : "#ff7a66";
    ctx.beginPath();
    ctx.arc(mx, my, Math.max(2, cell * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }

  for (const star of maze.stars) {
    if (star.taken) continue;
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(originX + (star.x + 0.5) * cell, originY + (star.y + 0.5) * cell, Math.max(2, cell * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }

  // Exit beacon and player dot, ringed so they survive being shrunk.
  const exitPx = originX + (maze.exit.x + 0.5) * cell;
  const exitPy = originY + (maze.exit.y + 0.5) * cell;
  ctx.fillStyle = "#2ee6c8";
  ctx.strokeStyle = "#eafffa";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(exitPx, exitPy, Math.max(4, cell * 0.36), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const playerPx = originX + (state.player.x + 0.5) * cell;
  const playerPy = originY + (state.player.y + 0.5) * cell;
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#b97e12";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(playerPx, playerPy, Math.max(3.5, cell * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

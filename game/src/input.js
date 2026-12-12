// Keyboard and mouse input: WASD/arrows walk one corridor, clicking a cell
// walks the charted route there, and single keys drive hint/restart/sound.

import { DIRECTIONS } from "./maze-generator.js";

const KEY_TO_DIRECTION = {
  arrowup: DIRECTIONS[0],
  w: DIRECTIONS[0],
  arrowright: DIRECTIONS[1],
  d: DIRECTIONS[1],
  arrowdown: DIRECTIONS[2],
  s: DIRECTIONS[2],
  arrowleft: DIRECTIONS[3],
  a: DIRECTIONS[3],
};

export function bindKeyboard(handlers) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    const direction = KEY_TO_DIRECTION[key];
    if (direction) {
      event.preventDefault();
      handlers.onWalk(direction);
      return;
    }
    if (key === "h") handlers.onHint();
    else if (key === "r") handlers.onRestart();
    else if (key === "m") handlers.onToggleSound();
    else if (key === "enter" || key === " ") handlers.onConfirm();
    else if (key === "1" || key === "2" || key === "3") handlers.onSelectChart(Number(key) - 1);
  });
}

export function bindBoardClick(canvas, getGeometry, mazeOf, handlers) {
  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (event.clientX - rect.left) * scaleX;
    const py = (event.clientY - rect.top) * scaleY;
    const geo = getGeometry();
    const maze = mazeOf();
    const cellX = Math.floor((px - geo.originX) / geo.cell);
    const cellY = Math.floor((py - geo.originY) / geo.cell);
    if (cellX < 0 || cellY < 0 || cellX >= maze.cols || cellY >= maze.rows) return;
    handlers.onWalkTo({ x: cellX, y: cellY });
  });
}

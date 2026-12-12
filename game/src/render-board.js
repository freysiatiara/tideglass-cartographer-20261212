// Canvas rendering of the glass labyrinth: star-chart floor, glowing glass
// walls, gold ink trail, coral tide-gates, compass stars, the Tidegate exit
// spiral with its EXIT label, the brass compass player, and particles.

import { cellKey, gateIsOpen } from "./maze-generator.js";

export function boardGeometry(canvas, maze) {
  const pad = 26;
  const cell = Math.min((canvas.width - pad * 2) / maze.cols, (canvas.height - pad * 2) / maze.rows);
  const width = cell * maze.cols;
  const height = cell * maze.rows;
  return {
    pad,
    cell,
    originX: (canvas.width - width) / 2,
    originY: (canvas.height - height) / 2,
    width,
    height,
  };
}

export function cellCenter(geo, x, y) {
  return {
    px: geo.originX + (x + 0.5) * geo.cell,
    py: geo.originY + (y + 0.5) * geo.cell,
  };
}

export function drawBoard(ctx, canvas, state, nowMs) {
  const { maze, chart } = state;
  const geo = boardGeometry(canvas, maze);
  drawChartFloor(ctx, canvas, geo, chart);
  drawGoldInkTrail(ctx, geo, state);
  drawHintRoute(ctx, geo, state, nowMs);
  drawCompassStars(ctx, geo, maze, nowMs);
  drawTidegateExit(ctx, geo, maze, nowMs);
  drawGlassWalls(ctx, geo, maze, chart);
  drawTideGates(ctx, geo, maze, state.tidePhase, nowMs);
  drawStartMarker(ctx, geo, maze);
  drawParticles(ctx, state.particles);
  drawBrassCompassPlayer(ctx, geo, state, nowMs);
  return geo;
}

function drawChartFloor(ctx, canvas, geo, chart) {
  const sea = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  sea.addColorStop(0, "#081c2c");
  sea.addColorStop(0.55, "#071626");
  sea.addColorStop(1, "#0a2436");
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Faint constellation specks on the sea around the chart.
  ctx.fillStyle = "rgba(190, 240, 230, 0.5)";
  for (let i = 0; i < 90; i++) {
    const sx = ((i * 173) % canvas.width) + ((i * 37) % 13);
    const sy = ((i * 211) % canvas.height) + ((i * 53) % 11);
    const r = i % 7 === 0 ? 1.7 : 1;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // The chart itself: alternating deep-glass floor tiles.
  for (let y = 0; y < Math.round(geo.height / geo.cell); y++) {
    for (let x = 0; x < Math.round(geo.width / geo.cell); x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? chart.floor : chart.floorAlt;
      ctx.fillRect(geo.originX + x * geo.cell, geo.originY + y * geo.cell, geo.cell + 0.5, geo.cell + 0.5);
    }
  }

  // Survey dots at tile corners, like a printed nautical chart.
  ctx.fillStyle = "rgba(160, 220, 210, 0.16)";
  const cols = Math.round(geo.width / geo.cell);
  const rows = Math.round(geo.height / geo.cell);
  for (let y = 0; y <= rows; y++) {
    for (let x = 0; x <= cols; x++) {
      ctx.beginPath();
      ctx.arc(geo.originX + x * geo.cell, geo.originY + y * geo.cell, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = "rgba(255, 201, 77, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(geo.originX - 7, geo.originY - 7, geo.width + 14, geo.height + 14);
}

function drawGoldInkTrail(ctx, geo, state) {
  const trail = state.trail;
  if (trail.length === 0) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // Wide soft under-glow, then the bright ink line on top.
  for (const pass of [
    { width: geo.cell * 0.52, style: "rgba(255, 170, 40, 0.20)" },
    { width: geo.cell * 0.3, style: "rgba(255, 190, 60, 0.55)" },
    { width: geo.cell * 0.15, style: "#ffd166" },
  ]) {
    ctx.strokeStyle = pass.style;
    ctx.lineWidth = Math.max(2, pass.width);
    ctx.beginPath();
    trail.forEach((cell, index) => {
      const { px, py } = cellCenter(geo, cell.x, cell.y);
      if (index === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // Ink blots on every charted cell so the filled map reads at a glance.
  ctx.fillStyle = "rgba(255, 201, 77, 0.30)";
  for (const key of state.charted) {
    const [x, y] = key.split(",").map(Number);
    const { px, py } = cellCenter(geo, x, y);
    ctx.beginPath();
    ctx.arc(px, py, geo.cell * 0.21, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHintRoute(ctx, geo, state, nowMs) {
  if (!state.hintRoute || nowMs > state.hintUntilMs) return;
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.lineWidth = Math.max(2.5, geo.cell * 0.09);
  ctx.setLineDash([geo.cell * 0.22, geo.cell * 0.18]);
  ctx.lineDashOffset = -nowMs / 40;
  ctx.beginPath();
  const start = cellCenter(geo, state.player.x, state.player.y);
  ctx.moveTo(start.px, start.py);
  for (const cell of state.hintRoute) {
    const { px, py } = cellCenter(geo, cell.x, cell.y);
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function drawCompassStars(ctx, geo, maze, nowMs) {
  for (const star of maze.stars) {
    if (star.taken) continue;
    const { px, py } = cellCenter(geo, star.x, star.y);
    const pulse = 1 + Math.sin(nowMs / 280 + star.id * 2) * 0.12;
    const r = geo.cell * 0.3 * pulse;
    ctx.save();
    ctx.shadowColor = "rgba(255, 201, 77, 0.9)";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ffc94d";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 === 0 ? r : r * 0.45;
      const vx = px + Math.cos(angle) * radius;
      const vy = py + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.arc(px, py, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawTidegateExit(ctx, geo, maze, nowMs) {
  const { px, py } = cellCenter(geo, maze.exit.x, maze.exit.y);
  const r = geo.cell * 0.46;
  ctx.save();
  // Beacon glow so the way out is findable from anywhere on the chart.
  const glow = ctx.createRadialGradient(px, py, 2, px, py, geo.cell * 1.5);
  glow.addColorStop(0, "rgba(46, 230, 200, 0.55)");
  glow.addColorStop(1, "rgba(46, 230, 200, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(px, py, geo.cell * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Rotating spiral gate.
  ctx.translate(px, py);
  ctx.rotate(nowMs / 1400);
  ctx.strokeStyle = "#2ee6c8";
  ctx.lineWidth = Math.max(3, geo.cell * 0.1);
  ctx.lineCap = "round";
  ctx.shadowColor = "rgba(46, 230, 200, 0.95)";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let t = 0; t <= Math.PI * 4.2; t += 0.16) {
    const spiralR = (t / (Math.PI * 4.2)) * r;
    const vx = Math.cos(t) * spiralR;
    const vy = Math.sin(t) * spiralR;
    if (t === 0) ctx.moveTo(vx, vy);
    else ctx.lineTo(vx, vy);
  }
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#eafffa";
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.5, geo.cell * 0.09), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // EXIT label plate under the spiral.
  ctx.save();
  ctx.font = "800 " + Math.max(14, geo.cell * 0.42) + "px 'Segoe UI', Arial, sans-serif";
  const label = "EXIT →";
  const textWidth = ctx.measureText(label).width;
  const plateW = textWidth + 16;
  const plateH = Math.max(21, geo.cell * 0.58);
  const plateX = Math.min(px - plateW - geo.cell * 0.55, geo.originX + geo.width - plateW);
  const plateY = py - plateH / 2;
  ctx.fillStyle = "rgba(4, 40, 34, 0.92)";
  ctx.strokeStyle = "#2ee6c8";
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, plateX, plateY, plateW, plateH, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#bafff0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, plateX + plateW / 2, plateY + plateH / 2 + 1);
  ctx.restore();
}

function drawGlassWalls(ctx, geo, maze, chart) {
  const segments = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const cell = maze.cells[y][x];
      const left = geo.originX + x * geo.cell;
      const top = geo.originY + y * geo.cell;
      if (cell.walls.n) segments.push([left, top, left + geo.cell, top]);
      if (cell.walls.w) segments.push([left, top, left, top + geo.cell]);
      if (x === maze.cols - 1 && cell.walls.e) segments.push([left + geo.cell, top, left + geo.cell, top + geo.cell]);
      if (y === maze.rows - 1 && cell.walls.s) segments.push([left, top + geo.cell, left + geo.cell, top + geo.cell]);
    }
  }
  ctx.save();
  ctx.lineCap = "round";
  // Deep glass body, then a bright rim light offset toward the top-left.
  ctx.strokeStyle = chart.wallDeep;
  ctx.lineWidth = Math.max(5, geo.cell * 0.2);
  strokeSegments(ctx, segments, 0, 0);
  ctx.strokeStyle = chart.wall;
  ctx.lineWidth = Math.max(3, geo.cell * 0.115);
  ctx.shadowColor = chart.wall;
  ctx.shadowBlur = 7;
  strokeSegments(ctx, segments, 0, 0);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = Math.max(1.2, geo.cell * 0.035);
  strokeSegments(ctx, segments, -geo.cell * 0.03, -geo.cell * 0.03);
  ctx.restore();
}

function strokeSegments(ctx, segments, offsetX, offsetY) {
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1 + offsetX, y1 + offsetY);
    ctx.lineTo(x2 + offsetX, y2 + offsetY);
  }
  ctx.stroke();
}

function drawTideGates(ctx, geo, maze, tidePhase, nowMs) {
  for (const gate of maze.gates.values()) {
    const open = gateIsOpen(gate, tidePhase);
    const a = cellCenter(geo, gate.ax, gate.ay);
    const b = cellCenter(geo, gate.bx, gate.by);
    const mx = (a.px + b.px) / 2;
    const my = (a.py + b.py) / 2;
    const horizontal = gate.ay === gate.by; // gate bar runs across the passage
    const half = geo.cell * 0.46;
    ctx.save();
    if (open) {
      // Open gate: two coral posts pulled back to the walls, passage clear.
      ctx.fillStyle = "#ff7a66";
      const post = Math.max(4, geo.cell * 0.14);
      if (horizontal) {
        ctx.fillRect(mx - post / 2, my - half, post, post * 1.4);
        ctx.fillRect(mx - post / 2, my + half - post * 1.4, post, post * 1.4);
      } else {
        ctx.fillRect(mx - half, my - post / 2, post * 1.4, post);
        ctx.fillRect(mx + half - post * 1.4, my - post / 2, post * 1.4, post);
      }
      ctx.fillStyle = "rgba(255, 122, 102, 0.85)";
      ctx.font = "800 " + Math.max(9, geo.cell * 0.26) + "px Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("~", mx, my);
    } else {
      // Shut gate: striped coral bars with a warning shimmer.
      const shimmer = 0.75 + Math.sin(nowMs / 160) * 0.25;
      ctx.strokeStyle = "rgba(255, 122, 102," + shimmer.toFixed(3) + ")";
      ctx.lineWidth = Math.max(4, geo.cell * 0.15);
      ctx.lineCap = "round";
      ctx.shadowColor = "rgba(255, 122, 102, 0.8)";
      ctx.shadowBlur = 9;
      for (const fraction of [-0.3, 0, 0.3]) {
        ctx.beginPath();
        if (horizontal) {
          ctx.moveTo(mx + fraction * geo.cell, my - half);
          ctx.lineTo(mx + fraction * geo.cell, my + half);
        } else {
          ctx.moveTo(mx - half, my + fraction * geo.cell);
          ctx.lineTo(mx + half, my + fraction * geo.cell);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffd9d2";
      ctx.beginPath();
      ctx.arc(mx, my, Math.max(3, geo.cell * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawStartMarker(ctx, geo, maze) {
  const { px, py } = cellCenter(geo, maze.start.x, maze.start.y);
  ctx.save();
  ctx.strokeStyle = "rgba(255, 243, 196, 0.8)";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(px, py, geo.cell * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBrassCompassPlayer(ctx, geo, state, nowMs) {
  const { px, py } = state.playerPixel;
  const r = geo.cell * 0.44;
  const bob = Math.sin(nowMs / 240) * geo.cell * 0.02;
  ctx.save();
  ctx.translate(px, py + bob);
  // Soft shadow and halo.
  ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
  ctx.beginPath();
  ctx.ellipse(0, r * 0.85, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 2.1);
  halo.addColorStop(0, "rgba(255, 201, 77, 0.4)");
  halo.addColorStop(1, "rgba(255, 201, 77, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // Brass ring.
  const brass = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.15, 0, 0, r);
  brass.addColorStop(0, "#fff3c4");
  brass.addColorStop(0.55, "#ffc94d");
  brass.addColorStop(1, "#a86f0d");
  ctx.fillStyle = brass;
  ctx.shadowColor = "rgba(255, 201, 77, 0.85)";
  ctx.shadowBlur = 13;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#14586e";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  // Compass needle pointing the way the player last walked.
  const angle = Math.atan2(state.facing.dy, state.facing.dx);
  ctx.rotate(angle);
  ctx.fillStyle = "#ff7a66";
  ctx.beginPath();
  ctx.moveTo(r * 0.62, 0);
  ctx.lineTo(-r * 0.14, -r * 0.2);
  ctx.lineTo(-r * 0.14, r * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#eaf6f2";
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, 0);
  ctx.lineTo(-r * 0.1, -r * 0.16);
  ctx.lineTo(-r * 0.1, r * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#ffc94d";
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const particle of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.px, particle.py, particle.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function burstParticles(state, geo, cell, color, count) {
  const { px, py } = cellCenter(geo, cell.x, cell.y);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 0.6 + Math.random() * 1.7;
    state.particles.push({
      px,
      py,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.4,
      radius: 2 + Math.random() * 3,
      life: 1,
      color,
    });
  }
}

export function stepParticles(state) {
  for (const particle of state.particles) {
    particle.px += particle.vx;
    particle.py += particle.vy;
    particle.vy += 0.03;
    particle.life -= 0.022;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function roundRectPath(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.arcTo(x + width, y, x + width, y + radius, radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
  ctx.lineTo(x + radius, y + height);
  ctx.arcTo(x, y + height, x, y + height - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

export { cellKey };

// Seeded maze generation: a perfect maze carved by a random walk, then a few
// extra loop passages braided in. Some braided passages become coral
// tide-gates, so the main route always exists but shortcuts come and go.

export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

export const DIRECTIONS = [
  { name: "north", dx: 0, dy: -1, wall: "n", opposite: "s" },
  { name: "east", dx: 1, dy: 0, wall: "e", opposite: "w" },
  { name: "south", dx: 0, dy: 1, wall: "s", opposite: "n" },
  { name: "west", dx: -1, dy: 0, wall: "w", opposite: "e" },
];

export function cellKey(x, y) {
  return x + "," + y;
}

export function edgeKey(ax, ay, bx, by) {
  const a = cellKey(ax, ay);
  const b = cellKey(bx, by);
  return a < b ? a + "|" + b : b + "|" + a;
}

function blankCell(x, y) {
  return { x, y, walls: { n: true, e: true, s: true, w: true }, visited: false };
}

export function generateMaze(cols, rows, seed, gateCount) {
  const random = makeSeededRandom(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    const row = [];
    for (let x = 0; x < cols; x++) row.push(blankCell(x, y));
    cells.push(row);
  }
  carvePerfectMaze(cells, cols, rows, random);
  const loopEdges = braidLoopPassages(cells, cols, rows, random);
  const gates = chooseTideGates(loopEdges, gateCount, random);
  const start = { x: 0, y: rows - 1 };
  const exit = { x: cols - 1, y: 0 };
  const stars = placeCompassStars(cells, cols, rows, start, exit, random);
  return { cols, rows, cells, gates, start, exit, stars, seed };
}

function carvePerfectMaze(cells, cols, rows, random) {
  const stack = [cells[rows - 1][0]];
  stack[0].visited = true;
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRECTIONS) {
      const nx = current.x + dir.dx;
      const ny = current.y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      if (!cells[ny][nx].visited) options.push({ dir, cell: cells[ny][nx] });
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const picked = options[Math.floor(random() * options.length)];
    current.walls[picked.dir.wall] = false;
    picked.cell.walls[picked.dir.opposite] = false;
    picked.cell.visited = true;
    stack.push(picked.cell);
  }
}

function braidLoopPassages(cells, cols, rows, random) {
  const loopEdges = [];
  const wanted = Math.round(cols * rows * 0.09);
  let guard = 0;
  while (loopEdges.length < wanted && guard < wanted * 60) {
    guard++;
    const x = Math.floor(random() * cols);
    const y = Math.floor(random() * rows);
    const dir = DIRECTIONS[Math.floor(random() * 2)]; // north or east only
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
    if (!cells[y][x].walls[dir.wall]) continue;
    cells[y][x].walls[dir.wall] = false;
    cells[ny][nx].walls[dir.opposite] = false;
    loopEdges.push({ ax: x, ay: y, bx: nx, by: ny });
  }
  return loopEdges;
}

function chooseTideGates(loopEdges, gateCount, random) {
  const shuffled = loopEdges.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  const gates = new Map();
  shuffled.slice(0, gateCount).forEach((edge, index) => {
    gates.set(edgeKey(edge.ax, edge.ay, edge.bx, edge.by), {
      ...edge,
      phase: index % 2, // half the gates open on each tide
    });
  });
  return gates;
}

function placeCompassStars(cells, cols, rows, start, exit, random) {
  const deadEnds = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const walls = cells[y][x].walls;
      const openings = [walls.n, walls.e, walls.s, walls.w].filter((w) => !w).length;
      const isStart = x === start.x && y === start.y;
      const isExit = x === exit.x && y === exit.y;
      if (openings === 1 && !isStart && !isExit) deadEnds.push({ x, y });
    }
  }
  for (let i = deadEnds.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = deadEnds[i];
    deadEnds[i] = deadEnds[j];
    deadEnds[j] = tmp;
  }
  // Spread the three stars across the chart instead of clustering them.
  deadEnds.sort((a, b) => a.x + (rows - a.y) - (b.x + (rows - b.y)));
  const picks = [];
  if (deadEnds.length > 0) picks.push(deadEnds[Math.floor(deadEnds.length * 0.2)]);
  if (deadEnds.length > 2) picks.push(deadEnds[Math.floor(deadEnds.length * 0.55)]);
  if (deadEnds.length > 4) picks.push(deadEnds[Math.floor(deadEnds.length * 0.9)]);
  return picks.map((cell, index) => ({ id: index, x: cell.x, y: cell.y, taken: false }));
}

export function gateIsOpen(gate, tidePhase) {
  return gate.phase === tidePhase;
}

export function canWalk(maze, fromX, fromY, dir, tidePhase) {
  const cell = maze.cells[fromY][fromX];
  if (cell.walls[dir.wall]) return false;
  const nx = fromX + dir.dx;
  const ny = fromY + dir.dy;
  if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return false;
  const gate = maze.gates.get(edgeKey(fromX, fromY, nx, ny));
  if (gate && !gateIsOpen(gate, tidePhase)) return false;
  return true;
}

export function findRoute(maze, from, to, tidePhase) {
  const queue = [{ x: from.x, y: from.y, path: [] }];
  const seen = new Set([cellKey(from.x, from.y)]);
  while (queue.length > 0) {
    const node = queue.shift();
    if (node.x === to.x && node.y === to.y) return node.path;
    for (const dir of DIRECTIONS) {
      if (!canWalk(maze, node.x, node.y, dir, tidePhase)) continue;
      const nx = node.x + dir.dx;
      const ny = node.y + dir.dy;
      const key = cellKey(nx, ny);
      if (seen.has(key)) continue;
      seen.add(key);
      queue.push({ x: nx, y: ny, path: node.path.concat([{ x: nx, y: ny }]) });
    }
  }
  return null;
}

// The three charts of the run. Each is bigger, has more tide-gates, and the
// tide turns faster, so later charts punish a route planned for the wrong tide.

export const CHARTS = [
  {
    name: "Chart I · Shallows of Vey",
    shortName: "I · Shallows",
    cols: 15,
    rows: 11,
    gates: 4,
    tideSeconds: 7,
    seed: 12071,
    parSeconds: 75,
    floor: "#0a2e3d",
    floorAlt: "#0d3648",
    wall: "#2ee6c8",
    wallDeep: "#0f7a68",
  },
  {
    name: "Chart II · The Glass Reef",
    shortName: "II · Glass Reef",
    cols: 21,
    rows: 14,
    gates: 7,
    tideSeconds: 6,
    seed: 481516,
    parSeconds: 120,
    floor: "#10283f",
    floorAlt: "#14324f",
    wall: "#38c8ff",
    wallDeep: "#1668a8",
  },
  {
    name: "Chart III · The Deep Chart",
    shortName: "III · Deep Chart",
    cols: 27,
    rows: 17,
    gates: 10,
    tideSeconds: 5,
    seed: 90210,
    parSeconds: 175,
    floor: "#1b1f42",
    floorAlt: "#232852",
    wall: "#b18cff",
    wallDeep: "#5b3ea8",
  },
];

export function scoreRun(chart, seconds, steps, stars, hintsUsed) {
  const base = 2000 + chart.cols * chart.rows * 4;
  const timeCost = Math.round(seconds * 6);
  const stepCost = steps * 2;
  const starBonus = stars * 250;
  const hintCost = hintsUsed * 120;
  return Math.max(50, base - timeCost - stepCost + starBonus - hintCost);
}

export function gradeRun(chart, seconds, stars) {
  if (seconds <= chart.parSeconds * 0.7 && stars >= 2) return "S — Master Cartographer";
  if (seconds <= chart.parSeconds) return "A — Tideglass Navigator";
  if (seconds <= chart.parSeconds * 1.6) return "B — Chart Runner";
  return "C — Still Charting";
}

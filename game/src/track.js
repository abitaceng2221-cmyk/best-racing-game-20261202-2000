// The Coral Cay circuit: one closed island loop, sampled from a smooth
// curve through hand-placed control points. The whole track fits on one
// screen, so a single screenshot shows its full shape: a long harbour
// straight along the bottom, a fast right-hand sweep, a climb past the
// lighthouse, esses over the lagoon, and a tight hairpin on the west beach.

export const TRACK_WIDTH = 92;
export const TOTAL_LAPS = 3;

// Control points in driving order, starting on the harbour straight where
// the chequered finish line sits. Travel is clockwise seen from above the
// lagoon: east along the bottom, north up the east shore, west across the
// top, then south down the west beach back to the line.
const CONTROL = [
  [620, 594], [860, 594], [1010, 566], [1108, 474],
  [1096, 368], [982, 322], [902, 214], [768, 152],
  [606, 196], [472, 142], [332, 150], [222, 232],
  [262, 342], [172, 442], [214, 552], [396, 594],
];

const PER_SEGMENT = 28;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

function buildSamples() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let j = 0; j < PER_SEGMENT; j++) {
      const [x, y] = catmullRom(p0, p1, p2, p3, j / PER_SEGMENT);
      pts.push({ x, y });
    }
  }
  // Tangents, headings and a smoothed curvature estimate per sample.
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const a = pts[(i - 1 + m) % m];
    const b = pts[(i + 1) % m];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    pts[i].tx = dx / len;
    pts[i].ty = dy / len;
    pts[i].heading = Math.atan2(dy, dx);
  }
  for (let i = 0; i < m; i++) {
    let turn = 0;
    for (let k = 0; k < 30; k++) {
      const a = pts[(i + k) % m].heading;
      const b = pts[(i + k + 1) % m].heading;
      turn += Math.abs(angleDelta(a, b));
    }
    pts[i].bendAhead = turn; // total heading change over the next stretch
  }
  let length = 0;
  for (let i = 0; i < m; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % m];
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return { pts, length };
}

export function angleDelta(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const built = buildSamples();
export const SAMPLES = built.pts;
export const SAMPLE_COUNT = SAMPLES.length;
export const TRACK_LENGTH = built.length;
export const FINISH_INDEX = 0; // sample 0 is the start/finish line

export function wrapIndex(i) {
  return ((Math.round(i) % SAMPLE_COUNT) + SAMPLE_COUNT) % SAMPLE_COUNT;
}

// Position on the centre line at a fractional sample index, shifted
// sideways by `lateral` pixels (positive = left of travel direction).
export function pointAt(progress, lateral = 0) {
  const base = Math.floor(progress);
  const frac = progress - base;
  const a = SAMPLES[wrapIndex(base)];
  const b = SAMPLES[wrapIndex(base + 1)];
  const x = a.x + (b.x - a.x) * frac;
  const y = a.y + (b.y - a.y) * frac;
  const tx = a.tx + (b.tx - a.tx) * frac;
  const ty = a.ty + (b.ty - a.ty) * frac;
  const len = Math.hypot(tx, ty) || 1;
  const nx = -ty / len;
  const ny = tx / len;
  return {
    x: x + nx * lateral,
    y: y + ny * lateral,
    heading: Math.atan2(ty, tx),
    tx: tx / len,
    ty: ty / len,
    nx,
    ny,
  };
}

// Nearest centre-line sample to a point, searching a window around a hint
// so a car can never teleport its progress across the island.
export function nearestIndex(x, y, hint) {
  let best = wrapIndex(hint);
  let bestDist = Infinity;
  for (let k = -70; k <= 70; k++) {
    const i = wrapIndex(hint + k);
    const dx = SAMPLES[i].x - x;
    const dy = SAMPLES[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return { index: best, distance: Math.sqrt(bestDist) };
}

// Distance to the centre line with no hint; used once at start-up to keep
// scenery off the asphalt.
export function distanceToTrack(x, y) {
  let best = Infinity;
  for (const s of SAMPLES) {
    const dx = s.x - x;
    const dy = s.y - y;
    const d = dx * dx + dy * dy;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

export function bendAhead(index) {
  return SAMPLES[wrapIndex(index)].bendAhead;
}

// Grid slots behind the finish line: two columns, staggered, player third.
export const GRID_SLOTS = [
  { back: 9, lateral: -21 },
  { back: 16, lateral: 21 },
  { back: 23, lateral: -21 },
  { back: 30, lateral: 21 },
];

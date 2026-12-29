import { EYE, FOCAL, HORIZON, STILL_DEPTH, smooth } from './water.js';

// Five slabs of sea glass rest on the sand. Each is a worn shard: an irregular
// outline, a flat face and a rounded edge. Anchors place a piece in the frame
// for a wide and for a tall host; sizes are metres at a glass size of 100.
const PIECES = [
  {
    wide: [0.285, 0.8],
    tall: [0.5, 0.7],
    half: [0.8, 0.59],
    crown: 0.21,
    turn: -0.1,
    label: 0,
    outline: [
      [-0.95, -0.35],
      [-0.6, -0.9],
      [0.1, -1],
      [0.8, -0.75],
      [1, -0.1],
      [0.75, 0.7],
      [0.05, 1],
      [-0.7, 0.8],
    ],
  },
  {
    wide: [0.505, 0.755],
    tall: [0.57, 0.765],
    half: [0.88, 0.65],
    crown: 0.25,
    turn: 0.06,
    label: 1,
    outline: [
      [-1, -0.1],
      [-0.7, -0.8],
      [-0.05, -1],
      [0.65, -0.85],
      [1, -0.25],
      [0.9, 0.55],
      [0.3, 1],
      [-0.5, 0.95],
      [-0.95, 0.5],
    ],
  },
  {
    wide: [0.738, 0.79],
    tall: [0.44, 0.845],
    half: [0.82, 0.59],
    crown: 0.22,
    turn: 0.12,
    label: 2,
    outline: [
      [-0.9, -0.6],
      [-0.2, -1],
      [0.6, -0.9],
      [1, -0.3],
      [0.85, 0.5],
      [0.3, 1],
      [-0.5, 0.9],
      [-1, 0.2],
    ],
  },
  {
    wide: [0.1, 0.965],
    tall: [0.04, 0.955],
    half: [1, 0.55],
    crown: 0.3,
    turn: 0.2,
    label: -1,
    outline: [
      [-1, -0.3],
      [-0.5, -0.95],
      [0.3, -1],
      [0.95, -0.5],
      [1, 0.3],
      [0.4, 1],
      [-0.4, 0.9],
      [-0.95, 0.4],
    ],
  },
  {
    wide: [0.915, 0.935],
    tall: [0.97, 0.93],
    half: [0.9, 0.5],
    crown: 0.28,
    turn: -0.25,
    label: -1,
    outline: [
      [-0.85, -0.7],
      [0, -1],
      [0.8, -0.8],
      [1, 0],
      [0.7, 0.8],
      [-0.1, 1],
      [-0.8, 0.7],
      [-1, -0.05],
    ],
  },
];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Corner cutting: each pass replaces every corner with two points a quarter of
// the way along its edges. Repeated passes approach a smooth, tumbled outline.
function cornerCut(vertices, passes) {
  let current = vertices;
  for (let pass = 0; pass < passes; pass++) {
    const next = [];
    for (let i = 0; i < current.length; i++) {
      const [ax, ay] = current[i],
        [bx, by] = current[(i + 1) % current.length];
      next.push([0.75 * ax + 0.25 * bx, 0.75 * ay + 0.25 * by], [0.25 * ax + 0.75 * bx, 0.25 * ay + 0.75 * by]);
    }
    current = next;
  }
  return current;
}

// Signed distance to each outline, sampled once on a grid in the piece's own
// coordinates. Negative inside.
const STAMP = 128,
  STAMP_SPAN = 2.4;
function makeStamp(piece) {
  const outline = cornerCut(piece.outline, 3);
  const edges = outline.map(([x, y], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    return { x, y, dx: bx - x, dy: by - y, length2: (bx - x) ** 2 + (by - y) ** 2 };
  });
  const samples = new Float32Array(STAMP * STAMP);
  for (let row = 0; row < STAMP; row++) {
    const y = (row / (STAMP - 1) - 0.5) * STAMP_SPAN;
    for (let col = 0; col < STAMP; col++) {
      const x = (col / (STAMP - 1) - 0.5) * STAMP_SPAN;
      let closest = Infinity,
        inside = false;
      for (const edge of edges) {
        const u = x - edge.x,
          v = y - edge.y;
        const t = clamp01((u * edge.dx + v * edge.dy) / edge.length2);
        closest = Math.min(closest, (u - t * edge.dx) ** 2 + (v - t * edge.dy) ** 2);
        if (edge.y > y !== edge.y + edge.dy > y && u < (v * edge.dx) / edge.dy) inside = !inside;
      }
      samples[row * STAMP + col] = Math.sqrt(closest) * (inside ? -1 : 1);
    }
  }
  return samples;
}
let stamps;
function stampDistance(stamp, x, y) {
  const u = clamp01(x / STAMP_SPAN + 0.5) * (STAMP - 1),
    v = clamp01(y / STAMP_SPAN + 0.5) * (STAMP - 1);
  const ix = Math.min(STAMP - 2, Math.floor(u)),
    iy = Math.min(STAMP - 2, Math.floor(v));
  const i = iy * STAMP + ix;
  return lerp(lerp(stamp[i], stamp[i + 1], u - ix), lerp(stamp[i + STAMP], stamp[i + STAMP + 1], u - ix), v - iy);
}

// The rounded edge takes this share of a piece's half-extent; the rest is its face.
const EDGE = 0.3;
function pieceHeight(stone, stamp, x, z) {
  const rx = x - stone.x,
    rz = z - stone.z;
  const px = (rx * stone.cos + rz * stone.sin) / stone.a,
    py = (rz * stone.cos - rx * stone.sin) / stone.b;
  if (Math.abs(px) > 1.15 || Math.abs(py) > 1.15) return 0;
  const inward = clamp01(-stampDistance(stamp, px, py) / EDGE);
  if (inward <= 0) return 0;
  // A quarter-round edge rises to a face that undulates by a few millimetres.
  const round = Math.sqrt(1 - (1 - inward) ** 2);
  const face = 1 + 0.035 * Math.sin(2.7 * px + 1.9 * stone.turn) * Math.cos(2.1 * py - 0.6) * inward;
  return stone.crown * round * face;
}

function layout(aspect, glassSize) {
  const wide = smooth(0.68, 1.48, aspect);
  const scale = lerp(0.5, 1, wide) * (glassSize / 100);
  return PIECES.map((piece) => {
    const u = lerp(piece.tall[0], piece.wide[0], wide),
      v = lerp(piece.tall[1], piece.wide[1], wide);
    const crown = piece.crown * Math.sqrt(glassSize / 100) * lerp(0.8, 1, wide);
    const z = (FOCAL * (EYE + STILL_DEPTH - 0.5 * crown)) / (v - HORIZON);
    return {
      x: ((u - 0.5) * aspect * z) / FOCAL,
      z,
      a: piece.half[0] * scale,
      b: piece.half[1] * scale,
      cos: Math.cos(piece.turn),
      sin: Math.sin(piece.turn),
      turn: piece.turn,
      crown,
      label: piece.label,
    };
  });
}

// Height of the glass above flat sand, for the water solver and the renderer.
export function stoneRelief(aspect, glassSize) {
  stamps ||= PIECES.map(makeStamp);
  const stones = layout(aspect, glassSize);
  return (x, z) => {
    let height = 0;
    for (let i = 0; i < stones.length; i++) height = Math.max(height, pieceHeight(stones[i], stamps[i], x, z));
    return height;
  };
}

// The label of each menu piece is laid out for the oblique view: the atlas cell
// is four times as wide as it is tall and maps onto most of the flat face.
export const LABEL = Object.freeze({ width: 512, height: 128, across: 0.84, along: 0.7 });

// One centered text inscription per labeled sea-glass piece.
function drawLabels(canvas, labels) {
  canvas.width = LABEL.width;
  canvas.height = 3 * LABEL.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let index = 0; index < 3; index++) {
    const text = String(labels[index] ?? '')
      .trim()
      .slice(0, 14);
    let size = 70;
    ctx.font = `600 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
    let metrics = text ? ctx.measureText(text) : null;
    let width = metrics?.width ?? 0;
    const room = LABEL.width - 36;
    if (width > room) {
      size *= room / width;
      ctx.font = `600 ${size}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
      metrics = ctx.measureText(text);
    }
    const middle = (index + 0.5) * LABEL.height;
    if (metrics) {
      const left = metrics.actualBoundingBoxLeft ?? width / 2;
      const right = metrics.actualBoundingBoxRight ?? width / 2;
      const ascent = metrics.actualBoundingBoxAscent ?? size * 0.7;
      const descent = metrics.actualBoundingBoxDescent ?? size * 0.2;
      const x = LABEL.width / 2 + (left - right) / 2;
      const y = middle + (ascent - descent) / 2;
      ctx.fillText(text, x, y, room);
    }
  }
  return ctx;
}

const BED_WIDTH = 1024,
  BED_HEIGHT = 512;

// The seabed depends on the frame's proportions, the glass size and the captions.
// Colours and light are applied when a frame is drawn.
export function makeScene(aspect, options, labels = [], canvas = null) {
  stamps ||= PIECES.map(makeStamp);
  const stones = layout(aspect, options.glassSize);
  let x1 = 1,
    z0 = Infinity,
    z1 = 0;
  for (const stone of stones) {
    const reach = 1.2 * Math.hypot(stone.a, stone.b);
    x1 = Math.max(x1, Math.abs(stone.x) + reach);
    z0 = Math.min(z0, stone.z - reach);
    z1 = Math.max(z1, stone.z + reach);
  }
  z0 = Math.max(0.3, z0);
  const data = new Float32Array(BED_WIDTH * BED_HEIGHT);
  const stepX = (2 * x1) / BED_WIDTH,
    stepZ = (z1 - z0) / BED_HEIGHT;
  for (let i = 0; i < stones.length; i++) {
    const stone = stones[i],
      reach = 1.2 * Math.hypot(stone.a, stone.b);
    const left = Math.max(1, Math.floor((stone.x - reach + x1) / stepX)),
      right = Math.min(BED_WIDTH - 1, Math.ceil((stone.x + reach + x1) / stepX));
    const near = Math.max(1, Math.floor((stone.z - reach - z0) / stepZ)),
      far = Math.min(BED_HEIGHT - 1, Math.ceil((stone.z + reach - z0) / stepZ));
    for (let row = near; row < far; row++) {
      const z = z0 + (row + 0.5) * stepZ;
      for (let col = left; col < right; col++) {
        const height = pieceHeight(stone, stamps[i], -x1 + (col + 0.5) * stepX, z);
        if (height > data[row * BED_WIDTH + col]) data[row * BED_WIDTH + col] = height;
      }
    }
  }
  const context = canvas ? drawLabels(canvas, labels) : null;
  return {
    aspect,
    stones,
    bed: { data, width: BED_WIDTH, height: BED_HEIGHT, x0: -x1, z0, x1, z1 },
    labels: context ? canvas : null,
    labelPixels: null,
    relief(x, z) {
      let height = 0;
      for (let i = 0; i < stones.length; i++) height = Math.max(height, pieceHeight(stones[i], stamps[i], x, z));
      return height;
    },
  };
}

export function rgb(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
}

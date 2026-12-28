// One repeating texture holds the fine structure the shading needs:
//   red, green  slope of a wind-ruffled surface, for ripples and glitter
//   blue        membranes between the bubbles of a foam raft
//   alpha       soft blotches, for patchy foam, sand and frost
const SIDE = 256;
const TAU = Math.PI * 2;
let tile;

export function noiseTile() {
  if (tile) return tile;
  let seed = 90217;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Whole-number wave vectors make every layer repeat across the tile.
  const ripples = [];
  for (let i = 0; i < 26; i++) {
    const kx = Math.round((random() - 0.5) * 22),
      ky = Math.round(3 + random() * 17) * (random() < 0.5 ? -1 : 1);
    const k = Math.hypot(kx, ky);
    ripples.push({ kx, ky, amount: 1 / k ** 1.15, shift: TAU * random() });
  }
  const blotches = [];
  for (let i = 0; i < 10; i++) {
    const kx = Math.round((random() - 0.5) * 8),
      ky = Math.round((random() - 0.5) * 8);
    blotches.push({ kx, ky, amount: 1 / (1 + Math.hypot(kx, ky)), shift: TAU * random() });
  }
  const GRID = 11;
  const bubbles = Array.from({ length: GRID * GRID }, () => [random(), random()]);
  const slopeX = new Float32Array(SIDE * SIDE),
    slopeY = new Float32Array(SIDE * SIDE);
  const data = new Uint8Array(SIDE * SIDE * 4);
  let steepest = 0,
    blotchRange = 0;
  for (const blotch of blotches) blotchRange += blotch.amount;
  for (let y = 0; y < SIDE; y++) {
    for (let x = 0; x < SIDE; x++) {
      const i = y * SIDE + x,
        u = (x + 0.5) / SIDE,
        v = (y + 0.5) / SIDE;
      let sx = 0,
        sy = 0;
      for (const ripple of ripples) {
        const c = ripple.amount * Math.cos(TAU * (ripple.kx * u + ripple.ky * v) + ripple.shift);
        sx += ripple.kx * c;
        sy += ripple.ky * c;
      }
      slopeX[i] = sx;
      slopeY[i] = sy;
      steepest = Math.max(steepest, Math.abs(sx), Math.abs(sy));
      // Distance to the nearest and second nearest bubble centre, wrapping at the edges.
      const cx = Math.floor(u * GRID),
        cy = Math.floor(v * GRID);
      let first = 9,
        second = 9;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const gx = (cx + ox + GRID) % GRID,
            gy = (cy + oy + GRID) % GRID;
          const [jx, jy] = bubbles[gy * GRID + gx];
          const d = Math.hypot((cx + ox + jx) / GRID - u, (cy + oy + jy) / GRID - v) * GRID;
          if (d < first) {
            second = first;
            first = d;
          } else if (d < second) second = d;
        }
      }
      const membrane = 1 - Math.min(1, (second - first) / 0.22);
      data[4 * i + 2] = Math.round(255 * membrane * membrane);
      let blotch = 0;
      for (const b of blotches) blotch += b.amount * Math.sin(TAU * (b.kx * u + b.ky * v) + b.shift);
      data[4 * i + 3] = Math.round(255 * Math.max(0, Math.min(1, 0.5 + (0.85 * blotch) / blotchRange)));
    }
  }
  for (let i = 0; i < SIDE * SIDE; i++) {
    data[4 * i] = Math.round(127.5 + (127.5 * slopeX[i]) / steepest);
    data[4 * i + 1] = Math.round(127.5 + (127.5 * slopeY[i]) / steepest);
  }
  tile = { width: SIDE, height: SIDE, data };
  return tile;
}

// Bilinear lookup with wrapping, for the still renderer. Values are 0 to 1.
export function sampleNoise(u, v, result) {
  const { data } = noiseTile(),
    mask = SIDE - 1;
  const px = u * SIDE - 0.5,
    py = v * SIDE - 0.5;
  const ix = Math.floor(px),
    iy = Math.floor(py),
    fx = px - ix,
    fy = py - iy;
  const a = 4 * ((iy & mask) * SIDE + (ix & mask)),
    b = 4 * ((iy & mask) * SIDE + ((ix + 1) & mask));
  const c = 4 * (((iy + 1) & mask) * SIDE + (ix & mask)),
    d = 4 * (((iy + 1) & mask) * SIDE + ((ix + 1) & mask));
  for (let k = 0; k < 4; k++) {
    const top = data[a + k] + (data[b + k] - data[a + k]) * fx,
      bottom = data[c + k] + (data[d + k] - data[c + k]) * fx;
    result[k] = (top + (bottom - top) * fy) / 255;
  }
  return result;
}

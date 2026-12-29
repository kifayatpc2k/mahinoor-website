export const FORMATION_PHRASE = "9 12 25 SARHA";
export const FORMATION_DEPTH_LAYER_COUNT = 4;
export const FORMATION_MASK_SPACING_PX = 13;
export const FORMATION_VERTICAL_OFFSET_RATIO = 0.12;

export type FilledMaskSample = { x: number; y: number };

type FilledMaskOptions = {
  spacing?: number;
  phaseX?: number;
  phaseY?: number;
  seed?: number;
  threshold?: number;
};

function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Samples the full opaque glyph fill on a jittered, evenly spaced hexagonal lattice. */
export function sampleFilledGlyphMask(
  rgba: ArrayLike<number>,
  width: number,
  height: number,
  options: FilledMaskOptions = {},
): FilledMaskSample[] {
  const spacing = Math.max(2, options.spacing ?? FORMATION_MASK_SPACING_PX);
  const rowSpacing = spacing * Math.sqrt(3) / 2;
  const phaseX = ((options.phaseX ?? 0) % 1 + 1) % 1;
  const phaseY = ((options.phaseY ?? 0) % 1 + 1) % 1;
  const threshold = options.threshold ?? 80;
  const random = makeRandom(options.seed ?? 1);
  const samples: FilledMaskSample[] = [];

  const containsInk = (x: number, y: number) => {
    const pixelX = Math.max(0, Math.min(width - 1, Math.round(x)));
    const pixelY = Math.max(0, Math.min(height - 1, Math.round(y)));
    const alpha = rgba[(pixelY * width + pixelX) * 4 + 3] ?? 0;
    return alpha >= threshold;
  };

  for (let row = 0, y = phaseY * rowSpacing; y < height; row += 1, y += rowSpacing) {
    const stagger = row % 2 === 0 ? 0 : spacing / 2;
    for (let x = phaseX * spacing + stagger; x < width; x += spacing) {
      const nominalX = x;
      const nominalY = y;
      const candidateX = nominalX + (random() - 0.5) * spacing * 0.16;
      const candidateY = nominalY + (random() - 0.5) * rowSpacing * 0.16;

      if (containsInk(candidateX, candidateY)) {
        samples.push({ x: candidateX, y: candidateY });
      } else if (containsInk(nominalX, nominalY)) {
        samples.push({ x: nominalX, y: nominalY });
      }
    }
  }

  return samples;
}
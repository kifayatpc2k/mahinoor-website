import { describe, expect, it } from "vitest";

import {
  FORMATION_DEPTH_LAYER_COUNT,
  FORMATION_PHRASE,
  FORMATION_VERTICAL_OFFSET_RATIO,
  sampleFilledGlyphMask,
} from "@/config/butterflyTypography";

function opaqueMask(width: number, height: number, isFilled: (x: number, y: number) => boolean) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (isFilled(x, y)) rgba[(y * width + x) * 4 + 3] = 255;
    }
  }
  return rgba;
}

describe("filled butterfly typography sampling", () => {
  it("keeps the exact requested phrase and builds multiple depth layers", () => {
    expect(FORMATION_PHRASE).toBe("9 12 25 SARHA");
    expect(FORMATION_DEPTH_LAYER_COUNT).toBeGreaterThanOrEqual(3);
    expect(FORMATION_DEPTH_LAYER_COUNT).toBeLessThanOrEqual(5);
  });

  it("moves the complete formation upward without changing its scale", () => {
    expect(FORMATION_VERTICAL_OFFSET_RATIO).toBe(0.12);
    expect(FORMATION_VERTICAL_OFFSET_RATIO).toBeGreaterThanOrEqual(0.1);
    expect(FORMATION_VERTICAL_OFFSET_RATIO).toBeLessThanOrEqual(0.15);
  });

  it("samples across the interior of a thick glyph stroke, not just its outline", () => {
    const width = 64;
    const height = 72;
    const mask = opaqueMask(width, height, (x, y) =>
      x >= 18 && x <= 45 && y >= 8 && y <= 63,
    );

    const samples = sampleFilledGlyphMask(mask, width, height, {
      spacing: 12,
      phaseX: 0.13,
      phaseY: 0.21,
      seed: 91,
    });

    expect(samples.length).toBeGreaterThan(12);
    expect(samples.some(({ x }) => x >= 27 && x <= 36)).toBe(true);
    expect(samples.every(({ x, y }) => {
      const alpha = mask[(Math.round(y) * width + Math.round(x)) * 4 + 3] ?? 0;
      return alpha >= 80;
    })).toBe(true);
  });

  it("changes the sampling phase deterministically to fill the glyph across layers", () => {
    const width = 60;
    const height = 60;
    const mask = opaqueMask(width, height, (x, y) =>
      x >= 10 && x <= 49 && y >= 10 && y <= 49,
    );
    const layers = Array.from({ length: FORMATION_DEPTH_LAYER_COUNT }, (_, layer) =>
      sampleFilledGlyphMask(mask, width, height, {
        spacing: 13,
        phaseX: layer / FORMATION_DEPTH_LAYER_COUNT,
        phaseY: (layer * 0.37) % 1,
        seed: 100 + layer,
      }),
    );
    const combined = layers.flat();
    const signatures = new Set(layers.map((layer) =>
      layer.map(({ x, y }) => `${Math.round(x)}:${Math.round(y)}`).join("|"),
    ));

    expect(layers.every((layer) => layer.length > 4)).toBe(true);
    expect(signatures.size).toBe(FORMATION_DEPTH_LAYER_COUNT);
    expect(combined.some(({ x, y }) => x >= 24 && x <= 36 && y >= 24 && y <= 36)).toBe(true);
  });
});
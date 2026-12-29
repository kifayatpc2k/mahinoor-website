import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { GARDEN_RENDER_CONFIG } from "@/config/gardenRenderConfig";

const gardenShaderFiles = [
  "scene-source/her-garden/src/flowers/Flowers.jsx",
  "scene-source/her-garden/src/night/Fireflies.jsx",
  "scene-source/her-garden/src/night/FireflyHearts.jsx",
  "scene-source/her-garden/src/shaders/wind.js",
  "scene-source/her-garden/src/world/Atmosphere.jsx",
  "scene-source/her-garden/src/world/Landscape.jsx",
] as const;

describe("Garden rendering stability", () => {
  it("clips nearby flakes as whole particles without stretching their vertices", async () => {
    const source = await readFile(resolve(process.cwd(), "scene-source/her-garden/src/world/Atmosphere.jsx"), "utf8");
    const petals = source.split("export function DriftingPetals")[1]?.split("export function LightRays")[0];
    expect(petals).toBeDefined();
    expect(petals).toContain("vCenterDepth = -(viewMatrix * vec4(c, 1.0)).z");
    expect(petals).toContain("vCenterDepth < uStorySafeDepth) discard");
    expect(petals).not.toMatch(/mvPosition\.[xyz]\s*=/);
    expect(petals).toContain("gl_Position = projectionMatrix * mvPosition");
  });

  it("keeps the depth range inside the precision-safe ratio and fog distance", () => {
    expect(GARDEN_RENDER_CONFIG.camera.far / GARDEN_RENDER_CONFIG.camera.near).toBeLessThan(10_000);
    expect(GARDEN_RENDER_CONFIG.camera.far).toBeGreaterThan(230);
    expect(GARDEN_RENDER_CONFIG.pixelRatio.max).toBeLessThanOrEqual(1.5);
    expect(GARDEN_RENDER_CONFIG.flowerLod.nearDistance).toBeGreaterThan(0);
    expect(GARDEN_RENDER_CONFIG.flowerLod.farGeometryScale).toBeLessThan(1);
    expect(GARDEN_RENDER_CONFIG.flowerLod.updateDistance).toBeGreaterThan(0);
    expect(GARDEN_RENDER_CONFIG.flowerLod.chunkCount).toBeGreaterThan(1);

    const low = GARDEN_RENDER_CONFIG.quality.low;
    const high = GARDEN_RENDER_CONFIG.quality.high;
    expect(low.terrainSegments).toBeLessThan(high.terrainSegments);
    expect(low.grassCount).toBeLessThan(high.grassCount);
    expect(low.grassSegments).toBeLessThan(high.grassSegments);
    expect(low.photoCardSegments.x * low.photoCardSegments.y).toBeLessThan(
      high.photoCardSegments.x * high.photoCardSegments.y,
    );
    expect(low.photoStemSegments).toBeLessThan(high.photoStemSegments);
    expect(low.farFlowerScale).toBeLessThan(high.farFlowerScale);
  });

  it("uses defined ascending GLSL smoothstep edges in every Garden shader", async () => {
    const reversedEdges: string[] = [];
    const expression = /smoothstep\s*\(\s*(-?(?:\d+(?:\.\d*)?|\.\d+))\s*,\s*(-?(?:\d+(?:\.\d*)?|\.\d+))/g;

    for (const file of gardenShaderFiles) {
      const source = await readFile(resolve(process.cwd(), file), "utf8");
      for (const call of source.matchAll(expression)) {
        const edge0 = Number(call[1] ?? Number.NaN);
        const edge1 = Number(call[2] ?? Number.NaN);
        if (Number.isFinite(edge0) && Number.isFinite(edge1) && edge0 >= edge1) {
          reversedEdges.push(`${file}: ${edge0} -> ${edge1}`);
        }
      }
    }

    expect(reversedEdges).toEqual([]);
  });
});
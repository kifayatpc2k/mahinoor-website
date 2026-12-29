import { describe, expect, it } from "vitest";

import {
  chooseMomentStyle,
  createShuffledMomentCycle,
  findSafeMomentPlacement,
  getMomentSize,
  MAHINOOR_MOMENTS,
} from "../lib/mahinoor-moments";

describe("Little Mahinoor Moments", () => {
  it("keeps all sixteen supplied phrases exactly and in the canonical list", () => {
    expect(MAHINOOR_MOMENTS).toEqual([
      "maar khanare tumi",
      "zabaan zyaada chalni lage",
      "ninni aani lage",
      "gussa dilau nako majhe",
      "bakar bakar",
      "hua chalu wapas cassette",
      "kya yo bezaaar!!",
      "diwana baigan",
      "kaisa bolte ji tumi",
      "mast sonariv mai ita",
      "majhe chidh huni lage",
      "shih gandhhh",
      "ha nakhre bas",
      "chapedh padhegi",
      "ji kahein nh",
      "tumna badmi theek kartiv mai",
    ]);
  });

  it("shuffles every phrase once and avoids repeating the previous cycle's last phrase", () => {
    const previous = MAHINOOR_MOMENTS[0];
    const cycle = createShuffledMomentCycle(previous, () => 0);

    expect(cycle).toHaveLength(16);
    expect([...cycle].sort()).toEqual([...MAHINOOR_MOMENTS].sort());
    expect(cycle[0]).not.toBe(previous);
  });

  it("uses the requested special treatments for sleepy, playful, retro and long phrases", () => {
    expect(chooseMomentStyle("ninni aani lage")).toBe("bubble");
    expect(chooseMomentStyle("bakar bakar")).toBe("bubble");
    expect(chooseMomentStyle("kya yo bezaaar!!")).toBe("paper");
    expect(chooseMomentStyle("hua chalu wapas cassette")).toBe("paper");
    expect(chooseMomentStyle("tumna badmi theek kartiv mai")).toBe("paper");
    expect(getMomentSize("paper", "tumna badmi theek kartiv mai", 375).width).toBeLessThanOrEqual(343);
  });

  it("places notes inside the viewport without overlapping the player, control or each other", () => {
    const viewport = { width: 1280, height: 1800 };
    const player = { x: 349, y: 658, width: 581, height: 512 };
    const control = { x: 1126, y: 14, width: 140, height: 36 };
    const size = { width: 250, height: 86 };
    const placement = findSafeMomentPlacement(viewport, player, size, [control], () => 0.6);

    expect(placement).not.toBeNull();
    if (!placement) return;
    expect(placement.left).toBeGreaterThanOrEqual(14);
    expect(placement.top).toBeGreaterThanOrEqual(14);
    expect(placement.left + placement.width).toBeLessThanOrEqual(viewport.width - 14);
    expect(placement.top + placement.height).toBeLessThanOrEqual(viewport.height - 14);
    const placed = { x: placement.left, y: placement.top, width: placement.width, height: placement.height };
    const intersects = (rect: typeof player) =>
      placed.x < rect.x + rect.width + 12 &&
      placed.x + placed.width + 12 > rect.x &&
      placed.y < rect.y + rect.height + 12 &&
      placed.y + placed.height + 12 > rect.y;
    expect(intersects(player)).toBe(false);
    expect(intersects(control)).toBe(false);

    const secondPlacement = findSafeMomentPlacement(
      viewport,
      player,
      size,
      [control, placed],
      () => 0.4,
      placement.zone,
    );
    expect(secondPlacement).not.toBeNull();
    if (!secondPlacement) return;
    const second = {
      x: secondPlacement.left,
      y: secondPlacement.top,
      width: secondPlacement.width,
      height: secondPlacement.height,
    };
    expect(intersects(second)).toBe(false);
  });

  it("finds a single safe mobile placement without horizontal overflow", () => {
    const viewport = { width: 375, height: 812 };
    const player = { x: 14, y: 166, width: 347, height: 480 };
    const control = { x: 221, y: 14, width: 140, height: 36 };
    const size = { width: 270, height: 86 };
    const placement = findSafeMomentPlacement(viewport, player, size, [control], () => 0.5);

    expect(placement).not.toBeNull();
    expect(placement?.left).toBeGreaterThanOrEqual(14);
    expect((placement?.left ?? 0) + size.width).toBeLessThanOrEqual(viewport.width - 14);
  });
});
import { describe, expect, it } from "vitest";

import {
  getRabbitEdgeArrowPosition,
  getRabbitProximityMessage,
  isStoryRabbitAware,
  stepStoryRabbitInteraction,
  STORY_RABBIT_APPROACH_RADIUS,
  STORY_RABBIT_T0,
  storyRabbitSideOffset,
} from "../../scene-source/her-garden/src/creatures/storyRabbit";

describe("story rabbit discovery", () => {
  it("changes proximity guidance only at the distance and facing cues it describes", () => {
    expect(getRabbitProximityMessage(12, 1)).toBe('Follow the little light…')
    expect(getRabbitProximityMessage(6, 1)).toBe('A little further…')
    expect(getRabbitProximityMessage(3, 1)).toBe("You're getting closer…")
    expect(getRabbitProximityMessage(2, 1)).toBe('Right ahead…')
    expect(getRabbitProximityMessage(2, -1)).toBe('Almost there…')
    expect(getRabbitProximityMessage(-1, 1)).toBe('')
  })

  it("keeps the rabbit on the garden path and discoverable only when visitors approach", () => {
    expect(STORY_RABBIT_T0).toBeGreaterThan(0);
    expect(STORY_RABBIT_T0).toBeLessThan(0.1);
    expect(storyRabbitSideOffset(0)).toBeCloseTo(1.1);
    expect(storyRabbitSideOffset(1)).toBeCloseTo(1.8);
    expect(isStoryRabbitAware(STORY_RABBIT_APPROACH_RADIUS - 0.01)).toBe(true);
    expect(isStoryRabbitAware(STORY_RABBIT_APPROACH_RADIUS)).toBe(false);
  });

  it("requires close distance, a steady forward look, and a visible rabbit before inviting interaction", () => {
    const initial = { available: false, candidateSeconds: 0, lossSeconds: 0 };
    const valid = { distance: 2, visitorFacingDot: 1, rabbitFacingDot: 1, visible: true };

    expect(stepStoryRabbitInteraction(initial, { ...valid, visitorFacingDot: -1 }, 0.05).available).toBe(false);
    expect(stepStoryRabbitInteraction(initial, { ...valid, distance: 3 }, 0.05).available).toBe(false);
    expect(stepStoryRabbitInteraction(initial, { ...valid, visible: false }, 0.05).available).toBe(false);
    expect(stepStoryRabbitInteraction(initial, { ...valid, rabbitFacingDot: -1 }, 0.05).available).toBe(false);

    let state = initial;
    for (let frame = 0; frame < 10; frame += 1) {
      state = stepStoryRabbitInteraction(state, valid, 0.05);
    }
    expect(state.available).toBe(false);
    state = stepStoryRabbitInteraction(state, valid, 0.05);
    expect(state.available).toBe(true);
  });

  it("keeps the interaction through a small threshold wobble, then releases it after leaving", () => {
    const active = { available: true, candidateSeconds: 0, lossSeconds: 0 };
    expect(
      stepStoryRabbitInteraction(active, {
        distance: 2.9,
        visitorFacingDot: Math.cos((38 * Math.PI) / 180),
        rabbitFacingDot: 1,
        visible: true,
      }, 0.05).available,
    ).toBe(true);

    let state = active;
    for (let frame = 0; frame < 7; frame += 1) {
      state = stepStoryRabbitInteraction(state, {
        distance: 3.5,
        visitorFacingDot: -1,
        rabbitFacingDot: -1,
        visible: false,
      }, 0.05);
    }
    expect(state.available).toBe(false);
  });

  it("places a projected directional arrow at the correct safe edge", () => {
    const right = getRabbitEdgeArrowPosition({
      ndcX: 0.8,
      ndcY: 0.1,
      behindCamera: false,
      viewportWidth: 400,
      viewportHeight: 800,
      horizontalMargin: 30,
      topMargin: 120,
      bottomMargin: 100,
    });
    expect(right.x).toBeCloseTo(370);
    expect(right.angleDegrees).toBeGreaterThan(45);
    expect(right.angleDegrees).toBeLessThan(135);

    const behind = getRabbitEdgeArrowPosition({
      ndcX: 0.8,
      ndcY: 0.1,
      behindCamera: true,
      viewportWidth: 400,
      viewportHeight: 800,
      horizontalMargin: 30,
      topMargin: 120,
      bottomMargin: 100,
    });
    expect(behind.x).toBeCloseTo(30);

    const projectedDirections = [
      { ndcX: -0.8, ndcY: 0, behindCamera: false, edge: 'left' },
      { ndcX: 0.8, ndcY: 0, behindCamera: false, edge: 'right' },
      { ndcX: 0, ndcY: 0.8, behindCamera: false, edge: 'top' },
      { ndcX: 0, ndcY: -0.8, behindCamera: false, edge: 'bottom' },
      { ndcX: 0.8, ndcY: 0, behindCamera: true, edge: 'left' },
      { ndcX: -0.8, ndcY: 0, behindCamera: true, edge: 'right' },
    ] as const;

    for (const direction of projectedDirections) {
      const position = getRabbitEdgeArrowPosition({
        ...direction,
        viewportWidth: 400,
        viewportHeight: 800,
        horizontalMargin: 30,
        topMargin: 120,
        bottomMargin: 100,
      });
      expect(position.x).toBeGreaterThanOrEqual(30);
      expect(position.x).toBeLessThanOrEqual(370);
      expect(position.y).toBeGreaterThanOrEqual(120);
      expect(position.y).toBeLessThanOrEqual(700);
      if (direction.edge === 'left') expect(position.x).toBeCloseTo(30);
      if (direction.edge === 'right') expect(position.x).toBeCloseTo(370);
      if (direction.edge === 'top') expect(position.y).toBeCloseTo(120);
      if (direction.edge === 'bottom') expect(position.y).toBeCloseTo(700);
    }
  });

  it("reuses the provided interaction-state buffer for frame updates", () => {
    const state = { available: false, candidateSeconds: 0, lossSeconds: 0 };
    const result = { available: false, candidateSeconds: 0, lossSeconds: 0 };
    const next = stepStoryRabbitInteraction(
      state,
      { distance: 2, visitorFacingDot: 1, rabbitFacingDot: 1, visible: true },
      0.05,
      result,
    );

    expect(next).toBe(result);
    expect(next.candidateSeconds).toBeCloseTo(0.05);
  });
});
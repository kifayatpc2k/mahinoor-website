import { describe, expect, it } from "vitest";

import {
  EXPERIENCE_STATES,
  STORY_SCENE_ORDER,
  transitionExperience,
} from "@/lib/story";

describe("the story state machine", () => {
  it("does not reveal the letter until the visitor intentionally interacts with the nearby rabbit", () => {
    const discovery = transitionExperience(EXPERIENCE_STATES.HER_GARDEN, {
      type: "RABBIT_NEAR",
    });

    expect(discovery).toBe(EXPERIENCE_STATES.RABBIT_DISCOVERY);
    expect(
      transitionExperience(EXPERIENCE_STATES.HER_GARDEN, {
        type: "RABBIT_INTERACT",
      }),
    ).toBe(EXPERIENCE_STATES.HER_GARDEN);
    expect(
      transitionExperience(discovery, { type: "RABBIT_INTERACT" }),
    ).toBe(EXPERIENCE_STATES.LETTER_OPENING);
  });

  it("keeps the fixed scene order and advances to the flower only after the letter and scene are ready", () => {
    expect(STORY_SCENE_ORDER).toEqual([
      "code-sakura",
      "her-garden",
      "love-words-flower",
    ]);

    let state = transitionExperience(EXPERIENCE_STATES.CODE_SAKURA, {
      type: "SAKURA_COMPLETE",
    });
    state = transitionExperience(state, { type: "RABBIT_NEAR" });
    state = transitionExperience(state, { type: "RABBIT_INTERACT" });
    state = transitionExperience(state, { type: "LETTER_OPENED" });
    state = transitionExperience(state, { type: "LETTER_CONTINUE" });
    expect(state).toBe(EXPERIENCE_STATES.LETTER_CLOSING);

    state = transitionExperience(state, { type: "FLOWER_TRANSITION_READY" });
    expect(state).toBe(EXPERIENCE_STATES.LOVE_WORDS_FLOWER);
    expect(
      transitionExperience(state, { type: "FLOWER_COMPLETE" }),
    ).toBe(EXPERIENCE_STATES.COMPLETED);
  });
});
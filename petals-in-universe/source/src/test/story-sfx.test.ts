import { describe, expect, it } from "vitest";

import {
  isStorySfxCue,
  setStorySfxMuted,
  STORY_SFX_CUES,
} from "@/lib/story-sfx";

describe("story sound-effect events", () => {
  it("accepts the known synchronized cues and rejects unknown message data", () => {
    for (const cue of STORY_SFX_CUES) expect(isStorySfxCue(cue)).toBe(true);
    expect(isStorySfxCue("play-every-frame")).toBe(false);
    expect(isStorySfxCue(null)).toBe(false);
  });

  it("ramps the effects bus fully off and back on without touching the music bus", () => {
    const targets: number[] = [];
    const bus = {
      gain: {
        value: 0.24,
        cancelScheduledValues: () => undefined,
        setValueAtTime: () => undefined,
        linearRampToValueAtTime: (target: number) => targets.push(target),
      },
    } as unknown as GainNode;
    const context = { currentTime: 2 } as AudioContext;

    setStorySfxMuted(context, bus, true);
    setStorySfxMuted(context, bus, false);

    expect(targets).toEqual([0, 0.24]);
  });
});
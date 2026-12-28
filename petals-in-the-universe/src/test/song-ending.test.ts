import { describe, expect, it, vi } from "vitest";

import { createAudioEndedHandler } from "../lib/song-ending";

describe("MAHINOOR song ending", () => {
  it("only starts the dedication once the audio has actually ended", () => {
    const onEnded = vi.fn();
    const handleEnded = createAudioEndedHandler(onEnded);

    handleEnded({ ended: false });
    expect(onEnded).not.toHaveBeenCalled();

    handleEnded({ ended: true });
    handleEnded({ ended: true });
    expect(onEnded).toHaveBeenCalledTimes(1);
  });
});
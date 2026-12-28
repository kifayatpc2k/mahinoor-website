import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";
import { EXPERIENCE_AUDIO } from "@/config/experienceAudio";
import { STORY_CHAPTERS } from "@/routes/index";

describe("supplied story soundtrack", () => {
  afterEach(() => vi.restoreAllMocks());

  it("starts only when the Garden is ready and does not restart during the letter", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const { container } = render(
      <ExperienceShell chapters={STORY_CHAPTERS} onEnterMahinoor={() => {}} />,
    );
    const audio = container.querySelector("audio");
    expect(audio).toHaveAttribute("src", EXPERIENCE_AUDIO.src);
    expect(EXPERIENCE_AUDIO.src).toContain("chalo-door-kahin-lyrics.mp3");
    expect(audio).toHaveAttribute("loop");
    fireEvent.click(screen.getByRole("button", { name: "Begin the story" }));
    expect(play).not.toHaveBeenCalled();

    const send = async (title: string, type: string) => {
      const frame = screen.getByTitle<HTMLIFrameElement>(title);
      await act(async () => {
        window.dispatchEvent(new MessageEvent("message", {
          origin: window.location.origin,
          source: frame.contentWindow,
          data: { type },
        }));
      });
    };
    await send("Code Sakura", "story:sakura-complete");
    expect(play).not.toHaveBeenCalled();
    await send("Her Garden", "story:garden-ready");
    expect(play).toHaveBeenCalledTimes(1);
    await send("Her Garden", "story:rabbit-near");
    expect(screen.queryByRole("button", { name: "OPEN THE LETTER" })).not.toBeInTheDocument();
    await send("Her Garden", "story:letter-prompt-ready");
    fireEvent.click(screen.getByRole("button", { name: "OPEN THE LETTER" }));
    expect(screen.getByTestId("experience-app")).toHaveAttribute("data-state", "letter-opening");
    expect(container.querySelector("audio")).toBe(audio);
    expect(play).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Mute story sound" }));
    expect(screen.getByRole("button", { name: "Unmute story sound" })).toHaveAttribute("aria-pressed", "true");
  });
});
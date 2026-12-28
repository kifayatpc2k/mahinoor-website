import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";
import { FINAL_MESSAGE_CONFIG } from "@/config/finalMessageConfig";
import { STORY_CHAPTERS } from "@/routes/index";

function sendSceneMessage(container: HTMLElement, title: string, type: string) {
  sendScenePayload(container, title, { type });
}

function sendScenePayload(container: HTMLElement, title: string, data: unknown) {
  const frame = container.querySelector<HTMLIFrameElement>(`iframe[title="${title}"]`);
  expect(frame).not.toBeNull();
  if (!frame) return;

  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
          data,
        origin: window.location.origin,
        source: frame.contentWindow,
      }),
    );
  });
}

function finishAnimation(element: Element, animationName: string) {
  const event = new Event("animationend", { bubbles: true });
  Object.defineProperty(event, "animationName", { value: animationName });
  fireEvent(element, event);
}

describe("the Sapovnela finale", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reveals the exact title and editable message only after the flower completes", () => {
    vi.useFakeTimers();
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    const onEnterMahinoor = vi.fn();

    const { container } = render(
      <ExperienceShell chapters={STORY_CHAPTERS} onEnterMahinoor={onEnterMahinoor} />,
    );
    const soundtrack = container.querySelector("audio");
    expect(soundtrack).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Begin the story" }));
    sendSceneMessage(container, "Code Sakura", "story:sakura-complete");
    sendSceneMessage(container, "Her Garden", "story:garden-ready");
    expect(play).toHaveBeenCalledTimes(1);
    sendSceneMessage(container, "Her Garden", "story:rabbit-near");
    expect(screen.queryByRole("button", { name: "OPEN THE LETTER" })).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: "e" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    sendSceneMessage(container, "Her Garden", "story:letter-prompt-ready");
    fireEvent.click(screen.getByRole("button", { name: "OPEN THE LETTER" }));

    const letter = screen.getByRole("dialog");
    finishAnimation(letter, "story-letter-unfold");
    const signature = container.querySelector(".story-letter-signature");
    expect(signature).not.toBeNull();
    if (!signature) return;
    finishAnimation(signature, "story-letter-line");
    fireEvent.click(screen.getByRole("button", { name: /There’s more waiting/ }));
    finishAnimation(letter, "story-letter-close");
    sendSceneMessage(container, "Love Words Flower", "story:flower-ready");
    sendSceneMessage(container, "Love Words Flower", "story:flower-complete");

    const title = screen.getByTestId("final-title");
    const message = screen.getByTestId("final-message");
    expect(title).toHaveTextContent("Sapovnela");
    expect(message).toHaveTextContent(FINAL_MESSAGE_CONFIG.message);
    expect(container.querySelector("audio")).toBe(soundtrack);
    expect(container.querySelectorAll("audio")).toHaveLength(1);
    expect(play).toHaveBeenCalledTimes(1);
    expect(title).not.toHaveClass("is-visible");
    expect(message).not.toHaveClass("is-visible");
    expect(message).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByTestId("mahinoor-invitation")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(FINAL_MESSAGE_CONFIG.titleDelay));
    expect(title).toHaveClass("is-visible");
    expect(message).not.toHaveClass("is-visible");

    act(() => vi.advanceTimersByTime(
      FINAL_MESSAGE_CONFIG.messageDelay - FINAL_MESSAGE_CONFIG.titleDelay,
    ));
    expect(message).toHaveClass("is-visible");
    expect(message).toHaveAttribute("aria-hidden", "false");

    sendScenePayload(container, "Love Words Flower", {
      type: "story:flower-statistics",
      sourceEntryCount: 117,
      uniqueExpressionCount: 117,
      sourceLanguageLabelCount: 117,
      renderedEntryCount: 117,
      renderedLanguageLabelCount: 117,
      renderedSentenceCount: 22_669,
    });
    expect(screen.getByTestId("flower-finale")).toBeInTheDocument();
    expect(screen.getByTestId("flower-finale-statistics")).toHaveTextContent("22,669");
    expect(screen.queryByTestId("mahinoor-invitation")).not.toBeInTheDocument();
    expect(title).toHaveTextContent("Sapovnela");
    expect(message).toHaveTextContent(FINAL_MESSAGE_CONFIG.message);
    expect(onEnterMahinoor).not.toHaveBeenCalled();
  });
});
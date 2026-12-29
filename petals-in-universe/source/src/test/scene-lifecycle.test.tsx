import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";
import { STORY_CHAPTERS } from "@/routes/index";

describe("scene lifecycle", () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("keeps the Garden iframe and single audio element when Sakura fades out", () => {
    const { container } = render(
      <ExperienceShell chapters={STORY_CHAPTERS} onEnterMahinoor={() => {}} />,
    );
    const audio = container.querySelector("audio");
    expect(audio).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Begin the story" }));
    const sakura = container.querySelector<HTMLIFrameElement>(
      'iframe[aria-label="Code Sakura"]',
    );
    expect(sakura).not.toBeNull();
    if (!sakura) return;

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "story:sakura-complete" },
          origin: window.location.origin,
          source: sakura.contentWindow,
        }),
      );
    });

    const garden = container.querySelector<HTMLIFrameElement>(
      'iframe[aria-label="Her Garden"]',
    );
    expect(garden).not.toBeNull();
    if (!garden) return;

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "story:garden-ready" },
          origin: window.location.origin,
          source: garden.contentWindow,
        }),
      );
    });

    const sakuraLayer = container.querySelector(".story-sakura-layer");
    expect(sakuraLayer).not.toBeNull();
    if (!sakuraLayer) return;
    expect(sakuraLayer).toHaveClass("is-leaving");
    const transitionEnd = new Event("transitionend", { bubbles: true });
    Object.defineProperty(transitionEnd, "propertyName", { value: "opacity" });
    act(() => sakuraLayer.dispatchEvent(transitionEnd));

    expect(container.querySelector('iframe[aria-label="Code Sakura"]')).toBeNull();
    expect(container.querySelector('iframe[aria-label="Her Garden"]')).toBe(garden);
    expect(container.querySelector("audio")).toBe(audio);
    expect(container.querySelectorAll("audio")).toHaveLength(1);

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "story:garden-ready" },
          origin: window.location.origin,
          source: garden.contentWindow,
        }),
      );
    });
    expect(container.querySelector('iframe[aria-label="Code Sakura"]')).toBeNull();
    expect(container.querySelector('iframe[aria-label="Her Garden"]')).toBe(garden);
  });

  it("retires an outgoing scene if the browser omits the transition-end event", () => {
    vi.useFakeTimers();
    const { container } = render(
      <ExperienceShell chapters={STORY_CHAPTERS} onEnterMahinoor={() => {}} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Begin the story" }));

    const sakura = container.querySelector<HTMLIFrameElement>(
      'iframe[aria-label="Code Sakura"]',
    );
    expect(sakura).not.toBeNull();
    if (!sakura) return;

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "story:sakura-complete" },
          origin: window.location.origin,
          source: sakura.contentWindow,
        }),
      );
    });

    const garden = container.querySelector<HTMLIFrameElement>(
      'iframe[aria-label="Her Garden"]',
    );
    expect(garden).not.toBeNull();
    if (!garden) return;

    act(() => {
      window.dispatchEvent(
        new MessageEvent("message", {
          data: { type: "story:garden-ready" },
          origin: window.location.origin,
          source: garden.contentWindow,
        }),
      );
    });

    act(() => vi.advanceTimersByTime(1500));
    expect(container.querySelector('iframe[aria-label="Code Sakura"]')).toBeNull();
    expect(container.querySelector('iframe[aria-label="Her Garden"]')).toBe(garden);
  });
});
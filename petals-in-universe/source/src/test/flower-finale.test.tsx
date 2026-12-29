import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FlowerFinale } from "@/components/flower-finale";
import { FLOWER_REVELATION_DELAYS_MS } from "@/config/flowerRevelationConfig";
import type { FlowerStatistics } from "@/lib/flower-statistics";

const STATISTICS: FlowerStatistics = {
  sourceEntryCount: 117,
  uniqueExpressionCount: 117,
  sourceLanguageLabelCount: 117,
  renderedEntryCount: 117,
  renderedLanguageLabelCount: 117,
  renderedSentenceCount: 22_669,
};

function setMotionPreference(reduced: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    matches: reduced,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  } as unknown as MediaQueryList));
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the Sapovnela finale", () => {
  it("keeps each Sapovnela text stage visible for a more comfortable reading interval", () => {
    expect(FLOWER_REVELATION_DELAYS_MS.note).toBeGreaterThanOrEqual(3000);
    expect(FLOWER_REVELATION_DELAYS_MS.statistics).toBeGreaterThanOrEqual(4500);
    expect(FLOWER_REVELATION_DELAYS_MS.translation).toBeGreaterThanOrEqual(4000);
    expect(FLOWER_REVELATION_DELAYS_MS.bridge).toBeGreaterThanOrEqual(4000);
    expect(FLOWER_REVELATION_DELAYS_MS.love).toBeGreaterThanOrEqual(5000);
    expect(FLOWER_REVELATION_DELAYS_MS.love).toBeLessThanOrEqual(6000);
  });

  it("keeps a blank secondary note hidden and allows the timed reveal to pause", () => {
    vi.useFakeTimers();
    setMotionPreference(false);
    render(<FlowerFinale additionalNote="" statistics={STATISTICS} onEnterMahinoor={() => {}} />);

    expect(screen.queryByTestId("flower-finale-note")).not.toBeInTheDocument();
    expect(screen.getByTestId("flower-finale-statistics")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pause the flower revelation" }));

    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByTestId("flower-finale")).toHaveAttribute("data-stage", "statistics");
  });

  it("lets reduced-motion visitors advance manually and keeps the personal note separate", () => {
    vi.useFakeTimers();
    setMotionPreference(true);
    render(
      <FlowerFinale
        additionalNote="You make every day feel like home.\nAlways."
        statistics={STATISTICS}
        onEnterMahinoor={() => {}}
      />,
    );

    expect(screen.getByTestId("flower-finale-note")).toHaveTextContent("You make every day feel like home.");
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByTestId("flower-finale")).toHaveAttribute("data-stage", "note");

    fireEvent.click(screen.getByRole("button", { name: "Continue the flower revelation" }));
    expect(screen.getByTestId("flower-finale")).toHaveAttribute("data-stage", "statistics");
    expect(screen.getByTestId("flower-finale-note")).toBeInTheDocument();
  });

  it("waits four seconds after ‘I LOVE YOU’ before the butterfly invitation, then navigates on tap", () => {
    vi.useFakeTimers();
    setMotionPreference(false);
    const onEnterMahinoor = vi.fn();
    render(<FlowerFinale additionalNote="" statistics={STATISTICS} onEnterMahinoor={onEnterMahinoor} />);

    act(() => vi.advanceTimersByTime(FLOWER_REVELATION_DELAYS_MS.statistics));
    expect(screen.getByTestId("flower-finale-translation")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(FLOWER_REVELATION_DELAYS_MS.translation));
    expect(screen.getByTestId("flower-finale-bridge")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(FLOWER_REVELATION_DELAYS_MS.bridge));
    expect(screen.getByTestId("flower-finale-love")).toHaveTextContent("I LOVE YOU.");

    act(() => vi.advanceTimersByTime(FLOWER_REVELATION_DELAYS_MS.love - 1));
    expect(screen.queryByTestId("mahinoor-invitation")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByTestId("flower-finale")).toHaveAttribute("data-stage", "butterfly");
    act(() => vi.advanceTimersByTime(FLOWER_REVELATION_DELAYS_MS.butterfly));

    fireEvent.click(screen.getByRole("button", { name: "Enter MAHINOOR, a little universe of music" }));
    expect(onEnterMahinoor).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(FLOWER_REVELATION_DELAYS_MS.navigation - 1));
    expect(onEnterMahinoor).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onEnterMahinoor).toHaveBeenCalledTimes(1);
  });
});
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TideglassPinGate } from "@/components/tideglass/tideglass-pin-gate";
import { TIDEGLASS_SESSION_KEY } from "@/config/tideglassAccess";

afterEach(() => {
  vi.useRealTimers();
  window.sessionStorage.clear();
});

describe("the Tideglass PIN entry", () => {
  it("shows a gentle error for a wrong PIN and unlocks only after the configured PIN", () => {
    render(<TideglassPinGate onSuccess={() => {}} />);

    const digits = [1, 2, 3, 4].map((number) =>
      screen.getByLabelText(`PIN digit ${number} of 4`),
    );
    for (const [index, digit] of digits.entries()) {
      fireEvent.change(digit, { target: { value: index === 3 ? "9" : "1" } });
    }
    fireEvent.click(screen.getByRole("button", { name: /Reveal the little secret/ }));
    expect(screen.getByRole("status")).toHaveTextContent("Not quite... try our little number again. ♡");

    const correctDigits = ["2", "2", "1", "2"];
    for (const [index, digit] of digits.entries()) {
      fireEvent.change(digit, { target: { value: correctDigits[index] } });
    }
    fireEvent.click(screen.getByRole("button", { name: /Reveal the little secret/ }));
    expect(screen.getByRole("status")).toHaveTextContent("You found the secret. Come along... ♡");
    expect(window.sessionStorage.getItem(TIDEGLASS_SESSION_KEY)).toBe("true");
    expect(screen.getByTestId("tideglass-pin-card")).toHaveAttribute("data-success", "true");
  });


  it("continues after an immediate valid PIN even if the success animation event is missed", () => {
    vi.useFakeTimers();
    const onSuccess = vi.fn();
    render(<TideglassPinGate onSuccess={onSuccess} />);

    fireEvent.paste(screen.getByLabelText("PIN digit 1 of 4"), {
      clipboardData: { getData: () => "2212" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Reveal the little secret/ }));

    expect(screen.getByTestId("tideglass-pin-card")).toHaveAttribute("data-success", "true");
    expect(onSuccess).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it("accepts a pasted four-digit PIN and moves focus through the entry positions", () => {
    render(<TideglassPinGate onSuccess={() => {}} />);
    const first = screen.getByLabelText("PIN digit 1 of 4");
    const fourth = screen.getByLabelText("PIN digit 4 of 4");
    fireEvent.paste(first, {
      clipboardData: { getData: () => "2212" },
    });

    expect(first).toHaveValue("2");
    expect(fourth).toHaveValue("2");
    expect(screen.getByRole("button", { name: /Reveal the little secret/ })).toBeEnabled();
  });
});
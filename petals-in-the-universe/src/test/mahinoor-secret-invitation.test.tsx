import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { MahinoorExperience } from "@/components/mahinoor/mahinoor-experience";

describe("the post-song Tideglass invitation", () => {
  it("waits for real audio completion and the dedication collapse before appearing once", () => {
    render(<MahinoorExperience onOpenTideglass={vi.fn()} />);
    const audio = screen.getByTestId("mahinoor-audio");
    const dedication = screen.getByTestId("mahinoor-ending-dedication");

    fireEvent.pause(audio);
    fireCollapseEnd(dedication);
    expect(screen.queryByTestId("secret-invitation")).not.toBeInTheDocument();

    Object.defineProperty(audio, "ended", { configurable: true, value: true });
    fireEvent.ended(audio);
    expect(screen.queryByTestId("secret-invitation")).not.toBeInTheDocument();

    fireCollapseEnd(dedication);
    fireCollapseEnd(dedication);
    expect(screen.getAllByTestId("secret-invitation")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /Open the little secret/ }));
    expect(screen.getByRole("dialog", { name: "A little secret, just for you..." })).toBeInTheDocument();
  });
});

function fireCollapseEnd(element: HTMLElement) {
  const event = new Event("transitionend", { bubbles: true });
  Object.defineProperty(event, "propertyName", { value: "max-height" });
  fireEvent(element, event);
}
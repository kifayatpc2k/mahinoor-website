import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ExperienceShell } from "@/components/experience-shell";
import { STORY_CHAPTERS } from "@/routes/index";

describe("guided story shell", () => {
  it("starts with Code Sakura and offers no manual chapter chooser", () => {
    render(<ExperienceShell chapters={STORY_CHAPTERS} onEnterMahinoor={() => {}} />);

    expect(screen.getByTestId("experience-app")).toHaveAttribute(
      "data-state",
      "code-sakura",
    );
    expect(screen.getByTitle("Code Sakura")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Begin the story" })).toBeVisible();
    expect(screen.queryByRole("button", { name: /chapters/i })).toBeNull();
  });

  it("keeps exactly the three requested scenes in their story order", () => {
    expect(STORY_CHAPTERS.map((chapter) => chapter.id)).toEqual([
      "code-sakura",
      "her-garden",
      "love-words-flower",
    ]);
  });
});
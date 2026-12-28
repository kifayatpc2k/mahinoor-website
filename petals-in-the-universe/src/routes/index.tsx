import { createFileRoute } from "@tanstack/react-router";

import { ExperienceShell } from "@/components/experience-shell";
import type { StoryChapter } from "@/lib/story";

export const STORY_CHAPTERS = [
  {
    id: "code-sakura",
    title: "Code Sakura",
    eyebrow: "01 / THE BEGINNING",
    description: "A tree of living code opens a path into another world.",
    scene: "/scenes/code-sakura/code-sakura.html?story=1",
    hint: "Watch the tree bloom as the camera draws you beneath its canopy.",
  },
  {
    id: "her-garden",
    title: "Her Garden",
    eyebrow: "02 / THE DISCOVERY",
    description: "A quiet valley keeps a little secret among its flowers.",
    scene: "/scenes/her-garden/index.html?q=low&fx=0&story=1",
    hint: "Wander through the garden and look for the rabbit.",
  },
  {
    id: "love-words-flower",
    title: "Love Words Flower",
    eyebrow: "03 / THE BLOOM",
    description: "A flower gathers itself from words in many languages.",
    scene: "/scenes/love-words-flower/index.html?story=1",
    hint: "The words begin to bloom.",
  },
] as const satisfies readonly StoryChapter[];

function StoryPage() {
  const navigate = Route.useNavigate();
  return (
    <ExperienceShell
      chapters={STORY_CHAPTERS}
      onEnterMahinoor={() => {
        void navigate({ to: "/mahinoor/" });
      }}
    />
  );
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Petals in the Universe — An Interactive Digital Garden" },
      {
        name: "description",
        content:
          "A guided love story through a blooming sakura tree, a hidden garden letter, and a flower made of words.",
      },
      {
        property: "og:title",
        content: "Petals in the Universe — An Interactive Digital Garden",
      },
      {
        property: "og:description",
        content:
          "A guided love story through a blooming sakura tree, a hidden garden letter, and a flower made of words.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StoryPage,
});

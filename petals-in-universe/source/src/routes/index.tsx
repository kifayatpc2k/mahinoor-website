import { createFileRoute } from "@tanstack/react-router";

import { ExperienceShell } from "@/components/experience-shell";
import { MahinoorExperience } from "@/components/mahinoor/mahinoor-experience";
import type { StoryChapter } from "@/lib/story";
import { publicPath } from "@/lib/public-path";

const IS_MAHINOOR_SITE = import.meta.env["VITE_SITE_VARIANT"] === "mahinoor";

export const STORY_CHAPTERS = [
  {
    id: "code-sakura",
    title: "Code Sakura",
    eyebrow: "01 / THE BEGINNING",
    description: "A tree of living code opens a path into another world.",
    scene: `${publicPath("/scenes/code-sakura/code-sakura.html")}?story=1`,
    hint: "Watch the tree bloom as the camera draws you beneath its canopy.",
  },
  {
    id: "her-garden",
    title: "Her Garden",
    eyebrow: "02 / THE DISCOVERY",
    description: "A quiet valley keeps a little secret among its flowers.",
    scene: `${publicPath("/scenes/her-garden/index.html")}?q=low&fx=0&story=1`,
    hint: "Wander through the garden and look for the rabbit.",
  },
  {
    id: "love-words-flower",
    title: "Love Words Flower",
    eyebrow: "03 / THE BLOOM",
    description: "A flower gathers itself from words in many languages.",
    scene: `${publicPath("/scenes/love-words-flower/index.html")}?story=1`,
    hint: "The words begin to bloom.",
  },
] as const satisfies readonly StoryChapter[];

function StoryPage() {
  if (IS_MAHINOOR_SITE) {
    return (
      <MahinoorExperience
        onOpenTideglass={() => {
          window.location.assign(import.meta.env["VITE_TIDEGLASS_PATH"] || "/91225/");
        }}
      />
    );
  }

  return (
    <ExperienceShell
      chapters={STORY_CHAPTERS}
      onEnterMahinoor={() => {
        window.location.assign(import.meta.env["VITE_MAHINOOR_PATH"] || "/mahinoor/");
      }}
    />
  );
}

export const Route = createFileRoute("/")({
  head: () =>
    IS_MAHINOOR_SITE
      ? {
          links: [
            { rel: "stylesheet", href: publicPath("/assets/mahinoor.css") },
            { rel: "stylesheet", href: publicPath("/assets/chapter-loading.css") },
            { rel: "stylesheet", href: publicPath("/assets/chapter-access.css") },
          ],
          meta: [
            { title: "MAHINOOR — A Little Universe of Music" },
            {
              name: "description",
              content: "A floral-sunset music experience with the original MAHINOOR song, synchronized lyrics, and personal moments.",
            },
            { property: "og:title", content: "MAHINOOR — A Little Universe of Music" },
            {
              property: "og:description",
              content: "The original MAHINOOR music player, lyrics, artwork, and personal moments.",
            },
            { property: "og:type", content: "website" },
            { name: "twitter:card", content: "summary_large_image" },
          ],
        }
      : {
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
        },
  component: StoryPage,
});

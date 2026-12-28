import { createFileRoute } from "@tanstack/react-router";

import { TideglassExperience } from "@/components/tideglass/tideglass-experience";

export const Route = createFileRoute("/91225")({
  head: () => ({
    links: [
      { rel: "stylesheet", href: "/assets/tideglass.css" },
      { rel: "stylesheet", href: "/assets/chapter-loading.css" },
      { rel: "stylesheet", href: "/assets/chapter-access.css" },
    ],
    meta: [
      { title: "91225 — Tideglass" },
      {
        name: "description",
        content: "A quiet, interactive ocean world with moving water, sea glass, and a final little secret.",
      },
      { property: "og:title", content: "91225 — Tideglass" },
      {
        property: "og:description",
        content: "A quiet, interactive ocean world with moving water, sea glass, and a final little secret.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TideglassExperience,
});
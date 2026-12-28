import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { MahinoorExperience } from "@/components/mahinoor/mahinoor-experience";

export const Route = createFileRoute("/mahinoor")({
  head: () => ({
    links: [
      { rel: "stylesheet", href: "/assets/mahinoor.css" },
      { rel: "stylesheet", href: "/assets/chapter-loading.css" },
      { rel: "stylesheet", href: "/assets/chapter-access.css" },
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
  }),
  component: MahinoorPage,
});

function MahinoorPage() {
  const navigate = useNavigate();
  return (
    <MahinoorExperience
      onOpenTideglass={() => {
        void navigate({ to: "/91225/" });
      }}
    />
  );
}
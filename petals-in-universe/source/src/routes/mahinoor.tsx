import { createFileRoute } from "@tanstack/react-router";

import { MahinoorExperience } from "@/components/mahinoor/mahinoor-experience";
import { publicPath } from "@/lib/public-path";

export const Route = createFileRoute("/mahinoor")({
  head: () => ({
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
  }),
  component: MahinoorPage,
});

function MahinoorPage() {
  return (
    <MahinoorExperience
      onOpenTideglass={() => {
        window.location.assign(import.meta.env["VITE_TIDEGLASS_PATH"] || "/91225/");
      }}
    />
  );
}
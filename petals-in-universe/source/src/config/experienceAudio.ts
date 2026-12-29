import soundtrack from "@/assets/chalo-door-kahin-lyrics.mp3.asset.json";
import { publicPath } from "@/lib/public-path";

export const EXPERIENCE_AUDIO = {
  src: publicPath(soundtrack.url),
  volume: 0.35,
  loop: true,
  fadeInDuration: 2500,
  fadeOutDuration: 1500,
} as const;
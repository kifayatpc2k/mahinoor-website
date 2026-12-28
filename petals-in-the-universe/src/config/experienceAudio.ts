import soundtrack from "@/assets/chalo-door-kahin-lyrics.mp3.asset.json";

export const EXPERIENCE_AUDIO = {
  src: soundtrack.url,
  volume: 0.35,
  loop: true,
  fadeInDuration: 2500,
  fadeOutDuration: 1500,
} as const;
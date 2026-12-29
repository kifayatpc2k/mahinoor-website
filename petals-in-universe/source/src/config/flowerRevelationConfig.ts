export type FlowerRevelationStage =
  | "note"
  | "statistics"
  | "translation"
  | "bridge"
  | "love"
  | "butterfly"
  | "invitation";

const STAGES_WITH_NOTE = [
  "note",
  "statistics",
  "translation",
  "bridge",
  "love",
  "butterfly",
  "invitation",
] as const satisfies readonly FlowerRevelationStage[];

const STAGES_WITHOUT_NOTE = [
  "statistics",
  "translation",
  "bridge",
  "love",
  "butterfly",
  "invitation",
] as const satisfies readonly FlowerRevelationStage[];

export const FLOWER_REVELATION_DELAYS_MS = {
  note: 4200,
  statistics: 5700,
  translation: 7200,
  bridge: 7200,
  love: 6600,
  butterfly: 1200,
  invitation: 0,
  navigation: 520,
} as const;

export const FLOWER_REVELATION_COPY = {
  translation: "They say it means a flower that nobody can find — a flower hidden somewhere in the world.",
  bridge: "Perhaps that is why nobody could ever find it. Because I found mine.",
  prelude: "And now, if anyone asks me where Sapovnela blooms, I'll know exactly where to look.",
  love: "In YOU. Always in YOU, SARHA",
  invitationLead: "And perhaps… there is a little more.",
  invitationBrand: "MAHINOOR",
  invitationTagline: "pyaari SARHA ki apni duniya",
  invitationAction: "Follow your butterfly",
} as const;

export function getFlowerRevelationStages(hasNote: boolean) {
  return hasNote ? STAGES_WITH_NOTE : STAGES_WITHOUT_NOTE;
}

export function getNextFlowerRevelationStage(
  current: FlowerRevelationStage,
  hasNote: boolean,
): FlowerRevelationStage {
  const stages: readonly FlowerRevelationStage[] = getFlowerRevelationStages(hasNote);
  const currentIndex = stages.indexOf(current);
  if (currentIndex < 0) return stages[0] ?? "statistics";
  return stages[currentIndex + 1] ?? current;
}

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
  note: 3200,
  statistics: 4700,
  translation: 4200,
  bridge: 4200,
  love: 5600,
  butterfly: 1200,
  invitation: 0,
  navigation: 520,
} as const;

export const FLOWER_REVELATION_COPY = {
  translation: "Every expression is another way of saying “I love you.”",
  bridge: "Different languages. Different voices. One feeling.",
  prelude: "And somewhere among them, one message was waiting to be heard.",
  love: "I LOVE YOU.",
  invitationLead: "And perhaps… there is a little more.",
  invitationBrand: "MAHINOOR",
  invitationTagline: "A little universe of music.",
  invitationAction: "Follow the butterfly",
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
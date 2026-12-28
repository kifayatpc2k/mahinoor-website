export const EXPERIENCE_STATES = {
  CODE_SAKURA: "code-sakura",
  HER_GARDEN: "her-garden",
  RABBIT_DISCOVERY: "rabbit-discovery",
  LETTER_OPENING: "letter-opening",
  LETTER_READING: "letter-reading",
  LETTER_CLOSING: "letter-closing",
  LOVE_WORDS_FLOWER: "love-words-flower",
  COMPLETED: "completed",
} as const;

export type ExperienceState =
  (typeof EXPERIENCE_STATES)[keyof typeof EXPERIENCE_STATES];

export const STORY_SCENE_ORDER = [
  "code-sakura",
  "her-garden",
  "love-words-flower",
] as const;

export type StoryChapterId = (typeof STORY_SCENE_ORDER)[number];

export type StoryChapter = {
  id: StoryChapterId;
  title: string;
  eyebrow: string;
  description: string;
  scene: string;
  hint: string;
};

export type ExperienceEvent =
  | { type: "SAKURA_COMPLETE" }
  | { type: "RABBIT_NEAR" }
  | { type: "RABBIT_AWAY" }
  | { type: "RABBIT_INTERACT" }
  | { type: "LETTER_OPENED" }
  | { type: "LETTER_CONTINUE" }
  | { type: "FLOWER_TRANSITION_READY" }
  | { type: "FLOWER_COMPLETE" };

export function transitionExperience(
  current: ExperienceState,
  event: ExperienceEvent,
): ExperienceState {
  switch (event.type) {
    case "SAKURA_COMPLETE":
      return current === EXPERIENCE_STATES.CODE_SAKURA
        ? EXPERIENCE_STATES.HER_GARDEN
        : current;
    case "RABBIT_NEAR":
      return current === EXPERIENCE_STATES.HER_GARDEN
        ? EXPERIENCE_STATES.RABBIT_DISCOVERY
        : current;
    case "RABBIT_AWAY":
      return current === EXPERIENCE_STATES.RABBIT_DISCOVERY
        ? EXPERIENCE_STATES.HER_GARDEN
        : current;
    case "RABBIT_INTERACT":
      return current === EXPERIENCE_STATES.RABBIT_DISCOVERY
        ? EXPERIENCE_STATES.LETTER_OPENING
        : current;
    case "LETTER_OPENED":
      return current === EXPERIENCE_STATES.LETTER_OPENING
        ? EXPERIENCE_STATES.LETTER_READING
        : current;
    case "LETTER_CONTINUE":
      return current === EXPERIENCE_STATES.LETTER_READING
        ? EXPERIENCE_STATES.LETTER_CLOSING
        : current;
    case "FLOWER_TRANSITION_READY":
      return current === EXPERIENCE_STATES.LETTER_CLOSING
        ? EXPERIENCE_STATES.LOVE_WORDS_FLOWER
        : current;
    case "FLOWER_COMPLETE":
      return current === EXPERIENCE_STATES.LOVE_WORDS_FLOWER
        ? EXPERIENCE_STATES.COMPLETED
        : current;
  }
}
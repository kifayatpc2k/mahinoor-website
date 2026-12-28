export const LETTER_CONFIG = {
  title: "A Little Message For You",
  greeting: "To someone special,",
  paragraphs: [
    "Write the first paragraph here.",
    "Write the second paragraph here.",
    "Write the third paragraph here.",
  ],
  closing: "With all my love,",
  signature: "Someone who cares",
  nextButtonText: "There’s more waiting for you…",
  showDate: false,
  date: "",
  typography: {
    titleFamily: "var(--font-display)",
    bodyFamily: "Georgia, serif",
    signatureFamily: "cursive",
    titleSize: "clamp(2rem, 4vw, 2.8rem)",
    bodySize: "clamp(0.98rem, 1.3vw, 1.12rem)",
    signatureSize: "clamp(1.7rem, 2.6vw, 2.2rem)",
    revealStaggerMs: 180,
  },
} as const;
export const FINAL_MESSAGE_CONFIG = {
  title: "Sapovnela",
  message: "Just say the word, and I`ll give you the World, SARHA ji",
  additionalNote: "",
  showMessage: true,
  titleDelay: 800,
  messageDelay: 1800,
  titleAnimation: "fade-up",
  messageAnimation: "fade-up",
  typography: {
    titleFamily: "var(--font-display)",
    titleSize: "clamp(2.25rem, 5vw, 4rem)",
    messageFamily: "var(--font-body)",
    messageSize: "clamp(0.92rem, 1.35vw, 1.08rem)",
    messageLineHeight: 1.7,
    messageMaxWidth: "min(84vw, 620px)",
  },
} as const;

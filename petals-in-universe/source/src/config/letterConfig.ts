export const LETTER_CONFIG = {
  title: "A Little Message For You",
  greeting: "MAHI,",
  paragraphs: [
    "Duniya jahaan ki baat Tumse keh doon; Dil ki baaton mein Lafz kho doon",
    "Mil jaayein Nazrein, Aankhon se mein yeh keh doon; Baat karna... Ghabraa tum naa jaana",
    "Chhodo duniya ko tum, ho jaayein Gum-Sum",
  ],
  closing: "Haazir hoon Mai, TUMHARA HI HOON MAI",
  signature: "Bolo ek doojay mein kho jaayein HUM-TUM",
  nextButtonText: "Chalo Door Kahin",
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

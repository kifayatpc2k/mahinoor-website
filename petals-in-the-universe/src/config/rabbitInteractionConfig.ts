export const RABBIT_INTERACTION_CONFIG = {
  awarenessRadius: 8,
  interactionRadius: 2.65,
  interactionReleaseRadius: 3.05,
  facingAngleThreshold: 30,
  facingReleaseAngleThreshold: 42,
  rabbitFacingAngleThreshold: 58,
  rabbitFacingReleaseAngleThreshold: 68,
  validationDelayMs: 550,
  releaseGraceMs: 260,
  requireFacingRabbit: true,
  approachBehaviorEnabled: false,
  promptText: "There’s something waiting for you…",
  navigation: {
    markerVerticalOffset: 1.12,
    screenEdge: {
      horizontalMarginPx: 48,
      topMarginPx: 250,
      bottomMarginPx: 120,
    },
    environmentalGlow: {
      farIntensity: 0.16,
      nearIntensity: 1.35,
    },
    trail: {
      particleCount: 12,
      nearOpacity: 0.08,
      farOpacity: 0.72,
    },
  },
} as const;
export const RABBIT_CINEMATIC_STAGES = [
  "locating",
  "rabbit-notices",
  "rabbit-approaches",
  "rabbit-settles",
  "butterflies-emerge",
  "butterflies-form-text",
  "formation-hold",
  "messenger-butterfly-approaches",
  "rabbit-final-approaches",
  "rabbit-presents-letter",
  "letter-prompt",
] as const;

export type RabbitCinematicStage = (typeof RABBIT_CINEMATIC_STAGES)[number];

export type RabbitCinematicFrame = {
  stage: RabbitCinematicStage;
  elapsed: number;
  progress: number;
};

export type HorizontalPoint = { x: number; z: number };

export const RABBIT_HOP_LANDING_PROGRESS = [0.25, 0.75] as const;

export const RABBIT_CINEMATIC_TIMING = {
  noticeSeconds: 0.9,
  settleSeconds: 0.85,
  emergenceSeconds: 2.6,
  formationSeconds: 5.2,
  holdSeconds: 1.7,
  messengerSeconds: 3.3,
  presentationSeconds: 1.35,
  stopDistance: 2.25,
  stopSideOffset: 0.35,
  finalApproachThreshold: 3.35,
};

export function shouldStartRabbitCinematic(whistleRequested: boolean, alreadyStarted: boolean) {
  return whistleRequested && !alreadyStarted;
}

export function canOpenRabbitLetter(stage: RabbitCinematicStage) {
  return stage === "letter-prompt";
}

export function getRabbitApproachDuration(distance: number) {
  return Math.min(7.2, Math.max(3.4, Math.max(0, distance) / 2.4));
}

export function getRabbitHopLandingCount(progress: number) {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  return RABBIT_HOP_LANDING_PROGRESS.reduce(
    (count, landingProgress) => count + (clampedProgress >= landingProgress ? 1 : 0),
    0,
  );
}

function writeSegment(
  result: RabbitCinematicFrame,
  elapsed: number,
  duration: number,
  stage: RabbitCinematicStage,
) {
  if (elapsed >= duration) return false;
  result.stage = stage;
  result.elapsed = elapsed;
  result.progress = duration > 0 ? Math.max(0, elapsed / duration) : 1;
  return true;
}

export function getRabbitFinalApproachStartSeconds(approachSeconds: number) {
  return (
    RABBIT_CINEMATIC_TIMING.noticeSeconds +
    approachSeconds +
    RABBIT_CINEMATIC_TIMING.settleSeconds +
    RABBIT_CINEMATIC_TIMING.emergenceSeconds +
    RABBIT_CINEMATIC_TIMING.formationSeconds +
    RABBIT_CINEMATIC_TIMING.holdSeconds +
    RABBIT_CINEMATIC_TIMING.messengerSeconds
  );
}

export function resolveRabbitCinematicFrame(
  elapsedSeconds: number,
  approachSeconds: number,
  result: RabbitCinematicFrame,
  finalApproachSeconds = 0,
) {
  let remaining = Math.max(0, elapsedSeconds);

  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.noticeSeconds, "rabbit-notices")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.noticeSeconds;
  if (writeSegment(result, remaining, approachSeconds, "rabbit-approaches")) return result;
  remaining -= approachSeconds;
  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.settleSeconds, "rabbit-settles")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.settleSeconds;
  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.emergenceSeconds, "butterflies-emerge")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.emergenceSeconds;
  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.formationSeconds, "butterflies-form-text")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.formationSeconds;
  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.holdSeconds, "formation-hold")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.holdSeconds;
  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.messengerSeconds, "messenger-butterfly-approaches")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.messengerSeconds;
  if (finalApproachSeconds > 0) {
    if (writeSegment(result, remaining, finalApproachSeconds, "rabbit-final-approaches")) return result;
    remaining -= finalApproachSeconds;
  }
  if (writeSegment(result, remaining, RABBIT_CINEMATIC_TIMING.presentationSeconds, "rabbit-presents-letter")) return result;
  remaining -= RABBIT_CINEMATIC_TIMING.presentationSeconds;

  result.stage = "letter-prompt";
  result.elapsed = remaining;
  result.progress = 1;
  return result;
}

export function getRabbitStopTarget(
  visitorX: number,
  visitorZ: number,
  forwardX: number,
  forwardZ: number,
  distance: number,
  result: HorizontalPoint,
  sideOffset = 0,
) {
  const forwardLength = Math.hypot(forwardX, forwardZ);
  const safeLength = forwardLength > 0.0001 ? forwardLength : 1;
  const x = forwardLength > 0.0001 ? forwardX / safeLength : 0;
  const z = forwardLength > 0.0001 ? forwardZ / safeLength : 1;
  result.x = visitorX + x * distance - z * sideOffset;
  result.z = visitorZ + z * distance + x * sideOffset;
  return result;
}

export function getCurvedApproachPoint(
  startX: number,
  startZ: number,
  targetX: number,
  targetZ: number,
  progress: number,
  bend: number,
  result: HorizontalPoint,
) {
  const t = Math.max(0, Math.min(1, progress));
  const dx = targetX - startX;
  const dz = targetZ - startZ;
  const distance = Math.hypot(dx, dz);
  const safeDistance = Math.max(distance, 0.0001);
  const sideX = -dz / safeDistance;
  const sideZ = dx / safeDistance;
  const c1x = startX + dx * 0.29 + sideX * bend;
  const c1z = startZ + dz * 0.29 + sideZ * bend;
  const c2x = targetX - dx * 0.25 + sideX * bend * 0.72;
  const c2z = targetZ - dz * 0.25 + sideZ * bend * 0.72;
  const inverse = 1 - t;
  result.x = inverse ** 3 * startX + 3 * inverse ** 2 * t * c1x + 3 * inverse * t ** 2 * c2x + t ** 3 * targetX;
  result.z = inverse ** 3 * startZ + 3 * inverse ** 2 * t * c1z + 3 * inverse * t ** 2 * c2z + t ** 3 * targetZ;
  return result;
}
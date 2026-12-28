import { describe, expect, it } from "vitest";

import {
  canOpenRabbitLetter,
  getCurvedApproachPoint,
  getRabbitFinalApproachStartSeconds,
  getRabbitApproachDuration,
  getRabbitHopLandingCount,
  getRabbitStopTarget,
  resolveRabbitCinematicFrame,
  RABBIT_CINEMATIC_STAGES,
  RABBIT_CINEMATIC_TIMING,
  shouldStartRabbitCinematic,
} from "@/config/rabbitCinematic";

describe("the Garden rabbit cinematic", () => {
  it("keeps every event in order and does not unlock the letter early", () => {
    const frame = { stage: "locating" as const, elapsed: 0, progress: 0 };
    const approachSeconds = 4;
    const stageStarts = [
      ["rabbit-notices", 0],
      ["rabbit-approaches", RABBIT_CINEMATIC_TIMING.noticeSeconds],
      ["rabbit-settles", RABBIT_CINEMATIC_TIMING.noticeSeconds + approachSeconds],
    ] as const;

    for (const [stage, start] of stageStarts) {
      expect(resolveRabbitCinematicFrame(start, approachSeconds, frame).stage).toBe(stage);
    }

    const promptAt =
      RABBIT_CINEMATIC_TIMING.noticeSeconds +
      approachSeconds +
      RABBIT_CINEMATIC_TIMING.settleSeconds +
      RABBIT_CINEMATIC_TIMING.emergenceSeconds +
      RABBIT_CINEMATIC_TIMING.formationSeconds +
      RABBIT_CINEMATIC_TIMING.holdSeconds +
      RABBIT_CINEMATIC_TIMING.messengerSeconds +
      RABBIT_CINEMATIC_TIMING.presentationSeconds;

    expect(resolveRabbitCinematicFrame(promptAt - 0.01, approachSeconds, frame).stage).toBe(
      "rabbit-presents-letter",
    );
    expect(resolveRabbitCinematicFrame(promptAt, approachSeconds, frame).stage).toBe(
      "letter-prompt",
    );
    expect(RABBIT_CINEMATIC_STAGES.at(-1)).toBe("letter-prompt");
  });

  it("scales the approach time to the rabbit's distance without making it instantaneous", () => {
    expect(getRabbitApproachDuration(0)).toBe(3.4);
    expect(getRabbitApproachDuration(12)).toBeCloseTo(12 / 2.4);
    expect(getRabbitApproachDuration(50)).toBe(7.2);
  });

  it("fires one landing cue for each actual hop in either approach", () => {
    expect(getRabbitHopLandingCount(0.24)).toBe(0);
    expect(getRabbitHopLandingCount(0.25)).toBe(1);
    expect(getRabbitHopLandingCount(0.74)).toBe(1);
    expect(getRabbitHopLandingCount(0.75)).toBe(2);
    expect(getRabbitHopLandingCount(1)).toBe(2);
  });

  it("starts only from one explicit whistle, never from locating or proximity", () => {
    expect(shouldStartRabbitCinematic(false, false)).toBe(false);
    expect(shouldStartRabbitCinematic(true, false)).toBe(true);
    expect(shouldStartRabbitCinematic(true, true)).toBe(false);
  });

  it("keeps the letter closed until the delivery prompt stage", () => {
    expect(canOpenRabbitLetter("rabbit-presents-letter")).toBe(false);
    expect(canOpenRabbitLetter("letter-prompt")).toBe(true);
  });

  it("adds a final rabbit approach only when the visitor has moved away", () => {
    const frame = { stage: "locating" as const, elapsed: 0, progress: 0 };
    const finalStart = getRabbitFinalApproachStartSeconds(4);
    expect(resolveRabbitCinematicFrame(finalStart, 4, frame, 0).stage).toBe("rabbit-presents-letter");
    expect(resolveRabbitCinematicFrame(finalStart, 4, frame, 3.5).stage).toBe("rabbit-final-approaches");
    expect(resolveRabbitCinematicFrame(finalStart + 3.5, 4, frame, 3.5).stage).toBe("rabbit-presents-letter");
  });

  it("stops the rabbit in front of the visitor rather than beside or behind", () => {
    const target = { x: 0, z: 0 };
    getRabbitStopTarget(2, -3, 0, 4, RABBIT_CINEMATIC_TIMING.stopDistance, target);
    expect(target.x).toBeCloseTo(2);
    expect(target.z).toBeCloseTo(-3 + RABBIT_CINEMATIC_TIMING.stopDistance);

    getRabbitStopTarget(2, -3, 0, 4, RABBIT_CINEMATIC_TIMING.stopDistance, target, RABBIT_CINEMATIC_TIMING.stopSideOffset);
    expect(target.x).toBeCloseTo(2 - RABBIT_CINEMATIC_TIMING.stopSideOffset);
  });

  it("uses a curved, continuous path that begins and ends at the requested points", () => {
    const point = { x: 0, z: 0 };
    getCurvedApproachPoint(0, 0, 10, 0, 0, 2, point);
    expect(point).toEqual({ x: 0, z: 0 });
    getCurvedApproachPoint(0, 0, 10, 0, 0.5, 2, point);
    expect(point.z).toBeGreaterThan(0);
    getCurvedApproachPoint(0, 0, 10, 0, 1, 2, point);
    expect(point).toEqual({ x: 10, z: 0 });
  });
});
import { useEffect, useRef, useState } from "react";

import {
  FLOWER_REVELATION_COPY,
  FLOWER_REVELATION_DELAYS_MS,
  getFlowerRevelationStages,
  getNextFlowerRevelationStage,
  type FlowerRevelationStage,
} from "@/config/flowerRevelationConfig";
import type { FlowerStatistics } from "@/lib/flower-statistics";

type FlowerFinaleProps = {
  additionalNote: string;
  statistics: FlowerStatistics | null;
  onEnterMahinoor: () => void;
};

function ButterflyGlyph({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 42 36" aria-hidden="true">
      <path className="story-finale-butterfly__wing story-finale-butterfly__wing--upper" d="M19 15C13 4 3 2 3 11c0 6 7 9 16 7Z" />
      <path className="story-finale-butterfly__wing story-finale-butterfly__wing--upper" d="M23 15C29 4 39 2 39 11c0 6-7 9-16 7Z" />
      <path className="story-finale-butterfly__wing story-finale-butterfly__wing--lower" d="M19 18c-8-4-12 1-7 6 3 3 7 1 9-3Z" />
      <path className="story-finale-butterfly__wing story-finale-butterfly__wing--lower" d="M23 18c8-4 12 1 7 6-3 3-7 1-9-3Z" />
      <path className="story-finale-butterfly__body" d="M21 12c-2 5-2 12 0 16 2-4 2-11 0-16Z" />
      <path className="story-finale-butterfly__antenna" d="M20 14c-3-7-6-8-8-9m10 9c3-7 6-8 8-9" />
    </svg>
  );
}

export function FlowerFinale({ additionalNote, statistics, onEnterMahinoor }: FlowerFinaleProps) {
  const hasNote = additionalNote.trim().length > 0;
  const [stage, setStage] = useState<FlowerRevelationStage>(() =>
    getFlowerRevelationStages(hasNote)[0] ?? "statistics",
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [isEntering, setIsEntering] = useState(false);
  const enteringRef = useRef(false);
  const navigationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const preference = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    const syncPreference = () => {
      const reduced = preference?.matches ?? false;
      setPrefersReducedMotion(reduced);
      setAutoAdvance(!reduced);
    };

    syncPreference();
    preference?.addEventListener("change", syncPreference);
    return () => preference?.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    if (
      !autoAdvance ||
      isEntering ||
      stage === "invitation" ||
      (stage === "statistics" && statistics === null)
    ) {
      return;
    }

    const timer = window.setTimeout(
      () => setStage(getNextFlowerRevelationStage(stage, hasNote)),
      FLOWER_REVELATION_DELAYS_MS[stage],
    );
    return () => window.clearTimeout(timer);
  }, [autoAdvance, hasNote, isEntering, stage, statistics]);

  useEffect(
    () => () => {
      if (navigationTimerRef.current !== null) {
        window.clearTimeout(navigationTimerRef.current);
      }
    },
    [],
  );

  const advanceOrToggle = () => {
    if (prefersReducedMotion) {
      setStage((current) => getNextFlowerRevelationStage(current, hasNote));
      return;
    }
    setAutoAdvance((current) => !current);
  };

  const enterMahinoor = () => {
    if (enteringRef.current) return;
    enteringRef.current = true;
    setIsEntering(true);
    setAutoAdvance(false);

    if (prefersReducedMotion) {
      onEnterMahinoor();
      return;
    }

    navigationTimerRef.current = window.setTimeout(
      onEnterMahinoor,
      FLOWER_REVELATION_DELAYS_MS.navigation,
    );
  };

  const stats = statistics;
  const allSourceEntriesUsed = stats !== null && stats.renderedEntryCount === stats.sourceEntryCount;

  return (
    <div
      aria-live="polite"
      className={`story-flower-finale${isEntering ? " is-entering" : ""}`}
      data-paused={!autoAdvance}
      data-stage={stage}
      data-testid="flower-finale"
    >
      {hasNote && (
        <p className="story-secondary-note" data-testid="flower-finale-note">
          {additionalNote}
        </p>
      )}

      {stage === "statistics" && (
        <div className="story-flower-finale__statistics" data-testid="flower-finale-statistics">
          {stats ? (
            <>
              <p>
                {stats.sourceEntryCount} phrase entries · {stats.uniqueExpressionCount} unique expressions · {stats.sourceLanguageLabelCount} language labels
              </p>
              <p>
                {stats.renderedEntryCount} distinct entries · {stats.renderedLanguageLabelCount} labels · {stats.renderedSentenceCount.toLocaleString("en-US")} sentence placements
              </p>
              <p className="story-flower-finale__usage">
                {allSourceEntriesUsed
                  ? "Every source expression found its place in this bloom."
                  : `${stats.renderedEntryCount} of ${stats.sourceEntryCount} source expressions found a place in this bloom.`}
              </p>
            </>
          ) : (
            <p>Gathering the flower’s phrases…</p>
          )}
        </div>
      )}

      {stage === "translation" && (
        <p className="story-flower-finale__line" data-testid="flower-finale-translation">
          {FLOWER_REVELATION_COPY.translation}
        </p>
      )}
      {stage === "bridge" && (
        <p className="story-flower-finale__line" data-testid="flower-finale-bridge">
          {FLOWER_REVELATION_COPY.bridge}
        </p>
      )}
      {stage === "love" && (
        <>
          <p className="story-flower-finale__line">
            {FLOWER_REVELATION_COPY.prelude}
          </p>
          <h2 className="story-flower-finale__love" data-testid="flower-finale-love">
            {FLOWER_REVELATION_COPY.love}
          </h2>
        </>
      )}
      {stage === "butterfly" && (
        <div className="story-finale-arrival" aria-label="A butterfly has arrived">
          <ButterflyGlyph className="story-finale-butterfly" />
          <span className="story-finale-spark story-finale-spark--one" />
          <span className="story-finale-spark story-finale-spark--two" />
          <span className="story-finale-spark story-finale-spark--three" />
        </div>
      )}
      {stage === "invitation" && (
        <button
          aria-label="Enter MAHINOOR, a little universe of music"
          className="story-mahinoor-invitation"
          data-testid="mahinoor-invitation"
          disabled={isEntering}
          onClick={enterMahinoor}
          type="button"
        >
          <ButterflyGlyph className="story-mahinoor-invitation__butterfly" />
          <span className="story-mahinoor-invitation__copy">
            <span className="story-mahinoor-invitation__lead">
              {FLOWER_REVELATION_COPY.invitationLead}
            </span>
            <strong>{FLOWER_REVELATION_COPY.invitationBrand}</strong>
            <span>{FLOWER_REVELATION_COPY.invitationTagline}</span>
            <span className="story-mahinoor-invitation__action">
              {FLOWER_REVELATION_COPY.invitationAction} <span aria-hidden="true">↗</span>
            </span>
          </span>
          <span className="story-finale-spark story-finale-spark--one" aria-hidden="true" />
          <span className="story-finale-spark story-finale-spark--two" aria-hidden="true" />
          <span className="story-finale-spark story-finale-spark--three" aria-hidden="true" />
        </button>
      )}

      {stage !== "invitation" && (
        <button
          aria-label={
            prefersReducedMotion
              ? "Continue the flower revelation"
              : autoAdvance
                ? "Pause the flower revelation"
                : "Resume the flower revelation"
          }
          className="story-finale-control"
          onClick={advanceOrToggle}
          type="button"
        >
          {prefersReducedMotion
            ? "Continue"
            : autoAdvance
              ? "Pause reveal"
              : "Continue reveal"}
        </button>
      )}
    </div>
  );
}
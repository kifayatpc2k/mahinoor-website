import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";

import {
  chooseMomentStyle,
  createShuffledMomentCycle,
  findSafeMomentPlacement,
  getMomentSize,
  MAHINOOR_MOMENTS,
  momentGlyph,
  type MahinoorMoment,
  type MomentRect,
  type MomentStyle,
  type MomentZone,
} from "@/lib/mahinoor-moments";

interface MomentCard {
  id: number;
  phrase: MahinoorMoment;
  style: MomentStyle;
  zone: MomentZone;
  left: number;
  top: number;
  width: number;
  height: number;
  phase: "visible" | "exiting";
  holdUntil: number | null;
  removeAt: number | null;
  isPreview: boolean;
  floatDuration: number;
  tilt: number;
  floatX: number;
  floatY: number;
  exitX: number;
  exitY: number;
  exitDuration: number;
}

interface MahinoorMomentsProps {
  isPlaying: boolean;
  hasEnded: boolean;
  playerRef: { readonly current: HTMLElement | null };
}

const CONTROL_SIZE = { width: 140, height: 36 };
const CONTROL_MARGIN = 14;

function randomInteger(minimum: number, maximum: number) {
  return Math.floor(minimum + Math.random() * (maximum - minimum + 1));
}

function viewportSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function rectForCard(card: MomentCard): MomentRect {
  return { x: card.left, y: card.top, width: card.width, height: card.height };
}

function controlRect(viewport: { width: number; height: number }): MomentRect {
  const control = document.querySelector<HTMLElement>(".moment-control");
  const measured = control?.getBoundingClientRect();
  if (measured && measured.width > 0 && measured.height > 0) {
    return { x: measured.left, y: measured.top, width: measured.width, height: measured.height };
  }

  return {
    x: viewport.width - CONTROL_MARGIN - CONTROL_SIZE.width,
    y: CONTROL_MARGIN,
    ...CONTROL_SIZE,
  };
}

export function MahinoorMoments({ isPlaying, hasEnded, playerRef }: MahinoorMomentsProps) {
  const [cards, setCards] = useState<MomentCard[]>([]);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [manuallyStarted, setManuallyStarted] = useState(false);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const cardsRef = useRef<MomentCard[]>([]);
  const phraseQueueRef = useRef<MahinoorMoment[]>([]);
  const previousPhraseRef = useRef<MahinoorMoment | null>(null);
  const previousZoneRef = useRef<MomentZone | undefined>(undefined);
  const nextIdRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const nextSpawnAtRef = useRef(0);
  const pausedAtRef = useRef<number | null>(null);
  const previewCreatedRef = useRef(false);

  const updateCards = useCallback((nextCards: MomentCard[]) => {
    cardsRef.current = nextCards;
    setCards(nextCards);
  }, []);

  const peekNextPhrase = useCallback(() => {
    if (phraseQueueRef.current.length === 0) {
      phraseQueueRef.current = createShuffledMomentCycle(previousPhraseRef.current);
    }
    return phraseQueueRef.current[0] ?? MAHINOOR_MOMENTS[0];
  }, []);

  const consumePhrase = useCallback((phrase: MahinoorMoment) => {
    if (phraseQueueRef.current[0] === phrase) phraseQueueRef.current = phraseQueueRef.current.slice(1);
    previousPhraseRef.current = phrase;
  }, []);

  const makeNextCard = useCallback((
    occupiedCards: MomentCard[],
    now: number,
    isPreview: boolean,
  ): MomentCard | null => {
    const phrase = peekNextPhrase();
    if (occupiedCards.some((card) => card.phrase === phrase)) return null;

    const style = chooseMomentStyle(phrase);
    const viewport = viewportSize();
    const size = getMomentSize(style, phrase, viewport.width);
    const playerRect = playerRef.current?.getBoundingClientRect();
    const player: MomentRect | null = playerRect
      ? { x: playerRect.left, y: playerRect.top, width: playerRect.width, height: playerRect.height }
      : null;
    const occupied = [
      controlRect(viewport),
      ...occupiedCards.map(rectForCard),
    ];
    const placement = findSafeMomentPlacement(
      viewport,
      player,
      size,
      occupied,
      Math.random,
      previousZoneRef.current,
    );
    if (!placement) return null;

    consumePhrase(phrase);
    previousZoneRef.current = placement.zone;
    return {
      ...placement,
      id: nextIdRef.current++,
      phrase,
      style,
      phase: "visible",
      holdUntil: isPreview ? null : now + randomInteger(3000, 4000),
      removeAt: null,
      isPreview,
      floatDuration: randomInteger(8500, 12000) / 1000,
      tilt: randomInteger(-6, 6) / 10,
      floatX: randomInteger(-2, 2),
      floatY: randomInteger(2, 3),
      exitX: randomInteger(-6, 6),
      exitY: randomInteger(-7, 7),
      exitDuration: randomInteger(500, 750),
    };
  }, [consumePhrase, peekNextPhrase, playerRef]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setPrefersReducedMotion(query.matches);
    syncPreference();
    query.addEventListener("change", syncPreference);
    return () => query.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    const reflowCards = () => {
      if (cardsRef.current.length === 0) return;
      const viewport = viewportSize();
      const playerRect = playerRef.current?.getBoundingClientRect();
      const player: MomentRect | null = playerRect
        ? { x: playerRect.left, y: playerRect.top, width: playerRect.width, height: playerRect.height }
        : null;
      const occupied: MomentRect[] = [controlRect(viewport)];
      const nextCards: MomentCard[] = [];

      for (const card of cardsRef.current) {
        const placement = findSafeMomentPlacement(
          viewport,
          player,
          { width: card.width, height: card.height },
          occupied,
          Math.random,
        );
        if (!placement) continue;
        const nextCard = { ...card, ...placement };
        nextCards.push(nextCard);
        occupied.push(rectForCard(nextCard));
      }

      updateCards(nextCards);
      setLayoutVersion((version) => version + 1);
    };

    window.addEventListener("resize", reflowCards);

    return () => {
      window.removeEventListener("resize", reflowCards);
    };
  }, [playerRef, updateCards]);

  useEffect(() => {
    if (hasEnded) {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      nextSpawnAtRef.current = 0;
      pausedAtRef.current = null;
      previewCreatedRef.current = false;
      updateCards(prefersReducedMotion
        ? []
        : cardsRef.current.map((card) => card.phase === "exiting"
          ? card
          : {
              ...card,
              phase: "exiting",
              holdUntil: null,
              removeAt: Date.now() + card.exitDuration,
            }));
      setManuallyPaused(false);
      setManuallyStarted(false);
      return;
    }

    if (isPlaying && prefersReducedMotion && !manuallyStarted && !previewCreatedRef.current) {
      const preview = makeNextCard(cardsRef.current, Date.now(), true);
      if (preview) {
        previewCreatedRef.current = true;
        updateCards([...cardsRef.current, preview]);
      }
    }
  }, [hasEnded, isPlaying, prefersReducedMotion, manuallyStarted, layoutVersion, makeNextCard, updateCards]);

  const sequenceIsActive = isPlaying && !hasEnded && !manuallyPaused && (!prefersReducedMotion || manuallyStarted);

  useEffect(() => {
    if (hasEnded) return;

    if (!sequenceIsActive) {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      if (prefersReducedMotion && cardsRef.current.some((card) => card.phase === "exiting")) {
        updateCards(cardsRef.current.filter((card) => card.phase !== "exiting"));
      }
      if (pausedAtRef.current === null) pausedAtRef.current = Date.now();
      return;
    }

    const now = Date.now();
    if (pausedAtRef.current !== null) {
      const pausedFor = now - pausedAtRef.current;
      nextSpawnAtRef.current += pausedFor;
      updateCards(cardsRef.current.map((card) => ({
        ...card,
        holdUntil: card.holdUntil === null ? null : card.holdUntil + pausedFor,
        removeAt: card.removeAt === null ? null : card.removeAt + pausedFor,
      })));
      pausedAtRef.current = null;
    }

    const startedAt = Date.now();
    updateCards(cardsRef.current.map((card) => card.isPreview
      ? { ...card, isPreview: false, holdUntil: startedAt + randomInteger(3000, 4000) }
      : card));
    if (nextSpawnAtRef.current === 0) nextSpawnAtRef.current = startedAt + randomInteger(4000, 8000);

    let active = true;
    const scheduleAt = (deadline: number) => {
      timerRef.current = window.setTimeout(tick, Math.max(0, deadline - Date.now()));
    };

    const tick = () => {
      if (!active) return;
      const tickTime = Date.now();
      let nextCards: MomentCard[] = [];

      for (const card of cardsRef.current) {
        if (card.phase === "exiting" && card.removeAt !== null && card.removeAt <= tickTime) continue;
        if (card.phase === "visible" && card.holdUntil !== null && card.holdUntil <= tickTime) {
          nextCards.push({ ...card, phase: "exiting", removeAt: tickTime + card.exitDuration });
        } else {
          nextCards.push(card);
        }
      }

      const maxVisible = window.innerWidth <= 600 ? 1 : 2;
      if (tickTime >= nextSpawnAtRef.current) {
        if (nextCards.length < maxVisible) {
          const nextCard = makeNextCard(nextCards, tickTime, false);
          if (nextCard) nextCards.push(nextCard);
        }
        nextSpawnAtRef.current = tickTime + randomInteger(4000, 8000);
      }

      updateCards(nextCards);
      const deadlines = nextCards.flatMap((card) => {
        if (card.phase === "exiting") return card.removeAt === null ? [] : [card.removeAt];
        return card.holdUntil === null ? [] : [card.holdUntil];
      });
      if (nextCards.length < maxVisible) deadlines.push(nextSpawnAtRef.current);
      if (deadlines.length === 0) deadlines.push(tickTime + 8000);
      scheduleAt(Math.min(...deadlines));
    };

    const visibleDeadlines = cardsRef.current.flatMap((card) => {
      if (card.phase === "exiting") return card.removeAt === null ? [] : [card.removeAt];
      return card.holdUntil === null ? [] : [card.holdUntil];
    });
    if (cardsRef.current.length < (window.innerWidth <= 600 ? 1 : 2)) {
      visibleDeadlines.push(nextSpawnAtRef.current);
    }
    if (visibleDeadlines.length === 0) visibleDeadlines.push(nextSpawnAtRef.current);
    scheduleAt(Math.min(...visibleDeadlines));

    return () => {
      active = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [hasEnded, sequenceIsActive, prefersReducedMotion, makeNextCard, updateCards]);

  const canStartManually = prefersReducedMotion && !manuallyStarted;
  const controlVisible = !hasEnded && (isPlaying || cards.length > 0);
  const controlLabel = canStartManually || manuallyPaused ? "Play little moments" : "Pause little moments";
  const layerPaused = !isPlaying || manuallyPaused || canStartManually;

  return (
    <div className="moments-layer" data-paused={layerPaused ? "true" : "false"}>
      {controlVisible && (
        <button
          aria-label={controlLabel}
          className="moment-control"
          onClick={() => {
            if (canStartManually) {
              setManuallyStarted(true);
              setManuallyPaused(false);
            } else {
              setManuallyPaused((paused) => !paused);
            }
          }}
          type="button"
        >
          {canStartManually || manuallyPaused
            ? <Play aria-hidden="true" size={13} />
            : <Pause aria-hidden="true" size={13} />}
          <span>{canStartManually ? "Play moments" : manuallyPaused ? "Resume moments" : "Pause moments"}</span>
        </button>
      )}
      {cards.map((card) => (
        <div
          className="moment-position"
          data-phase={card.phase}
          data-zone={card.zone}
          key={card.id}
          style={{
            left: `${card.left}px`,
            top: `${card.top}px`,
            width: `${card.width}px`,
            "--moment-tilt": `${card.tilt}deg`,
            "--moment-float-x": `${card.floatX}px`,
            "--moment-float-y-start": `${-card.floatY}px`,
            "--moment-float-y-end": `${card.floatY}px`,
            "--moment-float-duration": `${card.floatDuration}s`,
            "--moment-exit-x": `${card.exitX}px`,
            "--moment-exit-y": `${card.exitY}px`,
            "--moment-exit-duration": `${card.exitDuration}ms`,
          } as CSSProperties}
          onAnimationEnd={(event) => {
            if (card.phase !== "exiting" || event.animationName !== "mahinoor-moment-leave") return;
            updateCards(cardsRef.current.filter((current) => current.id !== card.id));
          }}
        >
          <article className={`moment-card moment-card--${card.style}`} role="note" aria-label={card.phrase}>
            {card.style === "bubble" ? (
              <span aria-hidden="true" className="moment-glyph">{momentGlyph(card.phrase)}</span>
            ) : (
              <div className="moment-kicker">
                <span aria-hidden="true" className="moment-glyph">{momentGlyph(card.phrase)}</span>
                <span>{card.style === "paper" ? "A little note" : "A little Mahinoor moment"}</span>
                {card.style === "glass" && <span className="moment-time">just now</span>}
              </div>
            )}
            <p className="moment-phrase">{card.phrase}</p>
          </article>
        </div>
      ))}
    </div>
  );
}
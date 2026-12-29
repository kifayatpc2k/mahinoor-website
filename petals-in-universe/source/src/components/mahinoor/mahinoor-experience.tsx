import { MoreHorizontal, Pause, Play, RotateCcw, SkipBack, SkipForward, Star, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type TransitionEvent } from "react";

import { ExperienceLoadingScreen } from "@/components/experience-loading-screen";
import { MahinoorMoments } from "@/components/mahinoor-moments";
import { SecretInvitation } from "@/components/tideglass/secret-invitation";
import { TideglassPinGate } from "@/components/tideglass/tideglass-pin-gate";
import { activeLyricAt, LYRIC_CUES } from "@/lib/lyrics";
import { createAudioEndedHandler } from "@/lib/song-ending";

import floralSunsetAsset from "@/assets/mahinoor-floral-sunset.png.asset.json";
import audioAsset from "@/assets/mahinoor-audio.m4a.asset.json";
import { publicPath } from "@/lib/public-path";

const floralSunsetUrl = publicPath(floralSunsetAsset.url);
const mahinoorAudioUrl = publicPath(audioAsset.url);

const BACKGROUND_ROWS = [
  ["MAHINOOR", "RAAHATON", "YAADON", "MAHINOOR", "BAARISHON", "RAAHATON"],
  ["MEHFILON", "MUSAFIRON", "SILSILE", "MAHINOOR", "HAAL-E-DIL", "MEHFILON"],
  ["KHWAABON", "INTEZAAR", "MAHINOOR", "BAARISHON", "HAAL-E-DIL", "SILSILE"],
  ["RAAHATON", "MAHINOOR", "MEHFILON", "YAADON", "MUSAFIRON", "INTEZAAR"],
  ["SILSILE", "KHWAABON", "MAHINOOR", "RAAHATON", "BAARISHON", "MEHFILON"],
  ["HAAL-E-DIL", "YAADON", "INTEZAAR", "MAHINOOR", "MUSAFIRON", "KHWAABON"],
];

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

function emphasizeText(text: string, phrase: string) {
  const start = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (start < 0) return text;

  const end = start + phrase.length;
  return (
    <>
      {text.slice(0, start)}
      <strong>{text.slice(start, end)}</strong>
      {text.slice(end)}
    </>
  );
}

type MahinoorExperienceProps = {
  onOpenTideglass: () => void;
};

export function MahinoorExperience({ onOpenTideglass }: MahinoorExperienceProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);
  const songHasEndedRef = useRef(false);
  const invitationShownRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(85.728);
  const [volume, setVolume] = useState(0.72);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [songHasEnded, setSongHasEnded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [invitationVisible, setInvitationVisible] = useState(false);
  const [isPinOpen, setIsPinOpen] = useState(false);
  const audioEndedHandlerRef = useRef<ReturnType<typeof createAudioEndedHandler> | null>(null);
  if (audioEndedHandlerRef.current === null) {
    audioEndedHandlerRef.current = createAudioEndedHandler(() => {
      songHasEndedRef.current = true;
      setIsPlaying(false);
      setSongHasEnded(true);
    });
  }

  const revealInvitationOnce = useCallback(() => {
    if (!songHasEndedRef.current || invitationShownRef.current) return;
    invitationShownRef.current = true;
    setInvitationVisible(true);
  }, []);

  const handleCollapseTransition = useCallback((event: TransitionEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget || event.propertyName !== "max-height") return;
    revealInvitationOnce();
  }, [revealInvitationOnce]);

  useEffect(() => {
    if (!songHasEnded) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      revealInvitationOnce();
    }
  }, [revealInvitationOnce, songHasEnded]);

  useEffect(() => {
    let active = true;
    let removeMetadataListeners = () => {};
    const fallback = window.setTimeout(() => {
      if (active) setIsLoading(false);
    }, 6500);

    const imageReady = new Promise<void>((resolve) => {
      const image = new Image();
      const done = () => resolve();
      image.addEventListener("load", done, { once: true });
      image.addEventListener("error", done, { once: true });
      image.src = floralSunsetUrl;
      void image.decode().catch(() => undefined).then(done);
    });

    const audio = audioRef.current;
    const audioMetadataReady = !audio || audio.readyState > 0
      ? Promise.resolve()
      : new Promise<void>((resolve) => {
          const done = () => {
            audio.removeEventListener("loadedmetadata", done);
            audio.removeEventListener("error", done);
            resolve();
          };
          audio.addEventListener("loadedmetadata", done);
          audio.addEventListener("error", done);
          removeMetadataListeners = () => {
            audio.removeEventListener("loadedmetadata", done);
            audio.removeEventListener("error", done);
          };
        });
    const fontsReady = document.fonts?.ready.then(() => undefined, () => undefined)
      ?? Promise.resolve();

    void Promise.allSettled([imageReady, audioMetadataReady, fontsReady]).then(() => {
      if (!active) return;
      window.clearTimeout(fallback);
      setIsLoading(false);
    });

    return () => {
      active = false;
      window.clearTimeout(fallback);
      removeMetadataListeners();
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = volume;
    const syncClock = () => {
      if (songHasEndedRef.current || audio.ended) {
        setIsPlaying(false);
        return;
      }
      const time = audio.currentTime;
      setCurrentTime(time);
      setIsPlaying(!audio.paused && !audio.ended);
      const matchingIndex = activeLyricAt(time, LYRIC_CUES);
      if (matchingIndex !== undefined) setActiveIndex(matchingIndex);
    };
    const syncDuration = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) setDuration(audio.duration);
    };

    audio.addEventListener("timeupdate", syncClock);
    audio.addEventListener("seeked", syncClock);
    audio.addEventListener("play", syncClock);
    audio.addEventListener("pause", syncClock);
    audio.addEventListener("loadedmetadata", syncDuration);
    audio.addEventListener("durationchange", syncDuration);
    return () => {
      audio.removeEventListener("timeupdate", syncClock);
      audio.removeEventListener("seeked", syncClock);
      audio.removeEventListener("play", syncClock);
      audio.removeEventListener("pause", syncClock);
      audio.removeEventListener("loadedmetadata", syncDuration);
      audio.removeEventListener("durationchange", syncDuration);
    };
  }, [volume]);

  const activeCue = LYRIC_CUES[activeIndex] ?? LYRIC_CUES[0];
  const upcomingCue = LYRIC_CUES[Math.min(activeIndex + 1, LYRIC_CUES.length - 1)] ?? activeCue;
  const activeToken = activeCue?.emphasis.toUpperCase().split(" ")[0] ?? "MAHINOOR";
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || songHasEndedRef.current) return;

    setAudioFailed(false);
    if (audio.paused) {
      try {
        await audio.play();
      } catch {
        setAudioFailed(true);
        setIsPlaying(false);
      }
    } else {
      audio.pause();
    }
  }

  function moveLyric(direction: -1 | 1) {
    const nextIndex = (activeIndex + direction + LYRIC_CUES.length) % LYRIC_CUES.length;
    const cue = LYRIC_CUES[nextIndex];
    if (!cue) return;
    setActiveIndex(nextIndex);
    const audio = audioRef.current;
    if (audio && cue.startTime !== null) audio.currentTime = cue.startTime;
  }

  function restartSong() {
    const audio = audioRef.current;
    if (!audio || songHasEndedRef.current) return;
    audio.pause();
    audio.currentTime = 0;
    setCurrentTime(0);
    setActiveIndex(0);
  }

  function seekTo(value: string) {
    const time = Number(value);
    if (!Number.isFinite(time) || songHasEndedRef.current) return;
    const audio = audioRef.current;
    if (audio) audio.currentTime = time;
    setCurrentTime(time);
    const matchingIndex = activeLyricAt(time, LYRIC_CUES);
    if (matchingIndex !== undefined) setActiveIndex(matchingIndex);
  }

  function setVolumeLevel(value: string) {
    const nextVolume = Number(value);
    if (!Number.isFinite(nextVolume)) return;
    setVolume(nextVolume);
    if (audioRef.current) audioRef.current.volume = nextVolume;
  }

  return (
    <main
      className="music-scene"
      data-loading={isLoading}
      data-song-ended={songHasEnded ? "true" : "false"}
    >
      <div className="visual-backdrop" aria-hidden="true">
        <img
          alt=""
          className="visual-backdrop-image"
          decoding="async"
          data-testid="sunset-background"
          fetchPriority="high"
          height={940}
          src={floralSunsetUrl}
          width={1672}
        />
      </div>
      <div className="kinetic-field" aria-hidden="true" data-testid="kinetic-background">
        {BACKGROUND_ROWS.map((row, rowIndex) => (
          <div className="kinetic-row" key={`row-${rowIndex}`}>
            {[0, 1].map((copy) => (
              <div className="kinetic-copy" key={`copy-${copy}`}>
                {row.map((word, wordIndex) => (
                  <span
                    className={word.includes(activeToken) ? "kinetic-highlight" : undefined}
                    key={`${rowIndex}-${copy}-${wordIndex}`}
                  >
                    {word}
                  </span>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>

      <section className="experience-shell" aria-label={songHasEnded ? "MAHINOOR song experience" : "MAHINOOR song player"}>
        <div className="experience-card" data-ending={songHasEnded ? "true" : "false"} ref={playerRef}>
          <div aria-hidden={songHasEnded} className="card-topline">
            <span>For Mahinoor, with love</span>
            <span className="live-indicator"><span className="live-dot" />Original recording</span>
          </div>

          <header aria-hidden={songHasEnded} className="track-header" inert={songHasEnded}>
            <div className="album-art" aria-hidden="true">
              <img alt="" className="album-art-image" decoding="async" src={floralSunsetUrl} />
            </div>
            <div>
              <h1 className="track-title">MAHINOOR</h1>
              <p className="track-dedication">A song for Mahinoor</p>
            </div>
            <div className="track-actions">
              <button
                aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
                aria-pressed={isFavorite}
                className={`icon-button${isFavorite ? " is-favorite" : ""}`}
                onClick={() => setIsFavorite((value) => !value)}
                type="button"
              >
                <Star aria-hidden="true" fill={isFavorite ? "currentColor" : "none"} size={17} />
              </button>
              <button
                aria-label="Track details"
                aria-expanded={showDetails}
                className="icon-button"
                onClick={() => setShowDetails((value) => !value)}
                type="button"
              >
                <MoreHorizontal aria-hidden="true" size={19} />
              </button>
            </div>
          </header>

          {showDetails && (
            <div aria-hidden={songHasEnded} className="track-details" role="status">
              Original audio · AAC · {formatTime(duration)}
            </div>
          )}

          <section
            aria-atomic="true"
            aria-hidden={songHasEnded}
            aria-label="Synchronized lyrics"
            aria-live="polite"
            className="lyric-zone"
          >
            <p className="lyric-index">{String(activeIndex + 1).padStart(2, "0")} <span>/</span> {String(LYRIC_CUES.length).padStart(2, "0")} <span>·</span> Now in the song</p>
            <p className={`lyric-current lyric-transition-${activeCue?.transition ?? "soft"}`} key={activeIndex}>
              {activeCue ? emphasizeText(activeCue.text, activeCue.emphasis) : ""}
            </p>
            <p className="lyric-upcoming" key={`next-${activeIndex}`}>
              {upcomingCue && activeIndex < LYRIC_CUES.length - 1
                ? emphasizeText(upcomingCue.text, upcomingCue.emphasis)
                : ""}
            </p>
          </section>

          <section
            aria-hidden={songHasEnded}
            aria-label="Playback controls"
            className="playback-panel"
            inert={songHasEnded}
          >
            <div className="progress-line">
              <span>{formatTime(currentTime)}</span>
              <input
                aria-label="Song progress"
                className="progress-input"
                max={duration}
                min={0}
                onChange={(event) => seekTo(event.currentTarget.value)}
                step={0.1}
                style={{ "--progress": `${progress}%` } as CSSProperties}
                type="range"
                value={Math.min(currentTime, duration)}
              />
              <span>{formatTime(duration)}</span>
            </div>

            <div className="transport-row">
              <button aria-label="Restart song" className="control-button is-secondary" onClick={restartSong} type="button">
                <RotateCcw aria-hidden="true" size={16} />
              </button>
              <button aria-label="Previous lyric" className="control-button" onClick={() => moveLyric(-1)} type="button">
                <SkipBack aria-hidden="true" size={19} />
              </button>
              <button aria-label={isPlaying ? "Pause song" : "Play song"} className="control-button play-button" onClick={togglePlayback} type="button">
                {isPlaying ? <Pause aria-hidden="true" fill="currentColor" size={20} /> : <Play aria-hidden="true" fill="currentColor" size={20} />}
              </button>
              <button aria-label="Next lyric" className="control-button" onClick={() => moveLyric(1)} type="button">
                <SkipForward aria-hidden="true" size={19} />
              </button>
              <div className="volume-control">
                <Volume2 aria-hidden="true" size={16} />
                <input
                  aria-label="Volume"
                  className="volume-input"
                  max={1}
                  min={0}
                  onChange={(event) => setVolumeLevel(event.currentTarget.value)}
                  step={0.01}
                  type="range"
                  value={volume}
                />
              </div>
            </div>

            <div className="player-footer">
              <span className="footer-pulse"><span className="footer-pulse-mark" />{audioFailed ? "Audio unavailable" : isPlaying ? "Now playing" : "Ready when you are"}</span>
              <span>MAHINOOR · 01:25</span>
            </div>
          </section>

          <section
            aria-hidden={!songHasEnded}
            aria-label="Dedication for Mahinoor"
            className="ending-dedication"
            data-testid="mahinoor-ending-dedication"
            inert={!songHasEnded}
            onTransitionCancel={handleCollapseTransition}
            onTransitionEnd={handleCollapseTransition}
          >
            <div className="ending-image-frame">
              <img
                alt="Illustration of Mahinoor in a pink hijab holding flowers"
                className="ending-image"
                decoding="async"
                height={940}
                loading="lazy"
                src={floralSunsetUrl}
                width={1672}
              />
            </div>
            <h2 className="ending-title">9 12 25 MAHINOOR</h2>
            <p className="ending-message">"HAMESHA BOHOT KHUSH REHNA JI!"</p>
          </section>
        </div>
        <audio
          className="audio-element"
          data-testid="mahinoor-audio"
          onEnded={(event) => audioEndedHandlerRef.current?.(event.currentTarget)}
          onError={() => setAudioFailed(true)}
          preload="metadata"
          ref={audioRef}
          src={mahinoorAudioUrl}
        />
      </section>
      <MahinoorMoments hasEnded={songHasEnded} isPlaying={isPlaying} playerRef={playerRef} />
      {invitationVisible && (
        <SecretInvitation
          onDismiss={() => setInvitationVisible(false)}
          onOpen={() => setIsPinOpen(true)}
        />
      )}
      {isPinOpen && (
        <TideglassPinGate
          onClose={() => setIsPinOpen(false)}
          onSuccess={onOpenTideglass}
        />
      )}
      <ExperienceLoadingScreen theme="mahinoor" visible={isLoading} />
    </main>
  );
}
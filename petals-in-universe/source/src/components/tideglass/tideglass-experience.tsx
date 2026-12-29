import { useEffect, useState } from "react";

import { ExperienceLoadingScreen } from "@/components/experience-loading-screen";
import { TideglassPinGate } from "@/components/tideglass/tideglass-pin-gate";
import { TIDEGLASS_SESSION_KEY } from "@/config/tideglassAccess";
import { Tideglass } from "@/lib/tideglass/adapters/react/Tideglass.js";
import tideglassOptions from "@/lib/tideglass/tideglass.options.js";

export function TideglassExperience() {
  const [accessResolved, setAccessResolved] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [sceneFailed, setSceneFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let hasUnlock = false;
    try {
      hasUnlock = window.sessionStorage.getItem(TIDEGLASS_SESSION_KEY) === "true";
    } catch {
      hasUnlock = false;
    }
    setUnlocked(hasUnlock);
    setAccessResolved(true);
  }, []);

  if (!accessResolved) {
    return (
      <main className="tideglass-page" data-scene-ready="false">
        <ExperienceLoadingScreen theme="tideglass" visible />
      </main>
    );
  }

  if (!unlocked) {
    return (
      <main className="tideglass-page tideglass-page--pin" data-scene-ready="false">
        <TideglassPinGate standalone onSuccess={() => setUnlocked(true)} />
      </main>
    );
  }

  function retryScene() {
    setSceneFailed(false);
    setSceneReady(false);
    setAttempt((current) => current + 1);
  }

  return (
    <main
      className="tideglass-page"
      data-scene-ready={sceneReady ? "true" : "false"}
      data-testid="tideglass-page"
    >
      <Tideglass
        key={attempt}
        data-tideglass-labels="I|LOVE|YOU"
        aria-hidden="true"
        className="tideglass-page__water"
        onError={() => {
          setSceneFailed(true);
          setSceneReady(false);
        }}
        onReady={() => {
          setSceneFailed(false);
          setSceneReady(true);
        }}
        options={tideglassOptions}
      />
      <div className="tideglass-page__veil" aria-hidden="true" />

      <header className="tideglass-page__header">
        <p className="tideglass-page__wordmark">Mahinoor</p>
        <p className="tideglass-page__edition">A WORLD OF OUR OWN</p>
      </header>

      <section className="tideglass-page__intro" aria-labelledby="tideglass-title">
        <p className="tideglass-page__eyebrow">A LITTLE SOMETHING, JUST FOR YOU</p>
        <h1 id="tideglass-title">
          Among a thousand words,
          <br />
          every one led me to you.
        </h1>
        <p className="tideglass-page__description">
          I searched for the right words to describe a feeling that was always bigger than words
          themselves. And somehow, every sentence found its way back to you.
        </p>
        <a
          className="tideglass-page__invitation"
          href="https://sang-hoon-tere.vercel.app/"
          aria-label="Step into our little world ↗"
        >
          <span className="tideglass-page__invitation-wave" aria-hidden="true">∿</span>
          <span>Step into our little world ↗</span>
        </a>
        <p className="tideglass-page__invitation-caption">A little something awaits you.</p>
      </section>

      <footer className="tideglass-page__footer">
        <span className="tideglass-page__footer-mark" aria-hidden="true" />
        <p>Move across the water or press and drag to part the tide</p>
        <p className="tideglass-page__footer-index">9 12 25</p>
      </footer>

      {sceneFailed && (
        <section className="tideglass-scene-error" role="alert">
          <p>The tide needs another moment to settle.</p>
          <button onClick={retryScene} type="button">Try again</button>
        </section>
      )}
      <ExperienceLoadingScreen theme="tideglass" visible={!sceneReady && !sceneFailed} />
    </main>
  );
}

import { live, useValley } from '../store'
import { playRabbitWhistle, setAmbience } from '../audio/ambience'
import RabbitNavigationOverlay from './RabbitNavigationOverlay'

const STORY_MODE = new URLSearchParams(window.location.search).get('story') === '1'

const Icon = {
  soundOn: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" /></svg>,
  soundOff: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" /><path d="M17 9.5l5 5M22 9.5l-5 5" fill="none" /></svg>,
  full: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" /></svg>,
}

export default function Overlay() {
  const { started, scrolled, focus, sound, rabbitGuidance, rabbitWhistleUsed, set } = useValley()
  const toggleSound = () => { setAmbience(!sound); set({ sound: !sound }) }
  const toggleFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())
  const toggleRabbitGuidance = () => {
    const enabled = !rabbitGuidance
    set({ rabbitGuidance: enabled })
  }
  const whistleForRabbit = () => {
    const sequence = live.rabbitCinematic
    if (rabbitWhistleUsed || sequence.requested || sequence.started) return
    sequence.requested = true
    set({ rabbitWhistleUsed: true })
    if (STORY_MODE && window.parent !== window) {
      window.parent.postMessage({ type: 'story:sfx', cue: 'rabbit-whistle' }, window.location.origin)
    } else {
      playRabbitWhistle()
    }
  }

  return (
    <div className={STORY_MODE ? 'ui story-ui' : 'ui'}>
      {STORY_MODE && (
        <>
          <RabbitNavigationOverlay />
          <div className="rabbit-controls">
            <button
              className="rabbit-find-control"
              type="button"
              aria-label="Find the rabbit"
              aria-pressed={rabbitGuidance}
              onClick={toggleRabbitGuidance}
              data-testid="rabbit-find-control"
            >
              <span className="rabbit-find-title">🐇 FIND THE RABBIT</span>
              <span className="rabbit-find-state">GUIDE {rabbitGuidance ? 'ON' : 'OFF'}</span>
            </button>
            <button
              className="rabbit-whistle-control"
              type="button"
              aria-label="Whistle rabbit"
              title={rabbitWhistleUsed ? 'The rabbit has heard you' : 'Call the rabbit over'}
              disabled={rabbitWhistleUsed}
              onClick={whistleForRabbit}
              data-testid="rabbit-whistle-control"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5h8.2l4.3-3v9l-4.3-3H4z" /><path d="M18.5 9.2a4.2 4.2 0 0 1 0 5.6M20.7 6.8a7.6 7.6 0 0 1 0 10.4" /></svg>
              <span>{rabbitWhistleUsed ? 'WHISTLE SENT' : 'WHISTLE RABBIT'}</span>
            </button>
          </div>
        </>
      )}
      <header className="bar">
        <span className="brand">Where flowers dream<small>Step into a world that blooms with life</small></span>
        <nav>
          {!STORY_MODE && (
            <button className="pill" onClick={toggleSound} aria-pressed={sound} title="Nature sounds">
              {sound ? Icon.soundOn : Icon.soundOff}<span>{sound ? 'Sound on' : 'Sound off'}</span>
            </button>
          )}
          <button className="pill icon" onClick={toggleFull} aria-label="Fullscreen" title="Fullscreen">{Icon.full}</button>
        </nav>
      </header>

      <div className={`scroll-hint ${started && scrolled < 0.02 && !focus ? 'on' : ''}`}>
        <span className="track"><span className="dot" /></span>
        <span>Scroll to wander · tap a flower</span>
      </div>

      <div className="journey" aria-hidden="true"><span style={{ transform: `scaleY(${scrolled})` }} /></div>

      <div className={`focus-card ${focus ? 'on' : ''}`}>
        {focus && (
          <>
            <strong>{focus.name}</strong>
            <em>{focus.latin}</em>
            <button className="pill" onClick={() => set({ focus: null })}>Return to the path</button>
          </>
        )}
      </div>
    </div>
  )
}

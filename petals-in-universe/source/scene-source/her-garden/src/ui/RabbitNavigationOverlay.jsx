import { useEffect, useRef } from 'react'
import { live } from '../store'

function RabbitNavigationOverlay() {
  const markerRef = useRef(null)
  const arrowRef = useRef(null)
  const messageRef = useRef(null)

  useEffect(() => {
    live.rabbitMarkerElement = markerRef.current
    live.rabbitGuideElement = arrowRef.current
    live.rabbitDistanceElement = messageRef.current
    return () => {
      live.rabbitMarkerElement = null
      live.rabbitGuideElement = null
      live.rabbitDistanceElement = null
    }
  }, [])

  return (
    <div className="rabbit-navigation-overlay">
      <div className="rabbit-nav-marker" ref={markerRef} data-visible="false" data-testid="rabbit-world-marker" aria-hidden="true">
        <span className="rabbit-nav-halo" />
        <span className="rabbit-nav-pointer" />
        <svg className="rabbit-nav-bunny" viewBox="0 0 64 72" focusable="false">
          <path d="M22 31C16 20 15 7 20 5c6-2 9 10 10 23 1-13 4-25 10-23 6 2 4 16-2 27 7 2 11 8 11 15 0 4-1 7-4 10l4 9c1 3-1 5-4 5H19c-3 0-5-2-4-5l4-9c-2-3-4-6-4-10 0-7 4-13 11-16Z" />
          <path className="rabbit-nav-face" d="M25 42a2 2 0 1 0 0 .1m14-.1a2 2 0 1 0 0 .1m-8 5 1 1 1-1" />
        </svg>
      </div>
      <div className="story-rabbit-edge-arrow" ref={arrowRef} data-visible="false" data-testid="rabbit-edge-arrow" aria-hidden="true">
        <svg viewBox="0 0 64 64" focusable="false"><path d="M32 3 57 31H42v29H22V31H7z" /></svg>
      </div>
      <div className="rabbit-proximity-message" ref={messageRef} data-visible="false" data-testid="rabbit-proximity-message" role="status" aria-live="polite" />
    </div>
  )
}

export default RabbitNavigationOverlay
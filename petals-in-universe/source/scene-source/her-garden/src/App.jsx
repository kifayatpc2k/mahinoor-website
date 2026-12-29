import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GARDEN_RENDER_CONFIG } from '../../../src/config/gardenRenderConfig'
import World from './World'
import Overlay from './ui/Overlay'
import { REEL, CODE, SCENE_H } from './night/tod'
import { CodeEditor } from './night/CodeEditor'
import { ReelOverlay } from './night/Reel'

// ?q=low | medium | high (default high). Lower it on laptops with integrated graphics.
const quality = new URLSearchParams(window.location.search).get('q') || 'high'
const STORY_MODE = new URLSearchParams(window.location.search).get('story') === '1'
const SHOW_STATS = new URLSearchParams(window.location.search).has('stats')

function PerformanceReadout({ target }) {
  const { gl, scene, camera } = useThree()
  const sample = useRef({ elapsedMs: 0, frameMs: 0, worstMs: 0, frames: 0, drawCalls: 0 })

  useEffect(() => {
    window.__three = { gl, scene, camera }
    return () => { if (window.__three?.gl === gl) delete window.__three }
  }, [camera, gl, scene])

  useEffect(() => {
    const previousAutoReset = gl.info.autoReset
    gl.info.autoReset = false
    return () => { gl.info.autoReset = previousAutoReset }
  }, [gl])

  useFrame((_, delta) => {
    const values = sample.current
    const frameMs = Math.max(0, delta) * 1000
    values.elapsedMs += frameMs
    values.frameMs += frameMs
    values.frames += 1
    values.worstMs = Math.max(values.worstMs, frameMs)
    values.drawCalls += gl.info.render.calls
    gl.info.reset()

    if (values.elapsedMs < 750 || !target.current) return
    const averageFrame = (values.frameMs / Math.max(values.frames, 1)).toFixed(1)
    const averageCalls = Math.round(values.drawCalls / Math.max(values.frames, 1))
    target.current.textContent = `Garden performance · ${averageFrame} ms/frame · worst ${values.worstMs.toFixed(0)} ms · ${averageCalls} draw calls`
    sample.current = { elapsedMs: 0, frameMs: 0, worstMs: 0, frames: 0, drawCalls: 0 }
  })

  return null
}

function StoryReady() {
  const sent = useRef(false)
  useFrame(() => {
    if (!STORY_MODE || sent.current) return
    sent.current = true
    window.requestAnimationFrame(() => {
      document.querySelector('[data-scene-wrapper]')?.setAttribute('data-scene-ready', 'true')
      if (window.parent === window) return
      window.parent.postMessage({ type: 'story:garden-ready' }, window.location.origin)
    })
  })
  return null
}

export default function App() {
  const statsElement = useRef(null)

  return (
    <>
      <div data-scene-wrapper style={CODE ? { position: 'fixed', left: 0, top: 0, width: '100%', height: SCENE_H } : { position: 'fixed', inset: 0 }}>
      <Canvas
        frameloop={REEL ? 'never' : 'always'}
        shadows
        dpr={STORY_MODE ? GARDEN_RENDER_CONFIG.pixelRatio.story : [1, quality === 'low' ? GARDEN_RENDER_CONFIG.pixelRatio.low : GARDEN_RENDER_CONFIG.pixelRatio.max]}
        gl={{ preserveDrawingBuffer: REEL, antialias: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: CODE ? 48 : 55, ...GARDEN_RENDER_CONFIG.camera, position: [26, 46, 118] }}
      >
        <World quality={quality} />
        <StoryReady />
        {SHOW_STATS && <PerformanceReadout target={statsElement} />}
      </Canvas>
      </div>
      {SHOW_STATS && <div ref={statsElement} data-testid="performance-readout" style={{ position: 'fixed', zIndex: 50, right: 12, bottom: 12, padding: '8px 10px', borderRadius: 6, color: '#fff', background: 'rgba(12, 18, 24, 0.82)', font: '12px ui-monospace, SFMono-Regular, Menlo, monospace', pointerEvents: 'none' }}>Gathering Garden performance…</div>}
      {CODE && <><style>{'html,body,#root{background:#000 !important}'}</style><CodeEditor /></>}
      {REEL ? <ReelOverlay /> : <Overlay />}
    </>
  )
}

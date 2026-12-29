import { create } from 'zustand'

// tiny shared state for UI <-> 3D. Per-frame values live in refs/uniforms, never here.
export const useValley = create((set) => ({
  started: false,      // intro flight finished
  scrolled: 0,         // 0..1 journey progress (coarse, for the UI)
  focus: null,         // { name, latin, position } while exploring a flower
  sound: false,
  rabbitGuidance: true,
  rabbitWhistleUsed: false,
  set: (p) => set(p),
}))

// per-frame shared values (no React re-renders)
export const live = {
  time: 0,
  rabbitNear: false,
  rabbitCinematic: {
    requested: false,
    started: false,
    startedAt: 0,
    approachSeconds: 4,
    stage: 'locating',
    stageElapsed: 0,
    stageProgress: 0,
    promptSent: false,
    finalApproachDecided: false,
    finalApproachSeconds: 0,
  },
  rabbitWorldPosition: { x: 0, y: 0, z: 0 },
  pointer: { x: 0, y: -100, z: 0, active: 0 },
  flowerHeads: [],     // [{ x, y, z, type, scale }] — butterflies land on these, clicks pick them
  headSets: {},        // flowerHeads is the union of these (3D flowers + photo flowers)
  rabbitGuideElement: null,
  rabbitMarkerElement: null,
  rabbitDistanceElement: null,
}
export function setHeads(key, list) {
  live.headSets[key] = list
  live.flowerHeads = Object.values(live.headSets).flat()
}

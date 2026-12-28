import { Fragment, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, rng, PATH } from '../world/terrain'
import { live } from '../store'
import {
  FORMATION_DEPTH_LAYER_COUNT,
  FORMATION_MASK_SPACING_PX,
  FORMATION_PHRASE,
  FORMATION_VERTICAL_OFFSET_RATIO,
  sampleFilledGlyphMask,
} from '../../../../src/config/butterflyTypography'

const STORY_MODE = new URLSearchParams(window.location.search).get('story') === '1'

// CPU copy of the GPU wind (shaders/wind.js) so a landed butterfly rides its swaying flower
export function windJS(x, z, k, flex, t) {
  const g = 0.6 + 0.4 * Math.sin(t * 0.21 + x * 0.013) + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.37 - x * 0.05 - z * 0.035), 6)
  const w = Math.sin(t * 1.3 + x * 0.35 + z * 0.21) * 0.6 + Math.sin(t * 2.3 + x * 0.9 - z * 0.6) * 0.25 + Math.sin(t * 0.7 - z * 0.12) * 0.5
  const s = Math.sin(t * 1.9 + x * 1.7) * 0.18
  const m = (w * 0.55 + 0.45) * g
  return [(0.85 * m - 0.3 * s) * flex * k * k, (0.35 * m + 0.8 * s) * flex * k * k]
}

const PATTERNS = [
  { base: '#f7d21e', edge: '#7a5a08', spots: '#fff6b0', vein: '#a07a10' }, // yellow
  { base: '#f28a1c', edge: '#1a1208', spots: '#ffffff', vein: '#2a1a08' }, // orange
  { base: '#3f8cf0', edge: '#0d1a3a', spots: '#bfe0ff', vein: '#173a7a' }, // blue
  { base: '#f6f2ea', edge: '#3a3a3a', spots: '#222222', vein: '#9a9a9a' }, // white
  { base: '#f58cc0', edge: '#5a1a3a', spots: '#ffe0f0', vein: '#8a2a5a' }, // pink
  { base: '#a86ae0', edge: '#2a1040', spots: '#f0d8ff', vein: '#4a2a7a' }, // violet
]

function wingTexture(p) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  // one wing (pair of lobes) drawn on the right side; the body edge is x = 0
  const shape = new Path2D()
  shape.moveTo(4, 64)
  shape.bezierCurveTo(30, 0, 120, -6, 122, 30)
  shape.bezierCurveTo(124, 52, 80, 62, 70, 66)
  shape.bezierCurveTo(108, 78, 104, 122, 70, 124)
  shape.bezierCurveTo(40, 126, 18, 92, 4, 66)
  shape.closePath()
  g.save()
  g.clip(shape)
  const grd = g.createRadialGradient(10, 64, 4, 10, 64, 130)
  grd.addColorStop(0, p.vein)
  grd.addColorStop(0.25, p.base)
  grd.addColorStop(0.8, p.base)
  grd.addColorStop(1, p.edge)
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  g.strokeStyle = p.vein
  g.lineWidth = 2
  for (let i = 0; i < 7; i++) {
    g.beginPath()
    g.moveTo(6, 64)
    const a = -1.2 + i * 0.4
    g.quadraticCurveTo(50 + Math.cos(a) * 20, 64 + Math.sin(a) * 30, 6 + Math.cos(a) * 120, 64 + Math.sin(a) * 70)
    g.stroke()
  }
  g.lineWidth = 9
  g.strokeStyle = p.edge
  g.stroke(shape)
  g.fillStyle = p.spots
  for (const [x, y, r] of [[104, 26, 5], [92, 16, 4], [112, 40, 4], [80, 108, 5], [94, 98, 3]]) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  g.restore()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function wingGeometry() {
  const geometry = new THREE.PlaneGeometry(1, 1)
  geometry.translate(0.5, 0, 0)
  geometry.rotateX(Math.PI / 2)
  return geometry
}

function wingMaterial(texture) {
  return new THREE.MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: '#ffffff',
    emissiveIntensity: 0.45,
    transparent: true,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.6,
  })
}

const FORMATION_FONT_SIZE = 300
const FORMATION_GLYPH_COUNT = Array.from(FORMATION_PHRASE).filter((character) => character !== ' ').length

function samplePhrasePoints() {
  const canvas = document.createElement('canvas')
  canvas.width = 3200
  canvas.height = 520
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return []

  context.font = `900 ${FORMATION_FONT_SIZE}px Arial, sans-serif`
  context.textBaseline = 'alphabetic'
  context.fillStyle = '#ffffff'
  const glyphs = []
  let totalWidth = 0
  for (const character of FORMATION_PHRASE) {
    if (character === ' ') {
      totalWidth += FORMATION_FONT_SIZE * 0.46
      continue
    }
    const width = context.measureText(character).width
    glyphs.push({ character, start: totalWidth, width })
    totalWidth += width + FORMATION_FONT_SIZE * 0.035
  }
  if (glyphs.length === 0 || totalWidth <= 0 || totalWidth >= canvas.width) return []

  const left = (canvas.width - totalWidth) / 2
  const baseline = 410
  const maskTop = 42
  const maskHeight = 440
  let cursor = left
  for (const character of FORMATION_PHRASE) {
    if (character === ' ') {
      cursor += FORMATION_FONT_SIZE * 0.46
      continue
    }
    context.fillText(character, cursor, baseline)
    const glyph = glyphs.find((entry) => entry.character === character && entry.start === cursor - left)
    cursor += (glyph?.width ?? context.measureText(character).width) + FORMATION_FONT_SIZE * 0.035
  }

  const glyphPositions = []
  cursor = left
  for (const character of FORMATION_PHRASE) {
    if (character === ' ') {
      cursor += FORMATION_FONT_SIZE * 0.46
      continue
    }
    const glyph = glyphs.find((entry) => entry.start === cursor - left)
    const glyphWidth = glyph?.width ?? context.measureText(character).width
    glyphPositions.push({ x: cursor, width: glyphWidth })
    cursor += glyphWidth + FORMATION_FONT_SIZE * 0.035
  }

  const points = []
  glyphPositions.forEach((glyph, glyphIndex) => {
    const cropX = Math.max(0, Math.floor(glyph.x - 3))
    const cropWidth = Math.min(canvas.width - cropX, Math.ceil(glyph.width + 6))
    const mask = context.getImageData(cropX, maskTop, cropWidth, maskHeight)

    for (let depthLayer = 0; depthLayer < FORMATION_DEPTH_LAYER_COUNT; depthLayer += 1) {
      const samples = sampleFilledGlyphMask(mask.data, mask.width, mask.height, {
        spacing: FORMATION_MASK_SPACING_PX,
        phaseX: depthLayer / FORMATION_DEPTH_LAYER_COUNT,
        phaseY: (depthLayer * 0.37) % 1,
        seed: glyphIndex * 131 + depthLayer * 197 + 1,
      })

      for (const sample of samples) {
        const pixelX = cropX + sample.x
        const pixelY = maskTop + sample.y
        points.push({
          x: (pixelX - canvas.width / 2) / totalWidth,
          y: (baseline - pixelY - FORMATION_FONT_SIZE * 0.43) / FORMATION_FONT_SIZE,
          glyphIndex,
          depthLayer,
        })
      }
    }
  })

  return points
}

const clamp01 = (value) => Math.max(0, Math.min(1, value))
const smoothStep = (value) => value * value * (3 - 2 * value)

function createFormationStates(points) {
  return points.map((point, index) => {
    const random = rng(991 + index * 73)
    return {
      random,
      pattern: [1, 2, 4, 5, 1, 2, 4, 5][index % 8] ?? 0,
      phase: random() * Math.PI * 2,
      frequency: 7.8 + random() * 4.7,
      size: 0.19 + random() * 0.055,
      normalizedX: point.x,
      normalizedY: point.y,
      glyphIndex: point.glyphIndex,
      depthLayer: point.depthLayer,
      instanceIndex: 0,
      start: new THREE.Vector3(),
      staging: new THREE.Vector3(),
      target: new THREE.Vector3(),
      position: new THREE.Vector3(),
      previous: new THREE.Vector3(),
    }
  })
}

function composeWingMatrix(root, wing, left, angle) {
  wing.position.set(0, 0, 0)
  wing.rotation.set(0, 0, left ? angle : -angle)
  wing.scale.set(left ? 0.5 : -0.5, 1, 0.5)
  wing.updateMatrix()
  return wing.matrix
}

export function StoryButterflyFormation() {
  const { camera, size } = useThree()
  const rootRef = useRef()
  const bodyRef = useRef()
  const antennaRef = useRef()
  const leftWingRefs = useRef([])
  const rightWingRefs = useRef([])
  const wingObject = useMemo(() => new THREE.Object3D(), [])
  const rootObject = useMemo(() => new THREE.Object3D(), [])
  const wingRootObject = useMemo(() => new THREE.Object3D(), [])
  const antennaObject = useMemo(() => new THREE.Object3D(), [])
  const leftAntennaMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rightAntennaMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rootMatrix = useMemo(() => new THREE.Matrix4(), [])
  const wingRootMatrix = useMemo(() => new THREE.Matrix4(), [])
  const leftMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rightMatrix = useMemo(() => new THREE.Matrix4(), [])
  const pointMask = useMemo(() => samplePhrasePoints(), [])
  const butterflies = useMemo(() => createFormationStates(pointMask), [pointMask])
  const groups = useMemo(() => {
    const result = Array.from({ length: PATTERNS.length }, () => [])
    butterflies.forEach((butterfly, index) => {
      const group = result[butterfly.pattern]
      if (!group) return
      butterfly.instanceIndex = group.length
      group.push(index)
    })
    return result
  }, [butterflies])
  const wingGeo = useMemo(() => wingGeometry(), [])
  const textures = useMemo(() => PATTERNS.map((pattern) => wingTexture(pattern)), [])
  const materials = useMemo(() => textures.map((texture) => wingMaterial(texture)), [textures])
  const bodyGeo = useMemo(() => new THREE.CapsuleGeometry(0.035, 0.32, 2, 6), [])
  const antennaGeo = useMemo(() => new THREE.CylinderGeometry(0.004, 0.004, 0.22, 3), [])
  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.8 }), [])
  const antennaMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1a1410' }), [])
  const anchor = useMemo(() => ({
    initialized: false,
    center: new THREE.Vector3(),
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    up: new THREE.Vector3(),
    viewWidth: 0,
    viewHeight: 0,
    depth: 22,
    messengerStart: new THREE.Vector3(),
    messengerEnd: new THREE.Vector3(),
    messengerControlOne: new THREE.Vector3(),
    messengerControlTwo: new THREE.Vector3(),
    messengerA: new THREE.Vector3(),
    messengerB: new THREE.Vector3(),
  }), [])
  const messengerIndex = Math.floor(butterflies.length * 0.82)

  useEffect(() => () => {
    wingGeo.dispose()
    bodyGeo.dispose()
    antennaGeo.dispose()
    bodyMaterial.dispose()
    antennaMaterial.dispose()
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
  }, [antennaGeo, antennaMaterial, bodyGeo, bodyMaterial, materials, textures, wingGeo])

  useFrame(() => {
    const sequence = live.rabbitCinematic
    const stage = sequence.stage
    const isActive = sequence.started && stage !== 'locating' && stage !== 'rabbit-notices' && stage !== 'rabbit-approaches' && stage !== 'rabbit-settles'
    const group = rootRef.current
    if (group) group.visible = isActive
    if (!isActive) return

    if (!anchor.initialized && stage === 'butterflies-emerge') {
      camera.updateMatrixWorld(true)
      camera.getWorldDirection(anchor.forward).normalize()
      anchor.right.crossVectors(anchor.forward, camera.up).normalize()
      anchor.up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize()
      anchor.depth = 22
      const fov = camera instanceof THREE.PerspectiveCamera ? camera.fov : 55
      anchor.viewWidth = 2 * Math.tan((fov * Math.PI) / 360) * anchor.depth * (size.width / Math.max(size.height, 1)) * 0.82
      anchor.viewHeight = anchor.viewWidth * 0.28
      anchor.center.copy(camera.position).addScaledVector(anchor.forward, anchor.depth).addScaledVector(anchor.up, 4.1)
      const verticalOffset = anchor.viewHeight * FORMATION_VERTICAL_OFFSET_RATIO
      anchor.center.y += verticalOffset
      anchor.initialized = true
      for (const [index, butterfly] of butterflies.entries()) {
        const originKind = index % 3
        let startX
        let startZ
        let startHeight
        if (originKind === 0) {
          const angle = butterfly.random() * Math.PI * 2
          const radius = 4 + butterfly.random() * 8
          startX = camera.position.x + Math.cos(angle) * radius
          startZ = camera.position.z + Math.sin(angle) * radius
          startHeight = heightAt(startX, startZ) + 0.55 + butterfly.random() * 1.2
        } else if (originKind === 1) {
          const side = index % 2 === 0 ? -1 : 1
          const depth = 11 + butterfly.random() * 3
          const offset = side * anchor.viewWidth * (0.62 + butterfly.random() * 0.16)
          startX = camera.position.x + anchor.forward.x * depth + anchor.right.x * offset
          startZ = camera.position.z + anchor.forward.z * depth + anchor.right.z * offset
          startHeight = heightAt(startX, startZ) + 1.7 + butterfly.random() * 1.4
        } else {
          const depth = anchor.depth + 5 + butterfly.random() * 4
          const offset = (butterfly.random() - 0.5) * anchor.viewWidth * 0.72
          startX = camera.position.x + anchor.forward.x * depth + anchor.right.x * offset
          startZ = camera.position.z + anchor.forward.z * depth + anchor.right.z * offset
          startHeight = heightAt(startX, startZ) + 0.8 + butterfly.random() * 1.5
        }
        butterfly.start.set(startX, startHeight, startZ)
        butterfly.position.copy(butterfly.start)
        butterfly.previous.copy(butterfly.start)
        const centeredLayer = butterfly.depthLayer - (FORMATION_DEPTH_LAYER_COUNT - 1) / 2
        butterfly.target.copy(anchor.center)
          .addScaledVector(anchor.right, butterfly.normalizedX * anchor.viewWidth)
          .addScaledVector(anchor.up, butterfly.normalizedY * anchor.viewHeight)
          .addScaledVector(anchor.forward, centeredLayer * 0.18)
        butterfly.staging.copy(butterfly.start).lerp(butterfly.target, 0.58)
          .addScaledVector(anchor.up, 1.2 + butterfly.random() * 0.8)
          .addScaledVector(anchor.right, (butterfly.random() - 0.5) * 1.1)
        if (index === messengerIndex) anchor.messengerStart.copy(butterfly.target)
      }
      const wrapper = document.querySelector('[data-scene-wrapper]')
      wrapper?.setAttribute('data-butterfly-formation', FORMATION_PHRASE)
      wrapper?.setAttribute('data-butterfly-count', String(butterflies.length))
      wrapper?.setAttribute('data-butterfly-depth-layers', String(FORMATION_DEPTH_LAYER_COUNT))
      wrapper?.setAttribute('data-butterfly-vertical-offset', verticalOffset.toFixed(3))
    }

    if (!anchor.initialized) return
    const progress = sequence.stageProgress
    const activeAntenna = antennaRef.current
    const activeBody = bodyRef.current
    if (!activeAntenna || !activeBody) return

    for (const butterfly of butterflies) butterfly.previous.copy(butterfly.position)

    const messengerInFlight = stage === 'messenger-butterfly-approaches'
    if (messengerInFlight) {
      const messenger = butterflies[messengerIndex]
      if (messenger) {
        camera.getWorldDirection(anchor.forward).normalize()
        anchor.right.crossVectors(anchor.forward, camera.up).normalize()
        anchor.up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize()
        const rabbit = live.rabbitWorldPosition
        anchor.messengerEnd.set(rabbit.x, rabbit.y + 0.42, rabbit.z)
          .addScaledVector(anchor.right, 0.32)
        anchor.messengerControlOne.copy(anchor.messengerStart).lerp(anchor.messengerEnd, 0.28)
          .addScaledVector(anchor.up, 3.8)
          .addScaledVector(anchor.right, -0.8)
        anchor.messengerControlTwo.copy(anchor.messengerStart).lerp(anchor.messengerEnd, 0.78)
          .addScaledVector(anchor.up, 1.8)
          .addScaledVector(anchor.right, 0.45)
        const flight = smoothStep(clamp01(progress / 0.78))
        const inverse = 1 - flight
        anchor.messengerA.copy(anchor.messengerStart).multiplyScalar(inverse ** 3)
          .addScaledVector(anchor.messengerControlOne, 3 * inverse ** 2 * flight)
          .addScaledVector(anchor.messengerControlTwo, 3 * inverse * flight ** 2)
          .addScaledVector(anchor.messengerEnd, flight ** 3)
        messenger.position.copy(anchor.messengerA)
      }
    } else if (stage === 'rabbit-final-approaches' || stage === 'rabbit-presents-letter' || stage === 'letter-prompt') {
      const messenger = butterflies[messengerIndex]
      if (messenger) {
        camera.getWorldDirection(anchor.forward).normalize()
        anchor.right.crossVectors(anchor.forward, camera.up).normalize()
        anchor.up.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize()
        const rabbit = live.rabbitWorldPosition
        anchor.messengerEnd.set(rabbit.x, rabbit.y + 0.42, rabbit.z)
          .addScaledVector(anchor.right, 0.32)
        messenger.position.copy(anchor.messengerEnd)
          .addScaledVector(anchor.up, Math.sin(live.time * 2.1 + messenger.phase) * 0.035)
      }
    }

    for (const [index, butterfly] of butterflies.entries()) {
      if (stage === 'butterflies-emerge') {
        const delay = (index % 9) * 0.045
        const local = smoothStep(clamp01((progress - delay) / (1 - delay)))
        butterfly.position.copy(butterfly.start).lerp(butterfly.staging, local)
        butterfly.position.addScaledVector(anchor.up, Math.sin(local * Math.PI) * (0.25 + (index % 4) * 0.09))
      } else if (stage === 'butterflies-form-text') {
        const characterDelay = (butterfly.glyphIndex / Math.max(FORMATION_GLYPH_COUNT - 1, 1)) * 0.7
        const butterflyDelay = (index % 7) * 0.012
        const delay = Math.min(0.82, characterDelay + butterflyDelay)
        const local = smoothStep(clamp01((progress - delay) / (1 - delay)))
        butterfly.position.copy(butterfly.staging).lerp(butterfly.target, local)
        butterfly.position.addScaledVector(anchor.up, Math.sin(live.time * 2.2 + butterfly.phase) * 0.035)
      } else if (stage !== 'messenger-butterfly-approaches' && stage !== 'rabbit-final-approaches' && stage !== 'rabbit-presents-letter' && stage !== 'letter-prompt') {
        butterfly.position.copy(butterfly.target)
          .addScaledVector(anchor.up, Math.sin(live.time * 2.1 + butterfly.phase) * 0.035)
          .addScaledVector(anchor.right, Math.sin(live.time * 1.5 + butterfly.phase * 0.7) * 0.018)
      }

      const dx = butterfly.position.x - butterfly.previous.x
      const dy = butterfly.position.y - butterfly.previous.y
      const dz = butterfly.position.z - butterfly.previous.z
      const speed = Math.hypot(dx, dy, dz)
      const yaw = speed > 0.001 ? Math.atan2(dx, dz) : Math.sin(live.time * 0.2 + butterfly.phase) * 0.08
      const flap = 0.25 + 1.05 * (0.5 + 0.5 * Math.sin(live.time * butterfly.frequency + butterfly.phase))
      const waveRoll = Math.sin(live.time * 0.65 + butterfly.phase) * 0.08
      let scale = butterfly.size

      if (index === messengerIndex && !messengerInFlight && (stage === 'rabbit-final-approaches' || stage === 'rabbit-presents-letter' || stage === 'letter-prompt')) {
        scale = butterfly.size * 0.82
      }
      rootObject.position.copy(butterfly.position)
      rootObject.rotation.set(-dy * 0.22, yaw, waveRoll, 'YXZ')
      rootObject.scale.setScalar(scale)
      rootObject.updateMatrix()
      rootMatrix.copy(rootObject.matrix)
      activeBody.setMatrixAt(index, rootMatrix)

      wingRootObject.position.copy(butterfly.position)
      wingRootObject.rotation.set(
        -Math.PI / 2,
        Math.atan2(camera.position.x - butterfly.position.x, camera.position.z - butterfly.position.z),
        waveRoll,
      )
      wingRootObject.scale.setScalar(scale)
      wingRootObject.updateMatrix()
      wingRootMatrix.copy(wingRootObject.matrix)

      const leftLocal = composeWingMatrix(wingRootObject, wingObject, true, flap)
      leftMatrix.multiplyMatrices(wingRootMatrix, leftLocal)
      const rightLocal = composeWingMatrix(wingRootObject, wingObject, false, flap)
      rightMatrix.multiplyMatrices(wingRootMatrix, rightLocal)

      leftWingRefs.current[butterfly.pattern]?.setMatrixAt(butterfly.instanceIndex, leftMatrix)
      rightWingRefs.current[butterfly.pattern]?.setMatrixAt(butterfly.instanceIndex, rightMatrix)

      for (const side of [-1, 1]) {
        antennaObject.position.set(side * 0.03, 0.05, 0.2)
        antennaObject.rotation.set(-0.9, 0, side * 0.35)
        antennaObject.scale.setScalar(1)
        antennaObject.updateMatrix()
        const destination = side === -1 ? leftAntennaMatrix : rightAntennaMatrix
        destination.multiplyMatrices(rootMatrix, antennaObject.matrix)
        activeAntenna.setMatrixAt(index * 2 + (side === 1 ? 1 : 0), destination)
      }
    }

    for (let patternIndex = 0; patternIndex < groups.length; patternIndex += 1) {
      if (leftWingRefs.current[patternIndex]) leftWingRefs.current[patternIndex].instanceMatrix.needsUpdate = true
      if (rightWingRefs.current[patternIndex]) rightWingRefs.current[patternIndex].instanceMatrix.needsUpdate = true
    }
    activeBody.instanceMatrix.needsUpdate = true
    activeAntenna.instanceMatrix.needsUpdate = true

    if ((stage === 'butterflies-form-text' && progress >= 0.98) || stage === 'formation-hold') {
      document.querySelector('[data-scene-wrapper]')?.setAttribute('data-formation-readable', 'true')
    }
  })

  return (
    <group ref={rootRef} visible={false}>
      {groups.map((indices, patternIndex) => indices.length > 0 && (
        <Fragment key={`formation-pattern-${patternIndex}`}>
          <instancedMesh
            ref={(mesh) => { leftWingRefs.current[patternIndex] = mesh }}
            args={[wingGeo, materials[patternIndex], indices.length]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={(mesh) => { rightWingRefs.current[patternIndex] = mesh }}
            args={[wingGeo, materials[patternIndex], indices.length]}
            frustumCulled={false}
          />
        </Fragment>
      ))}
      <instancedMesh ref={bodyRef} args={[bodyGeo, bodyMaterial, butterflies.length]} frustumCulled={false} />
      <instancedMesh ref={antennaRef} args={[antennaGeo, antennaMaterial, butterflies.length * 2]} frustumCulled={false} />
    </group>
  )
}

function createNaturalButterfly(seed, home) {
  const R = rng(seed * 13 + 1)
  const start = PATH.getPointAt(home)
  return {
    R,
    state: 'fly',
    timer: 4 + R() * 8,
    pos: new THREE.Vector3(start.x + (R() - 0.5) * 10, heightAt(start.x, start.z) + 1.5, start.z + (R() - 0.5) * 10),
    renderPosition: new THREE.Vector3(),
    vel: new THREE.Vector3(R() - 0.5, 0, R() - 0.5),
    target: new THREE.Vector3(),
    flower: null,
    phase: R() * 10,
    speed: 0.7 + R() * 0.6,
    freq: 8 + R() * 5,
    size: 0.11 + R() * 0.06,
    home,
    pattern: seed % PATTERNS.length,
    instanceIndex: 0,
    wingAngle: 0,
    landYaw: 0,
  }
}

function chooseNaturalButterflyWander(butterfly, camera, temporary) {
  const center = camera.position
  if (!STORY_MODE && butterfly.R() < 0.18) {
    const forward = temporary.set(0, 0, -1).applyQuaternion(camera.quaternion)
    butterfly.target.set(
      center.x + forward.x * 1.4 + (butterfly.R() - 0.5) * 0.8,
      center.y + (butterfly.R() - 0.5) * 0.3,
      center.z + forward.z * 1.4 + (butterfly.R() - 0.5) * 0.8,
    )
    return
  }
  const angle = butterfly.R() * Math.PI * 2
  const distance = STORY_MODE ? 3.8 + butterfly.R() * 8 : 2 + butterfly.R() * 10
  const x = center.x + Math.cos(angle) * distance
  const z = center.z - 3 + Math.sin(angle) * distance
  butterfly.target.set(x, heightAt(x, z) + 0.7 + butterfly.R() * 1.1, z)
}

export default function Butterflies({ count = 22 }) {
  const { camera } = useThree()
  const butterflies = useMemo(
    () => Array.from({ length: count }, (_, index) => createNaturalButterfly(index + 1, (index + 0.5) / count)),
    [count],
  )
  const patternGroups = useMemo(() => {
    const groups = Array.from({ length: PATTERNS.length }, () => [])
    butterflies.forEach((butterfly, index) => {
      const group = groups[butterfly.pattern]
      if (!group) return
      butterfly.instanceIndex = group.length
      group.push(index)
    })
    return groups
  }, [butterflies])
  const wingGeo = useMemo(() => wingGeometry(), [])
  const textures = useMemo(() => PATTERNS.map((pattern) => wingTexture(pattern)), [])
  const wingMaterials = useMemo(() => textures.map((texture) => wingMaterial(texture)), [textures])
  const bodyGeo = useMemo(() => new THREE.CapsuleGeometry(0.035, 0.32, 4, 8), [])
  const antennaGeo = useMemo(() => new THREE.CylinderGeometry(0.004, 0.004, 0.22, 3), [])
  const bodyMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2018', roughness: 0.8 }), [])
  const antennaMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1a1410' }), [])
  const leftWingRefs = useRef([])
  const rightWingRefs = useRef([])
  const bodyRef = useRef()
  const antennaRef = useRef()
  const temporary = useMemo(() => new THREE.Vector3(), [])
  const rootObject = useMemo(() => new THREE.Object3D(), [])
  const wingObject = useMemo(() => new THREE.Object3D(), [])
  const bodyObject = useMemo(() => new THREE.Object3D(), [])
  const antennaObject = useMemo(() => new THREE.Object3D(), [])
  const rootMatrix = useMemo(() => new THREE.Matrix4(), [])
  const bodyMatrix = useMemo(() => new THREE.Matrix4(), [])
  const leftWingMatrix = useMemo(() => new THREE.Matrix4(), [])
  const rightWingMatrix = useMemo(() => new THREE.Matrix4(), [])
  const antennaMatrix = useMemo(() => new THREE.Matrix4(), [])

  useEffect(() => () => {
    wingGeo.dispose()
    bodyGeo.dispose()
    antennaGeo.dispose()
    bodyMaterial.dispose()
    antennaMaterial.dispose()
    wingMaterials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
  }, [antennaGeo, antennaMaterial, bodyGeo, bodyMaterial, textures, wingGeo, wingMaterials])

  useFrame((_, deltaRaw) => {
    const dt = Math.min(deltaRaw, 0.05)
    const t = live.time

    for (const [index, butterfly] of butterflies.entries()) {
      butterfly.timer -= dt
      if (butterfly.state === 'fly' || butterfly.state === 'approach') {
        if (Math.hypot(butterfly.pos.x - camera.position.x, butterfly.pos.z - camera.position.z) > 22) {
          const forward = temporary.set(0, 0, -1).applyQuaternion(camera.quaternion).setY(0).normalize()
          const angle = (butterfly.R() - 0.5) * 1.6
          const distance = 8 + butterfly.R() * 10
          const x = camera.position.x + (forward.x * Math.cos(angle) - forward.z * Math.sin(angle)) * distance
          const z = camera.position.z + (forward.z * Math.cos(angle) + forward.x * Math.sin(angle)) * distance
          butterfly.pos.set(x, heightAt(x, z) + 0.8 + butterfly.R() * 0.9, z)
          butterfly.state = 'fly'
          chooseNaturalButterflyWander(butterfly, camera, temporary)
        }
        if (butterfly.state === 'fly' && (butterfly.target.lengthSq() === 0 || butterfly.pos.distanceTo(butterfly.target) < 0.6)) {
          chooseNaturalButterflyWander(butterfly, camera, temporary)
        }
        if (butterfly.state === 'fly' && butterfly.timer < 0) {
          let best = null
          let bestDistance = 9
          const heads = live.flowerHeads
          for (let tries = 0; tries < 160 && heads.length; tries += 1) {
            const head = heads[Math.floor(butterfly.R() * heads.length)]
            if (!head) continue
            const distance = Math.hypot(head.x - butterfly.pos.x, head.z - butterfly.pos.z)
            if (distance < bestDistance && head.type !== 'lavender') {
              bestDistance = distance
              best = head
            }
          }
          if (best) {
            butterfly.flower = best
            butterfly.state = 'approach'
          } else {
            butterfly.timer = 3
          }
        }
        if (butterfly.state === 'approach' && butterfly.flower) {
          const [offsetX, offsetZ] = windJS(butterfly.flower.x, butterfly.flower.z, 1, 0.16 * butterfly.flower.s, t)
          butterfly.target.set(butterfly.flower.x + offsetX, butterfly.flower.y + 0.03, butterfly.flower.z + offsetZ)
          if (butterfly.pos.distanceTo(butterfly.target) < 0.06) {
            butterfly.state = 'land'
            butterfly.timer = 3 + butterfly.R() * 5
            butterfly.landYaw = Math.atan2(butterfly.vel.x, butterfly.vel.z)
          }
        }
        temporary.copy(butterfly.target).sub(butterfly.pos)
        const distance = temporary.length()
        const wantedSpeed = butterfly.state === 'approach' ? Math.min(butterfly.speed, distance * 1.6 + 0.15) : butterfly.speed
        temporary.normalize().multiplyScalar(wantedSpeed)
        temporary.x += Math.sin(t * 2.3 + butterfly.phase) * 0.35
        temporary.y += Math.sin(t * 3.1 + butterfly.phase * 2) * 0.3
        temporary.z += Math.cos(t * 1.9 + butterfly.phase) * 0.35
        butterfly.vel.lerp(temporary, 1 - Math.exp(-dt * 2.5))
        butterfly.pos.addScaledVector(butterfly.vel, dt)
        const ground = heightAt(butterfly.pos.x, butterfly.pos.z) + 0.45
        if (butterfly.pos.y < ground && butterfly.state !== 'approach') butterfly.pos.y += (ground - butterfly.pos.y) * 0.2
        butterfly.phase += dt * butterfly.freq
        butterfly.renderPosition.copy(butterfly.pos)
        butterfly.renderPosition.y += Math.sin(butterfly.phase) * 0.03
        rootObject.rotation.set(-butterfly.vel.y * 0.25, Math.atan2(butterfly.vel.x, butterfly.vel.z), 0, 'YXZ')
        butterfly.wingAngle = 0.25 + 1.05 * (0.5 + 0.5 * Math.sin(butterfly.phase))
      } else if (butterfly.flower) {
        const [offsetX, offsetZ] = windJS(butterfly.flower.x, butterfly.flower.z, 1, 0.16 * butterfly.flower.s, t)
        butterfly.renderPosition.set(butterfly.flower.x + offsetX, butterfly.flower.y + 0.03, butterfly.flower.z + offsetZ)
        butterfly.landYaw += dt * 0.05
        rootObject.rotation.set(0, butterfly.landYaw, 0, 'YXZ')
        butterfly.wingAngle = 0.2 + 1.2 * (0.5 + 0.5 * Math.sin(t * 1.6 + butterfly.phase))
        if (butterfly.timer < 0) {
          butterfly.state = 'fly'
          butterfly.timer = 6 + butterfly.R() * 10
          butterfly.pos.copy(butterfly.renderPosition)
          butterfly.vel.set(butterfly.R() - 0.5, 1.2, butterfly.R() - 0.5)
          chooseNaturalButterflyWander(butterfly, camera, temporary)
        }
      }

      rootObject.position.copy(butterfly.renderPosition)
      rootObject.scale.setScalar(butterfly.size * 1.15)
      rootObject.updateMatrix()
      rootMatrix.copy(rootObject.matrix)

      bodyObject.rotation.set(Math.PI / 2, 0, 0)
      bodyObject.updateMatrix()
      bodyMatrix.multiplyMatrices(rootMatrix, bodyObject.matrix)
      bodyRef.current?.setMatrixAt(index, bodyMatrix)

      const leftWings = leftWingRefs.current[butterfly.pattern]
      const rightWings = rightWingRefs.current[butterfly.pattern]
      if (leftWings && rightWings) {
        wingObject.position.set(0, 0, 0)
        wingObject.rotation.set(0, 0, butterfly.wingAngle)
        wingObject.scale.set(0.5, 1, 0.5)
        wingObject.updateMatrix()
        leftWingMatrix.multiplyMatrices(rootMatrix, wingObject.matrix)
        leftWings.setMatrixAt(butterfly.instanceIndex * 2, leftWingMatrix)

        wingObject.rotation.z = -butterfly.wingAngle
        wingObject.scale.x = -0.5
        wingObject.updateMatrix()
        rightWingMatrix.multiplyMatrices(rootMatrix, wingObject.matrix)
        rightWings.setMatrixAt(butterfly.instanceIndex * 2 + 1, rightWingMatrix)
      }

      for (const side of [-1, 1]) {
        antennaObject.position.set(side * 0.03, 0.05, 0.2)
        antennaObject.rotation.set(-0.9, 0, side * 0.35)
        antennaObject.scale.setScalar(1)
        antennaObject.updateMatrix()
        antennaMatrix.multiplyMatrices(rootMatrix, antennaObject.matrix)
        antennaRef.current?.setMatrixAt(index * 2 + (side === 1 ? 1 : 0), antennaMatrix)
      }
    }

    for (let pattern = 0; pattern < patternGroups.length; pattern += 1) {
      const left = leftWingRefs.current[pattern]
      const right = rightWingRefs.current[pattern]
      if (left) left.instanceMatrix.needsUpdate = true
      if (right) right.instanceMatrix.needsUpdate = true
    }
    if (bodyRef.current) bodyRef.current.instanceMatrix.needsUpdate = true
    if (antennaRef.current) antennaRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      {patternGroups.map((indices, pattern) => indices.length > 0 && (
        <Fragment key={`natural-butterfly-${pattern}`}>
          <instancedMesh
            ref={(mesh) => { leftWingRefs.current[pattern] = mesh }}
            args={[wingGeo, wingMaterials[pattern], indices.length * 2]}
            frustumCulled={false}
          />
          <instancedMesh
            ref={(mesh) => { rightWingRefs.current[pattern] = mesh }}
            args={[wingGeo, wingMaterials[pattern], indices.length * 2]}
            frustumCulled={false}
          />
        </Fragment>
      ))}
      <instancedMesh ref={bodyRef} args={[bodyGeo, bodyMaterial, butterflies.length]} frustumCulled={false} />
      <instancedMesh ref={antennaRef} args={[antennaGeo, antennaMaterial, butterflies.length * 2]} frustumCulled={false} />
    </group>
  )
}

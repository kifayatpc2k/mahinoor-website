import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, rng, PATH, distToPath } from '../world/terrain'
import { live, useValley } from '../store'
import { getRabbitEdgeArrowPosition, getRabbitProximityMessage, stepStoryRabbitInteraction, storyRabbitSideOffset, STORY_RABBIT_T0 } from './storyRabbit'
import { RABBIT_INTERACTION_CONFIG } from '../../../../src/config/rabbitInteractionConfig'
import {
  getCurvedApproachPoint,
  getRabbitHopLandingCount,
  getRabbitFinalApproachStartSeconds,
  getRabbitApproachDuration,
  getRabbitStopTarget,
  resolveRabbitCinematicFrame,
  RABBIT_CINEMATIC_TIMING,
  shouldStartRabbitCinematic,
} from '../../../../src/config/rabbitCinematic'

const FURS = [
  { fur: '#f4f1ea', belly: '#ffffff', ear: '#f2b8c0' }, // white
  { fur: '#b8875a', belly: '#e8d6bf', ear: '#e0a8a0' }, // light brown
  { fur: '#8e8b88', belly: '#d8d4cf', ear: '#d8a6ac' }, // grey
  { fur: '#e6d2ac', belly: '#f7eedc', ear: '#f0b8b0' }, // cream
]
const STORY_MODE = new URLSearchParams(window.location.search).get('story') === '1'
const RABBIT_UP = new THREE.Vector3(0, 1, 0)
const ENVELOPE_BODY = new THREE.Shape()
ENVELOPE_BODY.moveTo(-0.22, -0.13)
ENVELOPE_BODY.lineTo(0.22, -0.13)
ENVELOPE_BODY.lineTo(0.22, 0.13)
ENVELOPE_BODY.lineTo(-0.22, 0.13)
ENVELOPE_BODY.closePath()
const ENVELOPE_FLAP = new THREE.Shape()
ENVELOPE_FLAP.moveTo(-0.21, 0.12)
ENVELOPE_FLAP.lineTo(0, -0.02)
ENVELOPE_FLAP.lineTo(0.21, 0.12)
ENVELOPE_FLAP.lineTo(-0.21, 0.12)

function setDataVisible(element, visible) {
  if (!element) return
  const value = visible ? 'true' : 'false'
  if (element.dataset.visible !== value) element.dataset.visible = value
}

function emitStorySfx(cue) {
  if (window.parent === window) return
  window.parent.postMessage({ type: 'story:sfx', cue }, window.location.origin)
}

/**
 * A procedurally rigged rabbit: body / head / ears / legs / tail are nested pivots animated
 * by a small behaviour state machine: sit, look around, twitch ears, sniff, hop, hide.
 */
function Rabbit({ seed, t0, interactive = false }) {
  const R = useMemo(() => rng(seed * 31 + 5), [seed])
  const fur = FURS[seed % FURS.length]
  const r = useRef({})
  const sphereParts = useRef([])
  const ref = (k) => (o) => (r.current[k] = o)
  const st = useMemo(() => {
    const p = PATH.getPointAt(t0), tan = PATH.getTangentAt(t0)
    const side = (seed % 2 ? 1 : -1) * (interactive && STORY_MODE ? storyRabbitSideOffset(R()) : 1.2 + R() * 3.2)
    const x = p.x - tan.z * side, z = p.z + tan.x * side
    return {
      x, z, yaw: R() * Math.PI * 2, state: 'sit', timer: 1 + R() * 3, hops: 0, hopT: 0,
      from: new THREE.Vector2(x, z), to: new THREE.Vector2(x, z), goal: new THREE.Vector2(x, z),
      headYaw: 0, headYawT: 0, headPitch: 0, headPitchT: 0, earL: 0, earR: 0, earT: 0, sniff: 0, home: new THREE.Vector2(x, z),
      interaction: { available: false, candidateSeconds: 0, lossSeconds: 0 },
      interactionNext: { available: false, candidateSeconds: 0, lossSeconds: 0 },
      interactionInput: { distance: 0, visitorFacingDot: 0, rabbitFacingDot: 0, visible: false },
      edgeInput: { ndcX: 0, ndcY: 0, behindCamera: false, viewportWidth: 0, viewportHeight: 0, horizontalMargin: 0, topMargin: 0, bottomMargin: 0 },
      interacting: false, rabbitPos: new THREE.Vector3(),
      rabbitForward: new THREE.Vector3(), visitorForward: new THREE.Vector3(), towardRabbit: new THREE.Vector3(),
      towardVisitor: new THREE.Vector3(), screenPos: new THREE.Vector3(), cameraLocal: new THREE.Vector3(),
      markerWorldPos: new THREE.Vector3(), trailDummy: new THREE.Object3D(), proximityMessage: '',
      edgePosition: { x: 0, y: 0, angleDegrees: 0 },
      storyActive: false, storyStart: new THREE.Vector2(x, z), storyTarget: new THREE.Vector2(x, z),
      storyPoint: { x, z }, storyTargetPoint: { x, z }, storyBend: seed % 2 ? 0.9 : -0.9,
      finalApproachStart: new THREE.Vector2(x, z), finalApproachActive: false,
      storyNoticeLift: 0,
      audioHopStage: 'locating', audioHopCount: 0,
      hopLen: 0.55 + R() * 0.3, pace: 0.42 + R() * 0.12, scale: 1.15 + R() * 0.3, t0,
    }
  }, [seed, t0, R])
  const cinematicFrame = useMemo(() => ({ stage: 'locating', elapsed: 0, progress: 0 }), [])
  const envelopeBodyGeometry = useMemo(() => new THREE.ShapeGeometry(ENVELOPE_BODY), [])
  const envelopeFlapGeometry = useMemo(() => new THREE.ShapeGeometry(ENVELOPE_FLAP), [])

  useEffect(() => {
    if (!interactive || !STORY_MODE) return
    const onMessage = (event) => {
      if (event.source !== window.parent || event.origin !== window.location.origin) return
      if (event.data?.type !== 'story:interact-rabbit' || !st.interaction.available) return
      st.interacting = true
      st.interaction.available = false
      live.rabbitNear = false
      useValley.getState().set({ rabbitGuidance: false })
      st.state = 'look'
      st.timer = 1
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      live.rabbitNear = false
      live.rabbitCinematic.requested = false
      live.rabbitCinematic.started = false
      live.rabbitCinematic.startedAt = 0
      live.rabbitCinematic.stage = 'locating'
      live.rabbitCinematic.stageElapsed = 0
      live.rabbitCinematic.stageProgress = 0
      live.rabbitCinematic.promptSent = false
      live.rabbitCinematic.finalApproachDecided = false
      live.rabbitCinematic.finalApproachSeconds = 0
      live.rabbitWorldPosition.x = 0
      live.rabbitWorldPosition.y = 0
      live.rabbitWorldPosition.z = 0
      useValley.getState().set({ rabbitWhistleUsed: false })
    }
  }, [interactive, st])

  const pickGoal = () => {
    if (interactive && STORY_MODE && !st.interacting) {
      const a = R() * Math.PI * 2, d = 0.6 + R() * 0.8
      st.hiding = false
      st.goal.set(st.home.x + Math.cos(a) * d, st.home.y + Math.sin(a) * d)
      return
    }
    // sometimes slip behind a dense clump of tall flowers (away from the viewer) to hide
    if (R() < 0.3) {
      let best = null, bd = 6
      const heads = live.flowerHeads
      for (let i = 0; i < 300 && heads.length; i++) {
        const h = heads[Math.floor(R() * heads.length)]
        if (h.type !== 'sunflower' && h.type !== 'cosmos' && h.type !== 'lavender' && h.type !== 'iris') continue
        const d = Math.hypot(h.x - st.x, h.z - st.z)
        if (d < bd && d > 1) { bd = d; best = h }
      }
      if (best) {
        st.hiding = true
        st.goal.set(best.x, best.z - 0.6) // just beyond the clump, as seen from the path
        return
      }
    }
    st.hiding = false
    // otherwise hop between flowers, often out onto the open path where they are easy to see
    let gx, gz
    if (R() < 0.4) {
      const p = PATH.getPointAt(Math.min(1, Math.max(0, st.t0 + (R() - 0.5) * 0.03)))
      gx = p.x + (R() - 0.5) * 0.8; gz = p.z + (R() - 0.5) * 2
    } else {
      const a = R() * Math.PI * 2, d = 1.5 + R() * 3.5
      gx = st.home.x + Math.cos(a) * d; gz = st.home.y + Math.sin(a) * d
      if (distToPath(gx, gz) > 6) { gx = st.home.x; gz = st.home.y }
    }
    st.goal.set(gx, gz)
  }

  useFrame(({ camera, size }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05), t = live.time, o = r.current
    if (!o.root) return
    st.rabbitPos.set(st.x, heightAt(st.x, st.z), st.z)
    const visitorDistance = st.rabbitPos.distanceTo(camera.position)
    const sequence = live.rabbitCinematic
    const stageElement = document.querySelector('[data-scene-wrapper]')
    if (interactive && STORY_MODE && !sequence.started && stageElement && stageElement.dataset.rabbitSequenceStage !== 'locating') {
      stageElement.setAttribute('data-rabbit-sequence-stage', 'locating')
    }
    if (interactive && STORY_MODE && !st.interacting && shouldStartRabbitCinematic(sequence.requested, sequence.started)) {
      sequence.started = true
      sequence.requested = false
      sequence.startedAt = t
      sequence.approachSeconds = getRabbitApproachDuration(visitorDistance)
      sequence.finalApproachDecided = false
      sequence.finalApproachSeconds = 0
      sequence.stage = 'rabbit-notices'
      sequence.stageElapsed = 0
      sequence.stageProgress = 0
      sequence.promptSent = false
      st.storyActive = true
      st.storyNoticeLift = st.state === 'hop' ? Math.sin(Math.PI * Math.min(st.hopT, 1)) * 0.22 : 0
      st.storyStart.set(st.x, st.z)
      camera.getWorldDirection(st.visitorForward).setY(0).normalize()
      getRabbitStopTarget(
        camera.position.x,
        camera.position.z,
        st.visitorForward.x,
        st.visitorForward.z,
        RABBIT_CINEMATIC_TIMING.stopDistance,
        st.storyTargetPoint,
        RABBIT_CINEMATIC_TIMING.stopSideOffset,
      )
      st.storyTarget.set(st.storyTargetPoint.x, st.storyTargetPoint.z)
      st.finalApproachActive = false
      st.timer = 999
      st.state = 'look'
      st.headYawT = 0
      st.headPitchT = -0.03
      st.earT = 0.16
    }

    let bodyPitch = 0, lift = 0, legF = 0, legB = 0, breathe = Math.sin(t * 2.4 + seed) * 0.015

    if (st.storyActive && sequence.started) {
      const elapsed = t - sequence.startedAt
      if (
        !sequence.finalApproachDecided &&
        elapsed >= getRabbitFinalApproachStartSeconds(sequence.approachSeconds)
      ) {
        sequence.finalApproachDecided = true
        const finalDistance = st.rabbitPos.distanceTo(camera.position)
        sequence.finalApproachSeconds = finalDistance > RABBIT_CINEMATIC_TIMING.finalApproachThreshold
          ? getRabbitApproachDuration(finalDistance)
          : 0
        if (sequence.finalApproachSeconds > 0) {
          st.finalApproachStart.set(st.x, st.z)
          st.finalApproachActive = true
        }
      }
      resolveRabbitCinematicFrame(
        elapsed,
        sequence.approachSeconds,
        cinematicFrame,
        sequence.finalApproachSeconds,
      )
      const previousStage = sequence.stage
      sequence.stage = cinematicFrame.stage
      sequence.stageElapsed = cinematicFrame.elapsed
      sequence.stageProgress = cinematicFrame.progress
      const wrapper = stageElement
      if (wrapper && (previousStage !== sequence.stage || wrapper.dataset.rabbitSequenceStage !== sequence.stage)) {
        wrapper.setAttribute('data-rabbit-sequence-stage', sequence.stage)
      }
      if (previousStage !== sequence.stage) {
        if (sequence.stage === 'rabbit-settles' || sequence.stage === 'rabbit-presents-letter') emitStorySfx('rabbit-settle')
        if (sequence.stage === 'butterflies-emerge') emitStorySfx('butterfly-emerge')
        if (sequence.stage === 'butterflies-form-text') emitStorySfx('butterfly-forming')
        if (sequence.stage === 'formation-hold') emitStorySfx('butterfly-complete')
      }

      camera.getWorldDirection(st.visitorForward).setY(0).normalize()
      if (sequence.stage === 'rabbit-approaches') {
        const progress = cinematicFrame.progress * cinematicFrame.progress * (3 - 2 * cinematicFrame.progress)
        if (st.audioHopStage !== sequence.stage) {
          st.audioHopStage = sequence.stage
          st.audioHopCount = 0
        }
        const landedHops = getRabbitHopLandingCount(progress)
        while (st.audioHopCount < landedHops) {
          emitStorySfx('rabbit-hop')
          st.audioHopCount += 1
        }
        getCurvedApproachPoint(
          st.storyStart.x,
          st.storyStart.y,
          st.storyTarget.x,
          st.storyTarget.y,
          progress,
          st.storyBend,
          st.storyPoint,
        )
        st.x = st.storyPoint.x
        st.z = st.storyPoint.z
        const hop = Math.sin(progress * Math.PI * 4)
        lift = Math.pow(Math.max(0, hop), 1.35) * 0.23
        bodyPitch = hop * 0.23
        legB = Math.max(0, hop) * 0.8
        legF = -Math.max(0, hop) * 0.55
        st.earT = -0.28 * hop
      } else if (sequence.stage === 'rabbit-notices') {
        const notice = cinematicFrame.progress * cinematicFrame.progress * (3 - 2 * cinematicFrame.progress)
        lift = st.storyNoticeLift * (1 - notice)
        bodyPitch = (1 - notice) * 0.14
      } else if (sequence.stage === 'rabbit-settles') {
        const settle = 1 - Math.exp(-2.8 * dt)
        st.x = THREE.MathUtils.lerp(st.x, st.storyTarget.x, settle)
        st.z = THREE.MathUtils.lerp(st.z, st.storyTarget.y, settle)
      } else if (sequence.stage === 'rabbit-final-approaches' && st.finalApproachActive) {
        camera.getWorldDirection(st.visitorForward).setY(0).normalize()
        if (st.audioHopStage !== sequence.stage) {
          st.audioHopStage = sequence.stage
          st.audioHopCount = 0
        }
        const hopProgress = cinematicFrame.progress * cinematicFrame.progress * (3 - 2 * cinematicFrame.progress)
        const landedHops = getRabbitHopLandingCount(hopProgress)
        while (st.audioHopCount < landedHops) {
          emitStorySfx('rabbit-hop')
          st.audioHopCount += 1
        }
        getRabbitStopTarget(
          camera.position.x,
          camera.position.z,
          st.visitorForward.x,
          st.visitorForward.z,
          RABBIT_CINEMATIC_TIMING.stopDistance,
          st.storyTargetPoint,
          RABBIT_CINEMATIC_TIMING.stopSideOffset,
        )
        const targetDamping = 1 - Math.exp(-1.5 * dt)
        st.storyTarget.x = THREE.MathUtils.lerp(st.storyTarget.x, st.storyTargetPoint.x, targetDamping)
        st.storyTarget.y = THREE.MathUtils.lerp(st.storyTarget.y, st.storyTargetPoint.z, targetDamping)
        const progress = cinematicFrame.progress * cinematicFrame.progress * (3 - 2 * cinematicFrame.progress)
        getCurvedApproachPoint(
          st.finalApproachStart.x,
          st.finalApproachStart.y,
          st.storyTarget.x,
          st.storyTarget.y,
          progress,
          -st.storyBend,
          st.storyPoint,
        )
        st.x = st.storyPoint.x
        st.z = st.storyPoint.z
        const hop = Math.sin(progress * Math.PI * 4)
        lift = Math.pow(Math.max(0, hop), 1.35) * 0.23
        bodyPitch = hop * 0.23
        legB = Math.max(0, hop) * 0.8
        legF = -Math.max(0, hop) * 0.55
        st.earT = -0.28 * hop
      }

      const desiredYaw = Math.atan2(camera.position.x - st.x, camera.position.z - st.z)
      const yawDelta = Math.atan2(Math.sin(desiredYaw - st.yaw), Math.cos(desiredYaw - st.yaw))
      st.yaw += yawDelta * (1 - Math.exp(-3.2 * dt))
      st.headYawT = 0
      st.headPitchT = sequence.stage === 'rabbit-presents-letter' || sequence.stage === 'letter-prompt' ? 0.32 : -0.03
      st.earT += (0.12 + Math.sin(t * 2.7) * 0.055 - st.earT) * (1 - Math.exp(-2.4 * dt))
      st.sniff = 0
      st.state = sequence.stage === 'rabbit-approaches' ? 'hop' : 'look'

      if (sequence.stage === 'letter-prompt' && !sequence.promptSent) {
        sequence.promptSent = true
        window.parent.postMessage({ type: 'story:letter-prompt-ready' }, window.location.origin)
      }
    } else {
      if (st.interacting) {
        st.state = 'look'
        st.timer = 1
      } else {
        st.timer -= dt
      }

      if (!st.interacting) {
        if (st.state === 'sit' || st.state === 'look' || st.state === 'sniff' || st.state === 'hide') {
          if (st.timer < 0) {
            const roll = R()
            if (st.state === 'hide' || roll < 0.35) {
              pickGoal()
              st.state = 'turn'
            } else if (roll < 0.65) {
              st.state = 'look'
              st.headYawT = (R() - 0.5) * 1.6
              st.timer = 1.2 + R() * 1.8
            } else if (roll < 0.85) {
              st.state = 'sniff'
              st.timer = 1.5 + R() * 2
            } else {
              st.state = 'sit'
              st.timer = 1.5 + R() * 3
            }
          }
          st.headPitchT = st.state === 'sniff' ? 0.55 : 0
          if (st.state !== 'look') st.headYawT *= 0.98
          st.sniff = st.state === 'sniff' ? Math.sin(t * 28) * 0.012 : 0
          if (R() < dt * 0.6) st.earT = (R() - 0.5) * 0.9
          st.earT *= 0.995
        } else if (st.state === 'turn') {
          const want = Math.atan2(st.goal.x - st.x, st.goal.y - st.z)
          let d = want - st.yaw
          d = Math.atan2(Math.sin(d), Math.cos(d))
          st.yaw += d * Math.min(1, dt * 4)
          if (Math.abs(d) < 0.1) {
            st.state = 'hop'
            st.hopT = 0
            st.from.set(st.x, st.z)
            const dir = new THREE.Vector2(st.goal.x - st.x, st.goal.y - st.z)
            const L = Math.min(st.hopLen, dir.length())
            st.to.copy(st.from).add(dir.normalize().multiplyScalar(L))
          }
        } else if (st.state === 'hop') {
          st.hopT += dt / st.pace
          const k = Math.min(1, st.hopT)
          const e = k * k * (3 - 2 * k)
          st.x = THREE.MathUtils.lerp(st.from.x, st.to.x, e)
          st.z = THREE.MathUtils.lerp(st.from.y, st.to.y, e)
          lift = Math.sin(Math.PI * k) * 0.22
          bodyPitch = Math.sin(Math.PI * 2 * k) * 0.28
          legB = Math.sin(Math.PI * k) * 1.1
          legF = -Math.sin(Math.PI * k) * 0.7
          st.earT = -0.35 * Math.sin(Math.PI * k)
          if (k >= 1) {
            const left = Math.hypot(st.goal.x - st.x, st.goal.y - st.z)
            if (left < 0.25) {
              st.state = st.hiding ? 'hide' : 'sit'
              st.timer = st.hiding ? 4 + R() * 5 : 1.5 + R() * 3
              if (!st.hiding) st.home.set(THREE.MathUtils.lerp(st.home.x, st.x, 0.3), THREE.MathUtils.lerp(st.home.y, st.z, 0.3))
            } else {
              st.state = 'pause'
              st.timer = 0.08 + R() * 0.25
            }
          }
        } else if (st.state === 'pause' && st.timer < 0) {
          st.state = 'turn'
        }
      }
    }

    st.headYaw += (st.headYawT - st.headYaw) * Math.min(1, dt * 3)
    st.headPitch += (st.headPitchT - st.headPitch) * Math.min(1, dt * 4)
    st.earL += (st.earT + Math.sin(t * 0.7 + seed) * 0.05 - st.earL) * Math.min(1, dt * 6)
    st.earR += (-st.earT * 0.6 + Math.sin(t * 0.9 + seed * 2) * 0.05 - st.earR) * Math.min(1, dt * 5)

    o.root.position.set(st.x, heightAt(st.x, st.z) + lift, st.z)
    o.root.rotation.y = st.yaw
    if (interactive && STORY_MODE) {
      live.rabbitWorldPosition.x = st.x
      live.rabbitWorldPosition.y = heightAt(st.x, st.z) + lift
      live.rabbitWorldPosition.z = st.z
    }
    if (o.envelope) {
      const envelopeVisible = sequence.started && (sequence.stage === 'rabbit-presents-letter' || sequence.stage === 'letter-prompt')
      o.envelope.visible = envelopeVisible
      if (envelopeVisible) {
        const reveal = sequence.stage === 'rabbit-presents-letter'
          ? THREE.MathUtils.smoothstep(sequence.stageProgress, 0, 1)
          : 1
        o.envelope.scale.setScalar(Math.max(0.001, reveal * 0.32))
        o.envelope.position.set(0.17, 0.03 + reveal * 0.07 + Math.sin(t * 1.7) * 0.006, 0.28)
      }
    }
    if (o.glow) {
      const guidanceEnabled = interactive && STORY_MODE && useValley.getState().rabbitGuidance && !st.interacting
      const glowT = guidanceEnabled
        ? 1 - THREE.MathUtils.clamp(visitorDistance / RABBIT_INTERACTION_CONFIG.awarenessRadius, 0, 1)
        : 0
      const targetGlow = guidanceEnabled
        ? THREE.MathUtils.lerp(RABBIT_INTERACTION_CONFIG.navigation.environmentalGlow.farIntensity, RABBIT_INTERACTION_CONFIG.navigation.environmentalGlow.nearIntensity, glowT)
        : 0
      o.glow.intensity = THREE.MathUtils.damp(o.glow.intensity, targetGlow, 3.5, dt)
    }
    o.body.rotation.x = -bodyPitch
    o.body.scale.set(1 + breathe, 1 + breathe, 1)
    o.head.rotation.set(st.headPitch * 0.8 + (st.state === 'look' ? -0.1 : 0), st.headYaw, 0)
    o.nose.position.y = 0.0 + st.sniff
    o.earL.rotation.set(-0.25 + st.earL, 0, 0.18 + st.earL * 0.3)
    o.earR.rotation.set(-0.25 + st.earR, 0, -0.18 - st.earR * 0.3)
    o.legFL.rotation.x = legF
    o.legFR.rotation.x = legF
    o.legBL.rotation.x = legB
    o.legBR.rotation.x = legB
    o.tail.rotation.x = Math.sin(t * 6 + seed) * 0.08
    o.root.updateMatrixWorld(true)
    sphereCounts.fill(0)
    for (const part of sphereParts.current) {
      if (!part?.node) continue
      const mesh = sphereInstances[part.poolIndex]
      if (!mesh) continue
      const instanceIndex = sphereCounts[part.poolIndex] ?? 0
      mesh.setMatrixAt(instanceIndex, part.node.matrixWorld)
      sphereCounts[part.poolIndex] = instanceIndex + 1
    }
    for (const [poolIndex, mesh] of sphereInstances.entries()) {
      mesh.count = sphereCounts[poolIndex] ?? 0
      if (mesh.count > 0) mesh.instanceMatrix.needsUpdate = true
    }

    if (interactive && STORY_MODE) {
      o.root.getWorldPosition(st.rabbitPos)
      const distance = st.rabbitPos.distanceTo(camera.position)
      st.towardRabbit.subVectors(st.rabbitPos, camera.position).setY(0).normalize()
      camera.getWorldDirection(st.visitorForward).setY(0).normalize()
      const visitorFacingDot = st.visitorForward.dot(st.towardRabbit)
      st.towardVisitor.subVectors(camera.position, st.rabbitPos).setY(0).normalize()
      st.rabbitForward.set(Math.sin(st.yaw), 0, Math.cos(st.yaw))
      const rabbitFacingDot = st.rabbitForward.dot(st.towardVisitor)

      camera.updateMatrixWorld(true)
      st.markerWorldPos.copy(st.rabbitPos).addScaledVector(RABBIT_UP, RABBIT_INTERACTION_CONFIG.navigation.markerVerticalOffset * st.scale)
      st.screenPos.copy(st.markerWorldPos).project(camera)
      st.cameraLocal.copy(st.rabbitPos).applyMatrix4(camera.matrixWorldInverse)
      const visible = st.cameraLocal.z < 0 && st.screenPos.z >= -1 && st.screenPos.z <= 1 &&
        Math.abs(st.screenPos.x) <= 1 && Math.abs(st.screenPos.y) <= 1
      const guidanceEnabled = useValley.getState().rabbitGuidance && !st.interacting
      const marker = live.rabbitMarkerElement
      setDataVisible(marker, guidanceEnabled && visible)
      if (marker && guidanceEnabled && visible) {
        marker.style.left = `${((st.screenPos.x + 1) * size.width) / 2}px`
        marker.style.top = `${((1 - st.screenPos.y) * size.height) / 2}px`
      }

      const message = getRabbitProximityMessage(distance, visitorFacingDot)
      const messageElement = live.rabbitDistanceElement
      if (message !== st.proximityMessage) {
        st.proximityMessage = message
        if (messageElement) messageElement.textContent = message
      }
      setDataVisible(messageElement, guidanceEnabled && message.length > 0)

      if (!st.interacting) {
        const previousAvailability = st.interaction.available
        st.interactionInput.distance = distance
        st.interactionInput.visitorFacingDot = visitorFacingDot
        st.interactionInput.rabbitFacingDot = rabbitFacingDot
        st.interactionInput.visible = visible
        const nextInteraction = stepStoryRabbitInteraction(
          st.interaction,
          st.interactionInput,
          dt,
          st.interactionNext,
        )
        st.interactionNext = st.interaction
        st.interaction = nextInteraction
        if (st.interaction.available !== previousAvailability) {
          live.rabbitNear = st.interaction.available
          window.parent.postMessage(
            { type: st.interaction.available ? 'story:rabbit-near' : 'story:rabbit-away' },
            window.location.origin,
          )
        }
      }

      const guide = live.rabbitGuideElement
      if (guide) {
        const edge = RABBIT_INTERACTION_CONFIG.navigation.screenEdge
        const shouldShowEdge = guidanceEnabled && !visible
        setDataVisible(guide, shouldShowEdge)
        const behindCamera = st.cameraLocal.z > 0
        if (guide.dataset.behindCamera !== String(behindCamera)) {
          guide.dataset.behindCamera = String(behindCamera)
        }
        if (shouldShowEdge) {
          st.edgeInput.ndcX = st.screenPos.x
          st.edgeInput.ndcY = st.screenPos.y
          st.edgeInput.behindCamera = behindCamera
          st.edgeInput.viewportWidth = size.width
          st.edgeInput.viewportHeight = size.height
          st.edgeInput.horizontalMargin = edge.horizontalMarginPx
          st.edgeInput.topMargin = edge.topMarginPx
          st.edgeInput.bottomMargin = edge.bottomMarginPx
          const placement = getRabbitEdgeArrowPosition(st.edgeInput, st.edgePosition)
          guide.style.left = `${placement.x}px`
          guide.style.top = `${placement.y}px`
          guide.style.transform = `translate(-50%, -50%) rotate(${placement.angleDegrees}deg)`
        }
      }

      const trail = o.trail
      if (trail) {
        const trailConfig = RABBIT_INTERACTION_CONFIG.navigation.trail
        const trailVisible = guidanceEnabled && distance > 0.2
        trail.visible = trailVisible
        if (o.trailMaterial) {
          const proximity = THREE.MathUtils.clamp(distance / RABBIT_INTERACTION_CONFIG.awarenessRadius, 0, 1)
          o.trailMaterial.opacity = trailVisible
            ? THREE.MathUtils.lerp(trailConfig.nearOpacity, trailConfig.farOpacity, proximity)
            : 0
        }
        if (trailVisible) {
          let dx = st.rabbitPos.x - camera.position.x
          let dz = st.rabbitPos.z - camera.position.z
          const length = Math.hypot(dx, dz)
          if (length > 0.001) { dx /= length; dz /= length } else { dx = 0; dz = 1 }
          const bendDirectionX = -dz
          const bendDirectionZ = dx
          for (let index = 0; index < trailConfig.particleCount; index += 1) {
            const cluster = Math.floor(index / 3)
            const withinCluster = index % 3
            const progress = (cluster + 1) / 5 + (withinCluster - 1) * 0.024
            const curve = Math.sin(progress * Math.PI) * (0.4 + Math.min(distance, 14) * 0.035)
            const wave = Math.sin(progress * 5 + live.time * 0.25) * 0.12
            const x = THREE.MathUtils.lerp(camera.position.x, st.rabbitPos.x, progress) + bendDirectionX * (curve + wave)
            const z = THREE.MathUtils.lerp(camera.position.z, st.rabbitPos.z, progress) + bendDirectionZ * (curve + wave)
            const particleScale = 0.58 + (withinCluster * 0.17)
            st.trailDummy.position.set(x, heightAt(x, z) + 0.16 + Math.sin(live.time * 1.7 + index) * 0.07, z)
            st.trailDummy.rotation.set(0, progress * Math.PI + withinCluster * 0.8, 0)
            st.trailDummy.scale.setScalar(particleScale)
            st.trailDummy.updateMatrix()
            trail.setMatrixAt(index, st.trailDummy.matrix)
          }
          trail.instanceMatrix.needsUpdate = true
        }
      }
    }
  })

  const M = useMemo(() => ({
    fur: new THREE.MeshStandardMaterial({ color: fur.fur, roughness: 0.95 }),
    belly: new THREE.MeshStandardMaterial({ color: fur.belly, roughness: 0.95 }),
    ear: new THREE.MeshStandardMaterial({ color: fur.ear, roughness: 0.9 }),
    eye: new THREE.MeshStandardMaterial({ color: '#120c08', roughness: 0.15, metalness: 0.1 }),
    glint: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    nose: new THREE.MeshStandardMaterial({ color: '#e5858f', roughness: 0.5 }),
    tail: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
  }), [fur])
  const sphereGeometry = useMemo(() => new THREE.SphereGeometry(1, 16, 12), [])
  const sphereMaterials = useMemo(() => [M.fur, M.belly, M.ear, M.eye, M.glint, M.nose, M.tail], [M])
  const sphereInstances = useMemo(() => [
    ...sphereMaterials.map((material) => {
      const mesh = new THREE.InstancedMesh(sphereGeometry, material, 24)
      mesh.count = 0
      mesh.frustumCulled = false
      return mesh
    }),
    (() => {
      const mesh = new THREE.InstancedMesh(sphereGeometry, M.fur, 24)
      mesh.count = 0
      mesh.castShadow = true
      mesh.frustumCulled = false
      return mesh
    })(),
  ], [M.fur, sphereGeometry, sphereMaterials])
  const sphereCounts = useMemo(() => new Uint16Array(sphereInstances.length), [sphereInstances.length])
  let spherePartIndex = 0
  const S = ({ material, castShadow = false, ...props }) => {
    const index = spherePartIndex++
    const materialIndex = sphereMaterials.indexOf(material)
    const poolIndex = castShadow ? sphereMaterials.length : Math.max(0, materialIndex)
    return (
      <group
        ref={(node) => {
          sphereParts.current[index] = node ? { node, poolIndex } : null
        }}
        {...props}
      />
    )
  }

  useEffect(() => () => {
    sphereGeometry.dispose()
    sphereInstances.forEach((mesh) => mesh.dispose())
    Object.values(M).forEach((material) => material.dispose())
  }, [M, sphereGeometry, sphereInstances])

  return (
    <>
      {interactive && STORY_MODE && (
        <instancedMesh
          ref={ref('trail')}
          args={[null, null, RABBIT_INTERACTION_CONFIG.navigation.trail.particleCount]}
          frustumCulled={false}
          visible={false}
        >
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshBasicMaterial
            ref={ref('trailMaterial')}
            color="#ffd89a"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </instancedMesh>
      )}
      <group ref={ref('root')} scale={st.scale}>
        <pointLight ref={ref('glow')} position={[0, 0.44, 0]} color="#ffd9a8" intensity={0} distance={2.2} decay={2} />
        {interactive && STORY_MODE && (
          <group ref={ref('envelope')} position={[0.17, 0.03, 0.28]} visible={false} scale={0.001}>
            <mesh geometry={envelopeBodyGeometry}>
              <meshStandardMaterial color="#f2e7d2" roughness={0.82} side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={envelopeFlapGeometry} position={[0, 0, 0.004]}>
              <meshStandardMaterial color="#e4d0ad" roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -0.025, 0.01]}>
              <circleGeometry args={[0.019, 16]} />
              <meshStandardMaterial color="#b5864e" roughness={0.7} />
            </mesh>
          </group>
        )}
        <group ref={ref('body')} position={[0, 0.02, 0]}>
          <S material={M.fur} castShadow position={[0, 0.17, -0.04]} scale={[0.16, 0.15, 0.21]} />
          <S material={M.belly} position={[0, 0.14, 0.04]} scale={[0.12, 0.11, 0.14]} />
          <S material={M.fur} position={[0, 0.2, 0.1]} scale={[0.12, 0.13, 0.12]} />
          {/* haunches */}
          <S material={M.fur} position={[0.09, 0.13, -0.1]} scale={[0.07, 0.1, 0.12]} />
          <S material={M.fur} position={[-0.09, 0.13, -0.1]} scale={[0.07, 0.1, 0.12]} />
          {/* back feet */}
          <group ref={ref('legBL')} position={[0.09, 0.07, -0.08]}><S material={M.fur} position={[0, -0.05, 0.05]} scale={[0.035, 0.025, 0.08]} /></group>
          <group ref={ref('legBR')} position={[-0.09, 0.07, -0.08]}><S material={M.fur} position={[0, -0.05, 0.05]} scale={[0.035, 0.025, 0.08]} /></group>
          {/* front legs */}
          <group ref={ref('legFL')} position={[0.05, 0.13, 0.14]}><S material={M.belly} position={[0, -0.06, 0.01]} scale={[0.024, 0.07, 0.026]} /></group>
          <group ref={ref('legFR')} position={[-0.05, 0.13, 0.14]}><S material={M.belly} position={[0, -0.06, 0.01]} scale={[0.024, 0.07, 0.026]} /></group>
          {/* fluffy tail */}
          <group ref={ref('tail')} position={[0, 0.2, -0.24]}>
            <S material={M.tail} scale={0.055} />
            <S material={M.tail} position={[0.02, 0.015, -0.015]} scale={0.035} />
            <S material={M.tail} position={[-0.02, 0.01, -0.01]} scale={0.035} />
          </group>
          {/* head */}
          <group ref={ref('head')} position={[0, 0.3, 0.16]}>
            <S material={M.fur} scale={[0.1, 0.095, 0.11]} />
            <S material={M.belly} position={[0.035, -0.035, 0.07]} scale={[0.045, 0.04, 0.045]} />
            <S material={M.belly} position={[-0.035, -0.035, 0.07]} scale={[0.045, 0.04, 0.045]} />
            <group ref={ref('nose')}>
              <S material={M.nose} position={[0, -0.012, 0.106]} scale={[0.016, 0.011, 0.01]} />
            </group>
            {[1, -1].map((s) => (
              <group key={s} position={[s * 0.062, 0.022, 0.06]}>
                <S material={M.eye} scale={0.022} />
                <mesh position={[s * 0.004, 0.009, 0.016]} material={M.glint}><sphereGeometry args={[0.005, 6, 4]} /></mesh>
              </group>
            ))}
            {/* ears pivot at the skull */}
            <group ref={ref('earL')} position={[0.035, 0.07, -0.02]}>
              <S material={M.fur} position={[0, 0.1, 0]} scale={[0.03, 0.11, 0.016]} />
              <S material={M.ear} position={[0, 0.1, 0.009]} scale={[0.018, 0.085, 0.008]} />
            </group>
            <group ref={ref('earR')} position={[-0.035, 0.07, -0.02]}>
              <S material={M.fur} position={[0, 0.1, 0]} scale={[0.03, 0.11, 0.016]} />
              <S material={M.ear} position={[0, 0.1, 0.009]} scale={[0.018, 0.085, 0.008]} />
            </group>
          </group>
        </group>
      </group>
      {sphereInstances.map((mesh, index) => <primitive key={`rabbit-sphere-pool-${seed}-${index}`} object={mesh} />)}
    </>
  )
}

export default function Rabbits({ count = 9 }) {
  return Array.from({ length: count }, (_, i) => {
    const interactive = STORY_MODE && i === 0
    return (
      <Rabbit
        key={i}
        seed={i + 1}
        t0={interactive ? STORY_RABBIT_T0 : 0.04 + (i / count) * 0.9}
        interactive={interactive}
      />
    )
  })
}

import { RABBIT_INTERACTION_CONFIG } from '../../../../src/config/rabbitInteractionConfig'

export const STORY_RABBIT_T0 = 0.07
export const STORY_RABBIT_APPROACH_RADIUS = RABBIT_INTERACTION_CONFIG.awarenessRadius

export function storyRabbitSideOffset(random: number) {
  return 1.1 + random * 0.7
}

export function isStoryRabbitAware(distance: number) {
  return distance < RABBIT_INTERACTION_CONFIG.awarenessRadius
}

export function getRabbitProximityMessage(distance: number, visitorFacingDot: number) {
  if (!Number.isFinite(distance) || distance < 0) return ''
  if (distance > RABBIT_INTERACTION_CONFIG.awarenessRadius) return 'Follow the little light…'
  if (distance > 4.75) return 'A little further…'
  if (distance > RABBIT_INTERACTION_CONFIG.interactionRadius) return "You're getting closer…"

  const facingThreshold = Math.cos((RABBIT_INTERACTION_CONFIG.facingAngleThreshold * Math.PI) / 180)
  return visitorFacingDot >= facingThreshold ? 'Right ahead…' : 'Almost there…'
}

type RabbitInteractionInput = {
  distance: number
  visitorFacingDot: number
  rabbitFacingDot: number
  visible: boolean
}

type RabbitInteractionState = {
  available: boolean
  candidateSeconds: number
  lossSeconds: number
}

function meetsInteractionConditions(input: RabbitInteractionInput, retained: boolean) {
  const config = RABBIT_INTERACTION_CONFIG
  const distanceLimit = retained ? config.interactionReleaseRadius : config.interactionRadius
  const visitorAngle = retained ? config.facingReleaseAngleThreshold : config.facingAngleThreshold
  const rabbitAngle = retained ? config.rabbitFacingReleaseAngleThreshold : config.rabbitFacingAngleThreshold
  const visitorFacing = input.visitorFacingDot >= Math.cos((visitorAngle * Math.PI) / 180)
  const rabbitFacing = !config.requireFacingRabbit || input.rabbitFacingDot >= Math.cos((rabbitAngle * Math.PI) / 180)

  return input.visible && input.distance <= distanceLimit && visitorFacing && rabbitFacing
}

export function stepStoryRabbitInteraction(
  state: RabbitInteractionState,
  input: RabbitInteractionInput,
  deltaSeconds: number,
  result = { available: false, candidateSeconds: 0, lossSeconds: 0 },
): RabbitInteractionState {
  const dt = Math.max(0, Math.min(deltaSeconds, 0.05))

  if (state.available) {
    const retained = meetsInteractionConditions(input, true)
    const lossSeconds = retained ? 0 : state.lossSeconds + dt
    result.available = lossSeconds * 1000 < RABBIT_INTERACTION_CONFIG.releaseGraceMs
    result.candidateSeconds = 0
    result.lossSeconds = lossSeconds
    return result
  }

  const candidate = meetsInteractionConditions(input, false)
  const candidateSeconds = candidate ? state.candidateSeconds + dt : 0
  result.available = candidate && candidateSeconds * 1000 + 0.01 >= RABBIT_INTERACTION_CONFIG.validationDelayMs
  result.candidateSeconds = candidateSeconds
  result.lossSeconds = 0
  return result
}

type EdgeArrowInput = {
  ndcX: number
  ndcY: number
  behindCamera: boolean
  viewportWidth: number
  viewportHeight: number
  horizontalMargin: number
  topMargin: number
  bottomMargin: number
}

export function getRabbitEdgeArrowPosition(
  input: EdgeArrowInput,
  position = { x: 0, y: 0, angleDegrees: 0 },
) {
  let x = input.behindCamera ? -input.ndcX : input.ndcX
  let y = input.behindCamera ? -input.ndcY : input.ndcY
  const length = Math.hypot(x, y)

  if (length < 0.001) {
    x = 0
    y = -1
  } else {
    x /= length
    y /= length
  }

  const halfWidth = Math.max(0, input.viewportWidth / 2 - input.horizontalMargin)
  const halfHeight = Math.max(0, (input.viewportHeight - input.topMargin - input.bottomMargin) / 2)
  const centerY = input.topMargin + halfHeight
  const xScale = Math.abs(x) > 0.001 ? halfWidth / Math.abs(x) : Number.POSITIVE_INFINITY
  const yScale = Math.abs(y) > 0.001 ? halfHeight / Math.abs(y) : Number.POSITIVE_INFINITY
  const distance = Math.min(xScale, yScale)
  const screenX = input.viewportWidth / 2 + x * distance
  const screenY = centerY - y * distance
  const angleDegrees = (Math.atan2(-y, x) * 180) / Math.PI + 90

  position.x = screenX
  position.y = screenY
  position.angleDegrees = angleDegrees
  return position
}
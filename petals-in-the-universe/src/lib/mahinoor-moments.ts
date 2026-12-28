export const MAHINOOR_MOMENTS = [
  "maar khanare tumi",
  "zabaan zyaada chalni lage",
  "ninni aani lage",
  "gussa dilau nako majhe",
  "bakar bakar",
  "hua chalu wapas cassette",
  "kya yo bezaaar!!",
  "diwana baigan",
  "kaisa bolte ji tumi",
  "mast sonariv mai ita",
  "majhe chidh huni lage",
  "shih gandhhh",
  "ha nakhre bas",
  "chapedh padhegi",
  "ji kahein nh",
  "tumna badmi theek kartiv mai",
] as const;

export type MahinoorMoment = (typeof MAHINOOR_MOMENTS)[number];
export type MomentStyle = "glass" | "bubble" | "paper";
export type MomentZone = "top-left" | "top-right" | "middle-left" | "middle-right" | "bottom-left" | "bottom-right";

export interface MomentRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MomentSize {
  width: number;
  height: number;
}

export interface MomentPlacement extends MomentSize {
  left: number;
  top: number;
  zone: MomentZone;
}

function randomUnit(random: () => number) {
  const value = random();
  return Number.isFinite(value) ? Math.min(0.999999, Math.max(0, value)) : 0;
}

function randomBetween(minimum: number, maximum: number, random: () => number) {
  return minimum + (maximum - minimum) * randomUnit(random);
}

export function createShuffledMomentCycle(
  previousPhrase: MahinoorMoment | null = null,
  random: () => number = Math.random,
): MahinoorMoment[] {
  const shuffled = [...MAHINOOR_MOMENTS];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(randomUnit(random) * (index + 1));
    const current = shuffled[index];
    const other = shuffled[swapIndex];
    if (current === undefined || other === undefined) continue;
    shuffled[index] = other;
    shuffled[swapIndex] = current;
  }

  if (previousPhrase !== null && shuffled[0] === previousPhrase && shuffled.length > 1) {
    const firstAlternative = shuffled[1];
    const firstPhrase = shuffled[0];
    if (firstAlternative !== undefined && firstPhrase !== undefined) {
      shuffled[0] = firstAlternative;
      shuffled[1] = firstPhrase;
    }
  }

  return shuffled;
}

export function chooseMomentStyle(phrase: MahinoorMoment, random: () => number = Math.random): MomentStyle {
  if (phrase === "ninni aani lage" || phrase === "bakar bakar" || phrase === "shih gandhhh") return "bubble";
  if (
    phrase === "kya yo bezaaar!!" ||
    phrase === "hua chalu wapas cassette" ||
    phrase === "tumna badmi theek kartiv mai"
  ) {
    return "paper";
  }

  const styles: MomentStyle[] = ["glass", "bubble", "paper"];
  return styles[Math.floor(randomUnit(random) * styles.length)] ?? "glass";
}

export function momentGlyph(phrase: MahinoorMoment) {
  if (phrase === "ninni aani lage") return "☾";
  if (phrase === "bakar bakar") return "✧";
  if (phrase === "hua chalu wapas cassette") return "▣";
  if (phrase === "maar khanare tumi") return "♡";
  if (phrase === "tumna badmi theek kartiv mai") return "✿";
  return "✦";
}

export function getMomentSize(style: MomentStyle, phrase: MahinoorMoment, viewportWidth: number): MomentSize {
  const isLong = phrase.length > 22;
  const isVeryLong = phrase.length > 27;
  const desired = style === "bubble"
    ? { width: isLong ? 248 : 196, height: isLong ? 70 : 54 }
    : style === "paper"
      ? { width: isVeryLong ? 292 : isLong ? 276 : 246, height: isVeryLong ? 104 : isLong ? 94 : 82 }
      : { width: isVeryLong ? 286 : isLong ? 270 : 244, height: isVeryLong ? 104 : isLong ? 92 : 82 };

  return { ...desired, width: Math.min(desired.width, Math.max(120, viewportWidth - 32)) };
}

function overlaps(first: MomentRect, second: MomentRect, gap: number) {
  return first.x < second.x + second.width + gap &&
    first.x + first.width + gap > second.x &&
    first.y < second.y + second.height + gap &&
    first.y + first.height + gap > second.y;
}

export function findSafeMomentPlacement(
  viewport: { width: number; height: number },
  player: MomentRect | null,
  size: MomentSize,
  occupied: MomentRect[] = [],
  random: () => number = Math.random,
  previousZone?: MomentZone,
): MomentPlacement | null {
  const margin = 14;
  const playerGap = 18;
  const collisionGap = 12;
  if (size.width > viewport.width - margin * 2 || size.height > viewport.height - margin * 2) return null;

  const candidates: MomentPlacement[] = [];
  const addRange = (zone: MomentZone, minLeft: number, maxLeft: number, minTop: number, maxTop: number) => {
    if (maxLeft < minLeft || maxTop < minTop) return;
    const placement = {
      zone,
      width: size.width,
      height: size.height,
      left: randomBetween(minLeft, maxLeft, random),
      top: randomBetween(minTop, maxTop, random),
    };
    const rect = { x: placement.left, y: placement.top, width: placement.width, height: placement.height };
    if (rect.x < margin || rect.y < margin || rect.x + rect.width > viewport.width - margin || rect.y + rect.height > viewport.height - margin) return;
    if (player && overlaps(rect, player, playerGap)) return;
    if (occupied.some((other) => overlaps(rect, other, collisionGap))) return;
    candidates.push(placement);
  };

  const leftHalfMax = Math.min(viewport.width / 2 - size.width / 2, viewport.width - margin - size.width);
  const rightHalfMin = Math.max(margin, viewport.width / 2 - size.width / 2);
  const topMin = margin;
  const topMax = player ? player.y - size.height - playerGap : viewport.height / 2 - size.height - playerGap;
  const bottomMin = player ? player.y + player.height + playerGap : viewport.height / 2 + playerGap;
  const bottomMax = viewport.height - margin - size.height;

  addRange("top-left", margin, leftHalfMax, topMin, topMax);
  addRange("top-right", rightHalfMin, viewport.width - margin - size.width, topMin, topMax);
  addRange("bottom-left", margin, leftHalfMax, bottomMin, bottomMax);
  addRange("bottom-right", rightHalfMin, viewport.width - margin - size.width, bottomMin, bottomMax);

  if (player) {
    addRange(
      "middle-left",
      margin,
      player.x - size.width - playerGap,
      Math.max(margin, player.y),
      Math.min(viewport.height - margin - size.height, player.y + player.height - size.height),
    );
    addRange(
      "middle-right",
      player.x + player.width + playerGap,
      viewport.width - margin - size.width,
      Math.max(margin, player.y),
      Math.min(viewport.height - margin - size.height, player.y + player.height - size.height),
    );
  }

  const preferred = candidates.filter((candidate) =>
    candidate.zone === "top-right" || candidate.zone === "bottom-left",
  );
  const preferredCandidates = preferred.length > 0 ? preferred : candidates;
  const withoutRepeatedZone = preferredCandidates.filter((candidate) => candidate.zone !== previousZone);
  const choices = withoutRepeatedZone.length > 0 ? withoutRepeatedZone : preferredCandidates;
  const selected = choices[Math.floor(randomUnit(random) * choices.length)];
  return selected ?? null;
}
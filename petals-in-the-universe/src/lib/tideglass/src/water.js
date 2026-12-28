// The camera stands in a shallow bay, its eye above still water at y = 0, and
// looks along +z towards the horizon. Lengths are metres.
export const HORIZON = 0.405,
  FOCAL = 0.94,
  EYE = 1.39;
export const STILL_DEPTH = 0.64;
// The far edge of the simulated bay. Beyond it the sea is an open, rippled plane.
export const FAR = 16.75;
// No crest or parted bank rises above this elevation.
export const SURFACE_CEILING = 1.34;
const TAU = Math.PI * 2;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
export function smooth(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// One primary swell with peaked crests and broad troughs, a shorter oblique
// train and a light chop. Every term repeats after one phase cycle, so the
// animation loops and a drift speed of zero holds the sea exactly.
export const WAVELENGTH = 4.85;
const SWELL = {
  shoalFrom: 3.5,
  shoalRate: 0.14,
  nearStart: 0.9,
  nearFull: 3.4,
  farFull: 9.5,
  farEnd: 16.2,
  primary: 0.3,
  secondary: 0.085,
  chop: 0.03,
};
// Mean of cos³ over half a turn; removing it keeps the mean water level at rest.
const CREST_MEAN = 4 / (3 * Math.PI);

export function swellHeight(x, z, phase) {
  const shoal = Math.max(0, SWELL.shoalFrom - z);
  // Crests slow and draw together over the shallow sand.
  const run = z - SWELL.shoalRate * shoal * shoal;
  const envelope = smooth(SWELL.nearStart, SWELL.nearFull, z) * (1 - smooth(SWELL.farFull, SWELL.farEnd, z));
  if (envelope <= 0) return 0;
  const t = TAU * phase;
  const bend = 0.34 * Math.sin(0.43 * x - 0.7) + 0.07 * x;
  const crest = 0.5 + 0.5 * Math.cos((TAU * (run - bend)) / WAVELENGTH + t);
  const primary = SWELL.primary * (0.78 + 0.22 * Math.sin(0.31 * x + 1.3 + Math.sin(t)));
  const secondary = SWELL.secondary * Math.sin((TAU * (0.94 * run + 0.34 * x)) / 2.9 + t + 1.7);
  const chop = SWELL.chop * Math.sin((TAU * (0.9 * run - 0.45 * x)) / 1.37 + 2 * t + 0.4);
  return envelope * (primary * (crest * Math.sqrt(crest) - CREST_MEAN) + secondary + chop);
}

// The same swell for the fragment shader.
export const swellSource = `
float swellHeight(vec2 p, float phase) {
  float shoal = max(0., ${SWELL.shoalFrom.toFixed(2)} - p.y);
  float run = p.y - ${SWELL.shoalRate.toFixed(3)} * shoal * shoal;
  float envelope = smoothstep(${SWELL.nearStart.toFixed(2)}, ${SWELL.nearFull.toFixed(2)}, p.y)
    * (1. - smoothstep(${SWELL.farFull.toFixed(2)}, ${SWELL.farEnd.toFixed(2)}, p.y));
  if (envelope <= 0.) return 0.;
  float t = 6.28318530718 * phase;
  float bend = .34 * sin(.43 * p.x - .7) + .07 * p.x;
  float crest = .5 + .5 * cos(6.28318530718 * (run - bend) / ${WAVELENGTH.toFixed(2)} + t);
  float primary = ${SWELL.primary.toFixed(3)} * (.78 + .22 * sin(.31 * p.x + 1.3 + sin(t)));
  float secondary = ${SWELL.secondary.toFixed(3)} * sin(6.28318530718 * (.94 * run + .34 * p.x) / 2.9 + t + 1.7);
  float chop = ${SWELL.chop.toFixed(3)} * sin(6.28318530718 * (.9 * run - .45 * p.x) / 1.37 + 2. * t + .4);
  return envelope * (primary * (crest * sqrt(crest) - ${CREST_MEAN.toFixed(6)}) + secondary + chop);
}`;

// A swell only rides on water deep enough to carry it.
export function swellCarry(depth) {
  return smooth(0.01, 0.3, depth);
}

// Elevation of the water surface that is drawn, including a parted bank.
export function surfaceHeight(x, z, phase, field, sample) {
  if (!field?.active) return swellHeight(x, z, phase);
  field.sample(x, z, sample);
  return sample.level + swellHeight(x, z, phase) * swellCarry(sample.h);
}

// Where the viewing ray through a point of the frame meets the undisturbed
// sea. Aiming at the resting surface keeps the pointer steady as the bed emerges.
export function waterHit(u, v, aspect, phase) {
  const drop = (v - HORIZON) / FOCAL;
  if (!(drop > 0)) return null;
  const direction = ((u - 0.5) * aspect) / FOCAL;
  let z = EYE / drop;
  for (let i = 0; i < 3; i++) z = (EYE - swellHeight(direction * z, z, phase)) / drop;
  if (!(z >= 0.85 && z <= 14.1)) return null;
  return { x: direction * z, z };
}

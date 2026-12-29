import { noiseTile, sampleNoise } from './noise.js';
import { drawnLevel } from './parting.js';
import { createSprayRenderer } from './spray.js';
import { LABEL, rgb } from './scene.js';
import {
  EYE,
  FAR,
  FOCAL,
  HORIZON,
  STILL_DEPTH,
  SURFACE_CEILING,
  smooth,
  swellCarry,
  swellHeight,
  swellSource,
} from './water.js';

// The sun sits low over the sea, at a fixed place in the frame.
const SUN_U = 0.7,
  SUN_V = 0.3;
export function sunDirection(aspect) {
  const x = ((SUN_U - 0.5) * aspect) / FOCAL,
    y = (HORIZON - SUN_V) / FOCAL;
  const length = Math.hypot(x, y, 1);
  return [x / length, y / length, 1 / length];
}

const f = (n) => Number(n).toFixed(5);
const v3 = (c) => `vec3(${c.map(f).join(', ')})`;

// Linear colours shared by the shader and the software still.
// Clear coastal water takes red first; its body colour is light scattered back out.
const LOOK = Object.freeze({
  absorb: [0.4, 0.075, 0.11],
  body: [0.008, 0.14, 0.16],
  sun: [1, 0.62, 0.3],
  dome: [0.58, 0.64, 0.7],
  horizon: [0.96, 0.62, 0.38],
  middle: [0.2, 0.4, 0.56],
  zenith: [0.035, 0.13, 0.27],
  haze: [0.86, 0.6, 0.42],
  chalk: [0.8, 0.84, 0.8],
  frost: [0.7, 0.82, 0.78],
});

const vertex = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`;

// Every pixel follows its own ray from the eye: to the sky, to the water, or to
// sand and glass where the water has been pushed aside. Light is computed in
// linear units and encoded at the end.
const fragment = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform vec2 pixels;
uniform float aspect;
uniform float phase;
uniform float flow;
uniform float sunlight;
uniform float parted;
uniform vec3 sunDir;
uniform vec3 glassTint;
uniform vec3 sandTint;
uniform vec4 zone;
uniform vec4 bayRect;
uniform vec4 bedRect;
uniform vec2 bayCells;
uniform sampler2D surfaceMap;
uniform sampler2D flowMap;
uniform sampler2D bedMap;
uniform sampler2D noiseMap;
uniform sampler2D labelMap;
uniform vec4 stones[5];
uniform vec4 stoneTurn[5];
out vec4 color;

const float EYE = ${f(EYE)};
const float FOCAL = ${f(FOCAL)};
const float HORIZON = ${f(HORIZON)};
const float DEPTH = ${f(STILL_DEPTH)};
const float FAR = ${f(FAR)};
const float CEILING = ${f(SURFACE_CEILING)};
const float TAU = 6.28318530718;
const vec3 ABSORB = ${v3(LOOK.absorb)};
const vec3 BODY = ${v3(LOOK.body)};
const vec3 SUN = ${v3(LOOK.sun)};
const vec3 DOME = ${v3(LOOK.dome)};
${swellSource}

vec3 skyAt(vec3 d) {
  float up = clamp(d.y, 0., 1.);
  vec3 horizon = ${v3(LOOK.horizon)}, middle = ${v3(LOOK.middle)}, zenith = ${v3(LOOK.zenith)};
  vec3 c = mix(horizon, middle, smoothstep(0., .36, up));
  c = mix(c, zenith, smoothstep(.3, 1., up));
  float toSun = max(dot(d, sunDir), 0.);
  c += SUN * (.1 * pow(toSun, 10.) + .55 * pow(toSun, 300.)) * (.35 + .65 * sunlight);
  return c;
}
float sunDisc(vec3 d) {
  return smoothstep(.99982, .9999, dot(d, sunDir));
}

float reliefAt(vec2 p) {
  return texture(bedMap, (p - bedRect.xy) * bedRect.zw).r;
}
// The bay is solved on a coarse grid. A plain lookup is enough to find a
// crossing; a cubic blend of its cells gives the smooth surface that is drawn.
vec4 bayCoarse(vec2 p) {
  return texture(surfaceMap, (p - bayRect.xy) * bayRect.zw);
}
vec4 bayAt(vec2 p) {
  vec2 st = (p - bayRect.xy) * bayRect.zw * bayCells - .5;
  vec2 cell = floor(st), t = st - cell;
  vec2 w0 = (1. - t) * (1. - t) * (1. - t) / 6., w1 = (4. - 6. * t * t + 3. * t * t * t) / 6.;
  vec2 w3 = t * t * t / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (cell + w1 / g0 - .5) / bayCells, b = (cell + w3 / g1 + 1.5) / bayCells;
  return (texture(surfaceMap, vec2(a.x, a.y)) * g0.x + texture(surfaceMap, vec2(b.x, a.y)) * g1.x) * g0.y
    + (texture(surfaceMap, vec2(a.x, b.y)) * g0.x + texture(surfaceMap, vec2(b.x, b.y)) * g1.x) * g1.y;
}
// The sand shelves away beyond the bay.
float sandAt(vec2 p) {
  return -DEPTH - .2 * max(0., p.y - 13.6);
}
float carry(float depth) {
  return smoothstep(.01, .3, depth);
}
float waterLevel(vec2 p) {
  vec4 s = bayAt(p);
  return s.r + swellHeight(p, phase) * carry(s.g);
}
// The first thing a descending ray meets: water where it stands, otherwise glass or sand.
float topOf(vec4 s, vec2 p, out float depth) {
  float bed = sandAt(p) + reliefAt(p);
  float top = s.r + swellHeight(p, phase) * carry(s.g);
  depth = s.g > .012 ? max(0., top - bed) : 0.;
  return depth > 0. ? top : bed;
}
float topAt(vec2 p, out float depth) {
  return topOf(bayAt(p), p, depth);
}
float topCoarse(vec2 p, out float depth) {
  return topOf(bayCoarse(p), p, depth);
}

// Light focused by the ruffled surface onto the bed.
float caustic(vec2 p) {
  vec2 q = mod(p * 1.15, TAU) - 250., i = q;
  float c = 1.;
  for (int n = 0; n < 3; n++) {
    float t = TAU * phase * (n == 0 ? -2. : n == 1 ? -1. : 1.) + float(n) * 1.7;
    i = q + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1. / length(vec2(q.x / (sin(i.x + t) / .0052), q.y / (cos(i.y + t) / .0052)));
  }
  c = 1.17 - pow(c / 3., 1.4);
  return pow(abs(c), 8.);
}

// Wind ruffles: two layers of the slope texture, drifting across each other.
vec2 ruffle(vec2 p, float lod) {
  vec2 a = textureLod(noiseMap, p * .31 + phase * vec2(1., -2.), lod).rg - .5;
  vec2 q = vec2(.83 * p.x - .56 * p.y, .56 * p.x + .83 * p.y);
  vec2 b = textureLod(noiseMap, q * .93 + phase * vec2(-2., 3.), lod + 1.6).rg - .5;
  return a + .7 * vec2(.83 * b.x + .56 * b.y, .83 * b.y - .56 * b.x);
}

// Low sun over a raised bank or a slab leaves the floor beyond it in shade.
float sunShade(vec3 q) {
  float shade = 0.;
  for (int i = 1; i <= 5; i++) {
    float s = .09 * float(i * i) + .08 * float(i);
    vec3 p = q + sunDir * s;
    float depth;
    float top = topCoarse(p.xz, depth);
    shade = max(shade, smoothstep(0., .1 + .09 * s, top - p.y));
  }
  return 1. - shade;
}

// The engraved symbol and caption of a menu slab. Returns its coverage and
// the slope of its cut edge.
float engravingAt(vec2 p, float foot, float footAlong, out vec2 bevel, out float piece) {
  bevel = vec2(0.);
  piece = 0.;
  for (int i = 0; i < 5; i++) {
    vec4 stone = stones[i], turn = stoneTurn[i];
    vec2 rel = p - stone.xy;
    vec2 local = vec2(rel.x * turn.x + rel.y * turn.y, rel.y * turn.x - rel.x * turn.y) / stone.zw;
    if (abs(local.x) > 1.15 || abs(local.y) > 1.15) continue;
    piece = float(i);
    if (turn.w < 0.) return 0.;
    vec2 cell = vec2(local.x / ${f(2 * LABEL.across)} + .5, .5 - local.y / ${f(2 * LABEL.along)});
    if (cell.x <= 0. || cell.x >= 1. || cell.y <= 0. || cell.y >= 1.) return 0.;
    vec2 texel = vec2(${f(2 * LABEL.across)} * stone.z / ${f(LABEL.width)}, ${f(2 * LABEL.along)} * stone.w / ${f(LABEL.height)});
    float lod = max(0., log2(max(foot / texel.x, footAlong / texel.y)) - .6);
    vec2 uv = vec2(cell.x, (turn.w + cell.y) / 3.);
    vec2 reach = vec2(1.5 / ${f(LABEL.width)}, 1.5 / ${f(3 * LABEL.height)}) * exp2(lod);
    float mark = textureLod(labelMap, uv, lod).a;
    vec2 cut = vec2(
      textureLod(labelMap, uv + vec2(reach.x, 0.), lod).a - textureLod(labelMap, uv - vec2(reach.x, 0.), lod).a,
      textureLod(labelMap, uv - vec2(0., reach.y), lod).a - textureLod(labelMap, uv + vec2(0., reach.y), lod).a);
    bevel = vec2(cut.x * turn.x - cut.y * turn.y, cut.x * turn.y + cut.y * turn.x);
    return mark;
  }
  return 0.;
}

// Sand and sea glass. 'cover' is the depth of water above the point; 'wet' is
// how recently an exposed point was under water.
vec3 shadeBed(vec3 q, vec3 rd, float cover, float wet, float foot) {
  bool sunk = cover > 0.;
  float footAlong = foot * max(1., q.z / (EYE + DEPTH));
  float r = reliefAt(q.xz);
  float e = max(.012, 1.5 * foot);
  vec2 rise = vec2(reliefAt(q.xz + vec2(e, 0.)) - reliefAt(q.xz - vec2(e, 0.)),
    reliefAt(q.xz + vec2(0., e)) - reliefAt(q.xz - vec2(0., e))) / (2. * e);
  float glass = smoothstep(.002, .012, r);
  float lod = max(0., log2(330. * sqrt(foot * footAlong)));
  vec4 grain = textureLod(noiseMap, q.xz * 1.3, lod);
  vec4 speck = textureLod(noiseMap, q.xz * 5.7 + .31, lod + 2.1);

  // Sand: ripple marks about a hand apart, fading where they are finer than the pixels.
  float bend = .85 * q.x + .8 * grain.a + 1.1 * sin(.33 * q.x + .7 * q.z);
  float marks = (1. - smoothstep(.16, .7, 36. * footAlong / TAU * 2.)) * (.55 + .9 * grain.a);
  float wave = 36. * (q.z + .16 * sin(bend) + .1 * grain.a);
  vec2 sandSlope = marks * .24 * cos(wave) * vec2(.2 * cos(bend), 1.) + .1 * (speck.rg - .5);
  vec3 sandColor = sandTint * (.84 + .2 * grain.a + .1 * (speck.a - .5)) * (1. + .06 * marks * sin(wave));
  // A slab scours a shallow moat and shades the sand at its foot.
  float beside = max(max(reliefAt(q.xz + vec2(.09, .06)), reliefAt(q.xz + vec2(-.09, .06))),
    max(reliefAt(q.xz + vec2(.06, -.09)), reliefAt(q.xz + vec2(-.06, -.09))));
  float contact = 1. - .34 * (1. - glass) * smoothstep(0., .14, beside - r);
  sandColor *= mix(1., .5, wet * (1. - .35 * float(sunk)));

  // Glass: frosted and pale when dry, clear and dark when wet or under water.
  vec2 bevel;
  float piece;
  float mark = glass > .01 ? engravingAt(q.xz, foot, footAlong, bevel, piece) : 0.;
  vec3 tint = mix(glassTint, glassTint.gbr, .1 * sin(2.1 * piece + .4)) * (.9 + .2 * fract(.37 * piece));
  float wetGlass = sunk ? 1. : smoothstep(.12, .7, wet);
  vec3 clear = tint * (.8 + .2 * grain.a);
  vec3 frost = mix(tint, ${v3(LOOK.frost)}, .36) * (.88 + .2 * speck.a);
  vec3 glassColor = mix(frost, clear, wetGlass);
  // The rim is thin enough to pass light from behind.
  float crown = max(.05, stoneTurn[int(piece)].z);
  float thin = 1. - smoothstep(.0, .8 * crown, r);
  glassColor += tint * thin * (.35 + .55 * sunlight) * mix(.5, 1., wetGlass);
  vec2 glassSlope = rise + mix(.1, .02, wetGlass) * (speck.rg - .5) + (sunk ? 0. : .5) * bevel;

  vec3 N = normalize(vec3(-mix(sandSlope, glassSlope, glass), 1.).xzy);
  vec3 albedo = mix(sandColor, glassColor, glass);
  float shadow = (!sunk && parted > .5) ? sunShade(q) : 1.;
  float toSun = max(dot(N, sunDir), 0.);
  vec3 sunLight = SUN * 3.1 * sunlight;
  vec3 light;
  if (sunk) {
    // Refraction steepens the low sun, and the surface focuses it into moving bands.
    vec3 fade = exp(-ABSORB * cover * 1.3);
    float bands = caustic(q.xz) * (1. - smoothstep(.5, 1.6, 2. * footAlong)) * smoothstep(.02, .3, cover);
    light = (DOME * (.62 + .3 * N.y) + sunLight * (.16 + .5 * toSun) * (.3 + 2.4 * bands)) * fade;
  } else {
    light = DOME * (.5 + .5 * N.y) + sunLight * toSun * shadow;
  }
  vec3 col = albedo * light * contact;

  vec3 R = reflect(rd, N);
  R.y = abs(R.y);
  vec3 mirror = skyAt(R);
  float cutEdge = clamp(2.4 * length(bevel), 0., 1.);
  if (!sunk && mark + cutEdge > .003) {
    // Chalk has settled in the cut. It shows once the water has left the face.
    col *= 1. - .55 * cutEdge * (1. - .7 * mark);
    col = mix(col, ${v3(LOOK.chalk)} * light * mix(1., .8, wetGlass), mark);
  }

  if (!sunk) {
    // A wet surface carries a film that mirrors the sky and the sun.
    float gloss = mix(wet * .92, mix(.12, 1., wetGlass), glass);
    float facing = max(dot(N, -rd), 0.);
    float film = (.03 + .72 * pow(1. - facing, 5.)) * gloss;
    float glint = pow(max(dot(R, sunDir), 0.), mix(30., 520., gloss)) * mix(.4, 9., gloss);
    col = mix(col, mirror, film) + sunLight * glint * shadow * (.25 + .75 * gloss);
  }
  return col;
}

// Follow the refracted ray down to sand or glass, or out through the far side
// of a thin bank. 'path' is the length travelled through water.
vec3 underwater(vec3 P, vec3 T, float depth, float foot, out float path) {
  float stride = clamp(depth * .3, .025, .2);
  float s = 0., before = depth;
  vec3 q = P;
  int found = 0;
  for (int i = 0; i < 10; i++) {
    s += stride;
    q = P + T * s;
    float clearance = q.y - sandAt(q.xz) - reliefAt(q.xz);
    if (clearance <= 0.) {
      s -= stride * clearance / (clearance - before);
      q = P + T * s;
      found = 1;
      break;
    }
    before = clearance;
    if (parted > .5) {
      vec4 here = bayCoarse(q.xz);
      if (here.g < .012 || q.y > here.r + .05) {
        found = 2;
        break;
      }
    }
    stride *= 1.3;
  }
  path = s;
  vec3 body = BODY * (.45 + .55 * sunlight);
  vec3 seen = body;
  if (found == 1) seen = shadeBed(q, T, max(.001, P.y - q.y), 1., foot);
  else if (found == 2) {
    // Out through the far side: a rising ray leaves a thin crest into the sky,
    // a falling one comes out over the wet floor of the channel.
    vec3 floorColor = sandTint * (DOME * .6 + SUN * sunlight * .2) * .55;
    seen = mix(skyAt(normalize(vec3(T.x, .1 + .4 * abs(T.y), T.z))) * .8, floorColor, smoothstep(-.1, .1, -T.y));
  }
  return seen * exp(-ABSORB * s) + body * (1. - exp(-.42 * s));
}

float foamCover(vec2 p, float mass, float lod) {
  float raft = textureLod(noiseMap, p * .23 + .3, lod).a;
  float cells = textureLod(noiseMap, p * .85, lod).b;
  float small = textureLod(noiseMap, p * 2.4 + .37, lod + 1.2).b;
  float supply = mass + .7 * (raft - .5);
  float lace = smoothstep(.2, .5, supply), solid = smoothstep(.46, .86, supply);
  return clamp(lace * (1. - solid) * (.25 + .75 * max(cells, small)) + solid * (.78 + .22 * small), 0., 1.);
}

vec3 shadeWater(vec3 P, vec3 rd, float depth, float foot) {
  vec2 uv = (P.xz - bayRect.xy) * bayRect.zw;
  vec4 state = bayAt(P.xz);
  vec4 drift = texture(flowMap, uv);
  float e = max(.08, 2. * foot);
  vec2 slope = vec2(waterLevel(P.xz + vec2(e, 0.)) - waterLevel(P.xz - vec2(e, 0.)),
    waterLevel(P.xz + vec2(0., e)) - waterLevel(P.xz - vec2(0., e))) / (2. * e);
  float footAlong = foot * max(1., P.z / EYE);
  float lod = max(0., log2(79. * sqrt(foot * footAlong)));
  float wind = drift.b * parted;
  // A thin wedge of water lies along the sand; it has no steep face of its own.
  slope *= mix(1., smoothstep(.015, .2, depth), parted);
  vec2 fine = ruffle(P.xz, lod) * (.2 + .9 * wind) * smoothstep(0., .1, depth);
  vec3 N = normalize(vec3(-(slope.x + fine.x), 1., -(slope.y + fine.y)));
  // A visible point cannot face away from the eye.
  float turned = dot(N, -rd);
  if (turned < .04) N = normalize(N - rd * (.04 - turned));
  float facing = max(dot(N, -rd), 0.);
  // Thin water is too broken by the sand beneath it to hold a clear reflection.
  float fresnel = (.02 + .98 * pow(1. - facing, 5.)) * mix(1., .25 + .75 * smoothstep(.03, .35, depth), parted);
  vec3 R = reflect(rd, N);
  float downward = smoothstep(0., .3, -R.y);
  R.y = abs(R.y);
  // Ripples too fine to see smear the sun's image into a column of glitter.
  float across = R.x * sunDir.z - R.z * sunDir.x, above = R.y - sunDir.y;
  float calm = smoothstep(3., 34., P.z);
  float glitter = exp(-across * across / mix(.006, .0007, calm) - above * above / .035) * step(0., R.z);
  vec3 mirror = skyAt(R) + SUN * sunlight * (mix(1.6, 4.5, calm) * glitter + 22. * pow(max(dot(R, sunDir), 0.), 1100.));
  // A face turned downwards mirrors the wet floor of the channel, not the sky.
  mirror = mix(mirror, sandTint * DOME * .55, downward);
  float path;
  vec3 below = underwater(P, refract(rd, N, .75), depth, foot, path);
  vec3 col = mix(below, mirror, fresnel);
  // Sunlight carried through a raised, thin crest.
  float lift = smoothstep(.06, .55, P.y);
  col += vec3(.03, .46, .36) * lift * pow(max(dot(rd, sunDir), 0.), 3.) * (1. - fresnel) * sunlight;

  // Whitewater: the solver's bubbles ride the current; a fringe forms where thin water runs over sand.
  float mass = state.b * parted;
  float speed = length(drift.rg);
  mass = max(mass, parted * (1. - smoothstep(.0, .04, depth)) * smoothstep(.2, .9, speed) * .5
    * (1. - smoothstep(.002, .02, reliefAt(P.xz))));
  if (mass > .004) {
    float first = fract(.5 * flow), second = fract(.5 * flow + .5);
    float flod = max(0., log2(218. * sqrt(foot * footAlong)));
    float cover = mix(foamCover(P.xz - drift.rg * first * .8, mass, flod),
      foamCover(P.xz - drift.rg * second * .8, mass, flod), abs(2. * first - 1.));
    vec3 froth = vec3(.72, .8, .82) * DOME * 1.5 + SUN * sunlight * (.25 + .9 * max(dot(N, sunDir), 0.));
    col = mix(col, froth, cover);
  }
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / pixels;
  vec3 dir = vec3((uv.x - .5) * aspect / FOCAL, (uv.y - (1. - HORIZON)) / FOCAL, 1.);
  vec3 rd = normalize(dir);
  float drop = -dir.y;
  vec3 col;
  if (drop <= .0001) {
    col = skyAt(rd) + vec3(1., .93, .78) * sunDisc(rd) * 3.;
  } else {
    float z = EYE / drop;
    bool found = false;
    float nearest = 0.;
    if (parted > .5) {
      float from = max(max(.6, (EYE - CEILING) / drop), zone.y);
      float to = min(min((EYE + DEPTH) / drop, FAR + .5), zone.w);
      float xa = dir.x * from, xb = dir.x * to;
      if (from < to && max(xa, xb) > zone.x && min(xa, xb) < zone.z) {
        float depth;
        float growth = pow(to / from, 1. / 48.);
        float lo = from;
        float gap = EYE - drop * lo - topCoarse(vec2(dir.x * lo, lo), depth);
        if (gap > 0.) {
          nearest = to;
          float hi = lo, closest = 1e3, grazed = lo;
          for (int i = 0; i < 48; i++) {
            hi = lo * growth;
            gap = EYE - drop * hi - topCoarse(vec2(dir.x * hi, hi), depth);
            if (gap <= 0. && EYE - drop * hi - topAt(vec2(dir.x * hi, hi), depth) <= 0.) {
              found = true;
              break;
            }
            if (gap < closest) {
              closest = gap;
              grazed = hi;
            }
            lo = hi;
          }
          // A thin crest can pass between two samples. Look again where the ray came closest.
          if (!found && closest < .06 * grazed * (growth - 1.) + .02) {
            lo = grazed / growth;
            float span = (grazed * growth - lo) / 8.;
            for (int i = 0; i < 8; i++) {
              hi = lo + span;
              if (EYE - drop * hi - topAt(vec2(dir.x * hi, hi), depth) <= 0.) {
                found = true;
                break;
              }
              lo = hi;
            }
          }
          if (found) {
            for (int k = 0; k < 6; k++) {
              float mid = .5 * (lo + hi);
              if (EYE - drop * mid - topAt(vec2(dir.x * mid, mid), depth) > 0.) lo = mid;
              else hi = mid;
            }
            z = hi;
          }
        }
      }
    }
    if (!found) {
      // Open water: only the swell stands between the eye and the still surface.
      for (int i = 0; i < 3; i++) z = max(nearest, (EYE - swellHeight(vec2(dir.x * z, z), phase)) / drop);
    }
    vec3 P = vec3(dir.x * z, EYE - drop * z, z);
    float foot = z / (FOCAL * pixels.y);
    float depth;
    float top = topAt(P.xz, depth);
    if (depth > 0.) {
      col = shadeWater(vec3(P.x, top, P.z), rd, depth, foot);
      if (depth < .045 && parted > .5)
        col = mix(shadeBed(vec3(P.x, top - depth, P.z), rd, 0., 1., foot), col, smoothstep(.004, .045, depth));
    } else col = shadeBed(vec3(P.x, top, P.z), rd, 0., bayAt(P.xz).a, foot);
    // Dawn haze gathers towards the horizon.
    col = mix(col, ${v3(LOOK.haze)}, (1. - exp(-.006 * z)) * .6);
  }
  color = vec4(sqrt(min(col, 1.)), 1.);
}`;

// The traced picture has hard pixel edges where a bank or a slab meets what is
// behind it. A second pass finds those edges by contrast and blends along them.
const smoothing = `#version 300 es
precision highp float;
uniform sampler2D picture;
uniform vec2 texel;
out vec4 color;
float luma(vec3 c) {
  return dot(c, vec3(.299, .587, .114));
}
void main() {
  vec2 uv = gl_FragCoord.xy * texel;
  vec3 middle = texture(picture, uv).rgb;
  float nw = luma(texture(picture, uv + vec2(-1., 1.) * texel).rgb), ne = luma(texture(picture, uv + texel).rgb);
  float sw = luma(texture(picture, uv - texel).rgb), se = luma(texture(picture, uv + vec2(1., -1.) * texel).rgb);
  float m = luma(middle);
  float darkest = min(m, min(min(nw, ne), min(sw, se))), brightest = max(m, max(max(nw, ne), max(sw, se)));
  vec2 along = vec2(sw + se - nw - ne, nw + sw - ne - se);
  float shortest = min(abs(along.x), abs(along.y)) + max(.03125 * (nw + ne + sw + se), .0078125);
  along = clamp(along / shortest, -8., 8.) * texel;
  vec3 narrow = .5 * (texture(picture, uv - along / 6.).rgb + texture(picture, uv + along / 6.).rgb);
  vec3 wide = .5 * narrow + .25 * (texture(picture, uv - .5 * along).rgb + texture(picture, uv + .5 * along).rgb);
  float blended = luma(wide);
  color = vec4(blended < darkest || blended > brightest ? narrow : wide, 1.);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram(),
    finish = gl.createProgram(),
    target = gl.createFramebuffer();
  const shaders = [],
    textures = [];
  let sprayRenderer;
  function dispose() {
    if (gl.isContextLost()) return;
    sprayRenderer?.dispose();
    for (const texture of textures) gl.deleteTexture(texture);
    for (const shader of shaders) gl.deleteShader(shader);
    gl.deleteFramebuffer(target);
    gl.deleteProgram(program);
    gl.deleteProgram(finish);
  }
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = compile(gl, type, source);
      shaders.push(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const detail = shaders.map((shader) => gl.getShaderInfoLog(shader)).join('\n');
      throw new Error(gl.getProgramInfoLog(program) || detail || 'Could not link the water shader.');
    }
    gl.useProgram(program);
    const uniform = (name) => gl.getUniformLocation(program, name);
    const locations = Object.fromEntries(
      [
        'pixels',
        'aspect',
        'phase',
        'flow',
        'sunlight',
        'parted',
        'sunDir',
        'glassTint',
        'sandTint',
        'zone',
        'bayRect',
        'bedRect',
        'bayCells',
        'stones',
        'stoneTurn',
      ].map((name) => [name, uniform(name)]),
    );
    // Texture units: 0 surface, 1 flow, 2 bed relief, 3 noise, 4 labels.
    function makeTexture(unit, name, filter, wrap) {
      const texture = gl.createTexture();
      textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
      gl.uniform1i(uniform(name), unit);
      return texture;
    }
    makeTexture(0, 'surfaceMap', gl.LINEAR, gl.CLAMP_TO_EDGE);
    makeTexture(1, 'flowMap', gl.LINEAR, gl.CLAMP_TO_EDGE);
    makeTexture(2, 'bedMap', gl.LINEAR, gl.CLAMP_TO_EDGE);
    makeTexture(3, 'noiseMap', gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
    const tile = noiseTile();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, tile.width, tile.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, tile.data);
    gl.generateMipmap(gl.TEXTURE_2D);
    makeTexture(4, 'labelMap', gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    sprayRenderer = createSprayRenderer(gl);
    // The sea is traced into a texture, then smoothed onto the canvas.
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, smoothing],
    ]) {
      const shader = compile(gl, type, source);
      shaders.push(shader);
      gl.attachShader(finish, shader);
    }
    gl.linkProgram(finish);
    if (!gl.getProgramParameter(finish, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(finish) || 'Could not link the smoothing shader.');
    const picture = gl.createTexture();
    textures.push(picture);
    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, picture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.useProgram(finish);
    gl.uniform1i(gl.getUniformLocation(finish, 'picture'), 5);
    const texel = gl.getUniformLocation(finish, 'texel');
    gl.useProgram(program);
    let pictureWidth = 0,
      pictureHeight = 0;
    function aimAtPicture() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      if (pictureWidth === canvas.width && pictureHeight === canvas.height) return;
      pictureWidth = canvas.width;
      pictureHeight = canvas.height;
      gl.activeTexture(gl.TEXTURE5);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, pictureWidth, pictureHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('Could not create the picture target.');
    }

    let scene = null,
      cols = 0,
      rows = 0,
      surface,
      flow,
      resting = false;
    const zone = new Float32Array(4);
    const stoneValues = new Float32Array(20),
      turnValues = new Float32Array(20);

    function uploadBay(parting) {
      if (parting.cols !== cols || parting.rows !== rows) {
        cols = parting.cols;
        rows = parting.rows;
        surface = new Float32Array(cols * rows * 4);
        flow = new Float32Array(cols * rows * 4);
        resting = false;
      }
      if (!parting.active && resting) return;
      parting.pack(surface, flow);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, rows, 0, gl.RGBA, gl.FLOAT, surface);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cols, rows, 0, gl.RGBA, gl.FLOAT, flow);
      resting = !parting.active;
    }

    return {
      setScene(next) {
        scene = next;
        const { bed } = scene;
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE2);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, bed.width, bed.height, 0, gl.RED, gl.FLOAT, bed.data);
        gl.uniform4f(locations.bedRect, bed.x0, bed.z0, 1 / (bed.x1 - bed.x0), 1 / (bed.z1 - bed.z0));
        gl.activeTexture(gl.TEXTURE4);
        if (scene.labels) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, scene.labels);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        gl.generateMipmap(gl.TEXTURE_2D);
        scene.stones.forEach((stone, i) => {
          stoneValues.set([stone.x, stone.z, stone.a, stone.b], 4 * i);
          turnValues.set([stone.cos, stone.sin, stone.crown, stone.label], 4 * i);
        });
        gl.uniform4fv(locations.stones, stoneValues);
        gl.uniform4fv(locations.stoneTurn, turnValues);
        resting = false;
      },
      // Milliseconds to trace a million pixels of parted water. Two patch sizes
      // are timed so the fixed cost of reading a pixel back cancels out. Zero
      // when the clock is too coarse to tell.
      cost(phase, options, parting) {
        const small = 96,
          large = 288,
          pixel = new Uint8Array(4);
        if (!scene || !parting || canvas.width < large || canvas.height < large) return 0;
        const time = (side) => {
          const start = performance.now();
          for (let i = 0; i < 2; i++) {
            this.draw(phase, options, parting, null, side);
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          }
          return (performance.now() - start) / 2;
        };
        time(small);
        const base = time(small),
          full = time(large);
        return Math.max(0, full - base) / ((large * large - small * small) / 1e6);
      },
      draw(phase, options, parting, spray, probe = 0) {
        if (!scene || !parting) return;
        const aspect = canvas.width / canvas.height;
        gl.useProgram(program);
        if (probe) gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        else aimAtPicture();
        uploadBay(parting);
        let parted = parting.active && parting.disturbed(zone);
        if (probe) {
          zone.set([-parting.extent, parting.near, parting.extent, FAR]);
          parted = true;
        }
        gl.viewport(0, 0, probe || canvas.width, probe || canvas.height);
        gl.uniform2f(locations.pixels, probe || canvas.width, probe || canvas.height);
        gl.uniform1f(locations.aspect, aspect);
        gl.uniform1f(locations.phase, phase);
        gl.uniform1f(locations.flow, parting.time);
        gl.uniform1f(locations.sunlight, options.sunlight / 100);
        gl.uniform1f(locations.parted, parted ? 1 : 0);
        gl.uniform3fv(locations.sunDir, sunDirection(aspect));
        gl.uniform3fv(locations.glassTint, rgb(options.glassTint).map((c) => c * c));
        gl.uniform3fv(locations.sandTint, rgb(options.sandColor).map((c) => c * c));
        gl.uniform4fv(locations.zone, zone);
        gl.uniform4f(
          locations.bayRect,
          -parting.extent - 0.5 * parting.dx,
          parting.near - 0.5 * parting.dz,
          1 / (cols * parting.dx),
          1 / (rows * parting.dz),
        );
        gl.uniform2f(locations.bayCells, cols, rows);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (probe) return;
        sprayRenderer.draw(spray, parting, options.sunlight / 100, aspect);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.useProgram(finish);
        gl.uniform2f(texel, 1 / canvas.width, 1 / canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Software still, for a browser without WebGL2. It traces the same scene with
// the same colours at a lower resolution: one refraction step instead of a
// march, and no moving foam or spray.
const TAU = Math.PI * 2;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;

function skyInto(out, dx, dy, dz, sun, strength) {
  const up = clamp01(dy);
  const low = smooth(0, 0.36, up),
    high = smooth(0.3, 1, up);
  const toSun = Math.max(0, dx * sun[0] + dy * sun[1] + dz * sun[2]);
  const glow = (0.1 * toSun ** 10 + 0.55 * toSun ** 300) * (0.35 + 0.65 * strength);
  for (let c = 0; c < 3; c++)
    out[c] = mix(mix(LOOK.horizon[c], LOOK.middle[c], low), LOOK.zenith[c], high) + LOOK.sun[c] * glow;
  return out;
}

function caustic(x, z, phase) {
  const qx = ((((x * 1.15) % TAU) + TAU) % TAU) - 250,
    qz = ((((z * 1.15) % TAU) + TAU) % TAU) - 250;
  let ix = qx,
    iz = qz,
    c = 1;
  for (let n = 0; n < 3; n++) {
    const t = TAU * phase * (n === 0 ? -2 : n === 1 ? -1 : 1) + n * 1.7;
    const nx = qx + Math.cos(t - ix) + Math.sin(t + iz),
      nz = qz + Math.sin(t - iz) + Math.cos(t + ix);
    ix = nx;
    iz = nz;
    c += 1 / Math.hypot(qx / (Math.sin(ix + t) / 0.0052), qz / (Math.cos(iz + t) / 0.0052));
  }
  return Math.abs(1.17 - (c / 3) ** 1.4) ** 8;
}

export function paintStill(ctx, scene, phase, options, parting) {
  const { width: w, height: h } = ctx.canvas;
  const aspect = w / h;
  const image = ctx.createImageData(w, h),
    data = image.data;
  const sun = sunDirection(aspect),
    strength = options.sunlight / 100;
  const tint = rgb(options.glassTint).map((c) => c * c),
    sand = rgb(options.sandColor).map((c) => c * c);
  const zone = new Float32Array(4);
  const parted = Boolean(parting?.active && parting.disturbed(zone));
  const { bed } = scene;
  if (scene.labels && !scene.labelPixels) {
    scene.labelPixels = scene.labels.getContext('2d').getImageData(0, 0, LABEL.width, 3 * LABEL.height).data;
  }
  const marks = scene.labelPixels;
  const column = {},
    noiseA = [0, 0, 0, 0],
    noiseB = [0, 0, 0, 0];
  const sky = [0, 0, 0],
    reflected = [0, 0, 0],
    ground = [0, 0, 0],
    water = [0, 0, 0];
  let depthHere = 0;

  function relief(x, z) {
    const u = ((x - bed.x0) / (bed.x1 - bed.x0)) * bed.width - 0.5,
      v = ((z - bed.z0) / (bed.z1 - bed.z0)) * bed.height - 0.5;
    if (u < 0 || v < 0 || u >= bed.width - 1 || v >= bed.height - 1) return 0;
    const iu = Math.floor(u),
      iv = Math.floor(v),
      i = iv * bed.width + iu;
    const top = mix(bed.data[i], bed.data[i + 1], u - iu),
      bottom = mix(bed.data[i + bed.width], bed.data[i + bed.width + 1], u - iu);
    return mix(top, bottom, v - iv);
  }
  const sandAt = (z) => -STILL_DEPTH - 0.2 * Math.max(0, z - 13.6);
  function bay(x, z) {
    if (parted) {
      parting.sample(x, z, column);
      column.level = drawnLevel(column.level);
    } else {
      column.level = 0;
      column.h = STILL_DEPTH;
      column.foam = 0;
      column.wetness = 1;
    }
    return column;
  }
  const level = (x, z) => {
    const s = bay(x, z);
    return s.level + swellHeight(x, z, phase) * swellCarry(s.h);
  };
  function top(x, z) {
    const floor = sandAt(z) + relief(x, z);
    const s = bay(x, z);
    const surface = s.level + swellHeight(x, z, phase) * swellCarry(s.h);
    depthHere = s.h > 0.012 ? Math.max(0, surface - floor) : 0;
    return depthHere > 0 ? surface : floor;
  }
  function sunShade(x, y, z) {
    let shade = 0;
    for (let i = 1; i <= 3; i++) {
      const s = 0.2 * i * i + 0.1 * i;
      const above = top(x + sun[0] * s, z + sun[2] * s) - (y + sun[1] * s);
      shade = Math.max(shade, smooth(0, 0.1 + 0.09 * s, above));
    }
    return 1 - shade;
  }
  function engraving(x, z, piece) {
    piece.index = 0;
    piece.crown = 0.2;
    for (let i = 0; i < scene.stones.length; i++) {
      const stone = scene.stones[i];
      const rx = x - stone.x,
        rz = z - stone.z;
      const lx = (rx * stone.cos + rz * stone.sin) / stone.a,
        lz = (rz * stone.cos - rx * stone.sin) / stone.b;
      if (Math.abs(lx) > 1.15 || Math.abs(lz) > 1.15) continue;
      piece.index = i;
      piece.crown = stone.crown;
      if (stone.label < 0 || !marks) return 0;
      const cx = lx / (2 * LABEL.across) + 0.5,
        cy = 0.5 - lz / (2 * LABEL.along);
      if (cx <= 0 || cx >= 1 || cy <= 0 || cy >= 1) return 0;
      const px = Math.min(LABEL.width - 1, Math.floor(cx * LABEL.width)),
        py = Math.min(3 * LABEL.height - 1, Math.floor((stone.label + cy) * LABEL.height));
      return marks[4 * (py * LABEL.width + px) + 3] / 255;
    }
    return 0;
  }
  const piece = { index: 0, crown: 0.2 };

  // Sand and sea glass, as in the shader.
  function shadeBed(out, x, y, z, rx, ry, rz, cover, wet, foot) {
    const sunk = cover > 0;
    const footAlong = foot * Math.max(1, z / (EYE + STILL_DEPTH));
    const r = relief(x, z),
      e = Math.max(0.012, 1.5 * foot);
    const riseX = (relief(x + e, z) - relief(x - e, z)) / (2 * e),
      riseZ = (relief(x, z + e) - relief(x, z - e)) / (2 * e);
    const glass = smooth(0.002, 0.012, r);
    const grain = sampleNoise(x * 1.3, z * 1.3, noiseA),
      speck = sampleNoise(x * 5.7 + 0.31, z * 5.7 + 0.31, noiseB);
    const bend = 0.85 * x + 0.8 * grain[3] + 1.1 * Math.sin(0.33 * x + 0.7 * z);
    const ripples = (1 - smooth(0.16, 0.7, ((36 * footAlong) / TAU) * 2)) * (0.55 + 0.9 * grain[3]);
    const wave = 36 * (z + 0.16 * Math.sin(bend) + 0.1 * grain[3]);
    const sandX = ripples * 0.24 * Math.cos(wave) * 0.2 * Math.cos(bend),
      sandZ = ripples * 0.24 * Math.cos(wave);
    const sandShade =
      (0.84 + 0.2 * grain[3] + 0.1 * (speck[3] - 0.5)) *
      (1 + 0.06 * ripples * Math.sin(wave)) *
      mix(1, 0.5, wet * (sunk ? 0.65 : 1));
    const mark = glass > 0.01 ? engraving(x, z, piece) : 0;
    const wetGlass = sunk ? 1 : smooth(0.12, 0.7, wet);
    const thin = 1 - smooth(0, 0.8 * Math.max(0.05, piece.crown), r);
    let nx = -mix(sandX, riseX, glass),
      nz = -mix(sandZ, riseZ, glass);
    const inv = 1 / Math.hypot(nx, 1, nz);
    nx *= inv;
    nz *= inv;
    const ny = inv;
    const shadow = !sunk && parted ? sunShade(x, y, z) : 1;
    const toSun = Math.max(0, nx * sun[0] + ny * sun[1] + nz * sun[2]);
    const bands = sunk ? caustic(x, z, phase) * (1 - smooth(0.5, 1.6, 2 * footAlong)) * smooth(0.02, 0.3, cover) : 0;
    // Mirror direction for the wet film.
    const dot = rx * nx + ry * ny + rz * nz;
    const mx = rx - 2 * dot * nx,
      my = Math.abs(ry - 2 * dot * ny),
      mz = rz - 2 * dot * nz;
    skyInto(sky, mx, my, mz, sun, strength);
    const gloss = mix(wet * 0.92, mix(0.12, 1, wetGlass), glass);
    const facing = Math.max(0, -dot);
    const film = sunk ? 0 : (0.03 + 0.72 * (1 - facing) ** 5) * gloss;
    const glint = sunk
      ? 0
      : Math.max(0, mx * sun[0] + my * sun[1] + mz * sun[2]) ** mix(30, 520, gloss) * mix(0.4, 9, gloss) * shadow * (0.25 + 0.75 * gloss);
    const shift = 0.1 * Math.sin(2.1 * piece.index + 0.4),
      vary = 0.9 + 0.2 * ((0.37 * piece.index) % 1);
    for (let c = 0; c < 3; c++) {
      const tinted = mix(tint[c], tint[(c + 1) % 3], shift) * vary;
      const clear = tinted * (0.8 + 0.2 * grain[3]);
      const frost = mix(tinted, LOOK.frost[c], 0.36) * (0.88 + 0.2 * speck[3]);
      const glassColor = mix(frost, clear, wetGlass) + tinted * thin * (0.35 + 0.55 * strength) * mix(0.5, 1, wetGlass);
      const sunLight = LOOK.sun[c] * 3.1 * strength;
      const light = sunk
        ? (LOOK.dome[c] * (0.62 + 0.3 * ny) + sunLight * (0.16 + 0.5 * toSun) * (0.3 + 2.4 * bands)) *
          Math.exp(-LOOK.absorb[c] * cover * 1.3)
        : LOOK.dome[c] * (0.5 + 0.5 * ny) + sunLight * toSun * shadow;
      let value = mix(sand[c] * sandShade, glassColor, glass) * light;
      if (!sunk) value = mix(value, LOOK.chalk[c] * light * mix(1, 0.8, wetGlass), mark);
      out[c] = mix(value, sky[c], film) + sunLight * glint;
    }
    return out;
  }

  function shadeWater(out, x, y, z, rx, ry, rz, depth, foot) {
    const s = bay(x, z);
    const foam = s.foam;
    const e = Math.max(0.1, 2 * foot);
    let slopeX = (level(x + e, z) - level(x - e, z)) / (2 * e),
      slopeZ = (level(x, z + e) - level(x, z - e)) / (2 * e);
    if (parted) {
      const wedge = smooth(0.015, 0.2, depth);
      slopeX *= wedge;
      slopeZ *= wedge;
    }
    const a = sampleNoise(x * 0.31 + phase, z * 0.31 - 2 * phase, noiseA);
    const fine = 0.2 * smooth(0, 0.1, depth) * (1 - smooth(6, 22, z));
    let nx = -(slopeX + fine * (a[0] - 0.5)),
      nz = -(slopeZ + fine * (a[1] - 0.5));
    let inv = 1 / Math.hypot(nx, 1, nz);
    nx *= inv;
    nz *= inv;
    let ny = inv;
    let turned = -(nx * rx + ny * ry + nz * rz);
    if (turned < 0.04) {
      nx -= rx * (0.04 - turned);
      ny -= ry * (0.04 - turned);
      nz -= rz * (0.04 - turned);
      inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      turned = -(nx * rx + ny * ry + nz * rz);
    }
    const facing = Math.max(0, turned);
    const fresnel = (0.02 + 0.98 * (1 - facing) ** 5) * (parted ? 0.25 + 0.75 * smooth(0.03, 0.35, depth) : 1);
    let mx = rx + 2 * facing * nx,
      my = ry + 2 * facing * ny;
    const mz = rz + 2 * facing * nz;
    const downward = smooth(0, 0.3, -my);
    my = Math.abs(my);
    const across = mx * sun[2] - mz * sun[0],
      above = my - sun[1];
    const calm = smooth(3, 34, z);
    const glitter = mz > 0 ? Math.exp((-across * across) / mix(0.006, 0.0007, calm) - (above * above) / 0.035) : 0;
    skyInto(reflected, mx, my, mz, sun, strength);
    // Refraction, in one step to the bed.
    const eta = 0.75,
      k = 1 - eta * eta * (1 - facing * facing);
    const bendIn = eta * facing - Math.sqrt(Math.max(0, k));
    const tx = eta * rx + bendIn * nx,
      ty = eta * ry + bendIn * ny,
      tz = eta * rz + bendIn * nz;
    const path = Math.min(3.5, depth / Math.max(0.15, -ty));
    const bx = x + tx * path,
      bz = z + tz * path;
    shadeBed(ground, bx, y - depth, bz, tx, ty, tz, Math.max(0.001, depth), 1, foot);
    const lift = smooth(0.06, 0.55, y) * Math.max(0, rx * sun[0] + ry * sun[1] + rz * sun[2]) ** 3 * (1 - fresnel) * strength;
    const crestGlow = [0.03, 0.46, 0.36];
    const b = sampleNoise(x * 0.85, z * 0.85, noiseB);
    const supply = foam + 0.7 * (sampleNoise(x * 0.23 + 0.3, z * 0.23 + 0.3, noiseA)[3] - 0.5);
    const lace = smooth(0.2, 0.5, supply),
      solid = smooth(0.46, 0.86, supply);
    const cover = foam > 0.004 ? clamp01(lace * (1 - solid) * (0.25 + 0.75 * b[2]) + solid) : 0;
    for (let c = 0; c < 3; c++) {
      const body = LOOK.body[c] * (0.45 + 0.55 * strength);
      const below = ground[c] * Math.exp(-LOOK.absorb[c] * path) + body * (1 - Math.exp(-0.42 * path));
      let mirror = reflected[c] + LOOK.sun[c] * strength * mix(1.6, 4.5, calm) * glitter;
      mirror = mix(mirror, sand[c] * LOOK.dome[c] * 0.55, downward);
      const froth = [0.72, 0.8, 0.82][c] * LOOK.dome[c] * 1.5 + LOOK.sun[c] * strength * 0.3;
      out[c] = mix(mix(below, mirror, fresnel) + crestGlow[c] * lift, froth, cover);
    }
    return out;
  }

  for (let py = 0; py < h; py++) {
    const dy = (HORIZON - (py + 0.5) / h) / FOCAL;
    for (let px = 0; px < w; px++) {
      const dx = (((px + 0.5) / w - 0.5) * aspect) / FOCAL;
      const length = Math.hypot(dx, dy, 1);
      const rx = dx / length,
        ry = dy / length,
        rz = 1 / length;
      const drop = -dy;
      let color;
      if (drop <= 0.0001) {
        color = skyInto(water, rx, ry, rz, sun, strength);
        const disc = smooth(0.99982, 0.9999, rx * sun[0] + ry * sun[1] + rz * sun[2]) * 3;
        color[0] += disc;
        color[1] += 0.93 * disc;
        color[2] += 0.78 * disc;
      } else {
        let z = EYE / drop,
          found = false,
          nearest = 0;
        if (parted) {
          const from = Math.max(0.6, (EYE - SURFACE_CEILING) / drop, zone[1]),
            to = Math.min((EYE + STILL_DEPTH) / drop, FAR + 0.5, zone[3]);
          const xa = dx * from,
            xb = dx * to;
          if (from < to && Math.max(xa, xb) > zone[0] && Math.min(xa, xb) < zone[2]) {
            const growth = (to / from) ** (1 / 40);
            let lo = from;
            if (EYE - drop * lo - top(dx * lo, lo) > 0) {
              nearest = to;
              for (let i = 0; i < 40; i++) {
                let hi = lo * growth;
                if (EYE - drop * hi - top(dx * hi, hi) <= 0) {
                  for (let k = 0; k < 5; k++) {
                    const mid = 0.5 * (lo + hi);
                    if (EYE - drop * mid - top(dx * mid, mid) > 0) lo = mid;
                    else hi = mid;
                  }
                  z = hi;
                  found = true;
                  break;
                }
                lo = hi;
              }
            }
          }
        }
        if (!found) for (let i = 0; i < 3; i++) z = Math.max(nearest, (EYE - swellHeight(dx * z, z, phase)) / drop);
        const x = dx * z,
          foot = z / (FOCAL * h);
        const surface = top(x, z),
          depth = depthHere;
        if (depth > 0) color = shadeWater(water, x, surface, z, rx, ry, rz, depth, foot);
        else color = shadeBed(water, x, surface, z, rx, ry, rz, 0, bay(x, z).wetness, foot);
        const haze = (1 - Math.exp(-0.006 * z)) * 0.6;
        for (let c = 0; c < 3; c++) color[c] = mix(color[c], LOOK.haze[c], haze);
      }
      const i = 4 * (py * w + px);
      data[i] = 255 * Math.sqrt(clamp01(color[0]));
      data[i + 1] = 255 * Math.sqrt(clamp01(color[1]));
      data[i + 2] = 255 * Math.sqrt(clamp01(color[2]));
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

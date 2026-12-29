import { EYE, FOCAL, HORIZON, surfaceHeight } from './water.js';

const LIMIT = 380;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

// Wind tears drops from the crest of each bank. They fly outwards, slow in the
// air and fall back onto the water, where each leaves a little foam.
export class WindSpray {
  constructor() {
    this.drops = [];
    this.sample = {};
    this.carry = 0;
    this.seed = 16427;
    this.side = 1;
  }

  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  emit(field, phase) {
    this.side = -this.side;
    const reach = Math.min(5.8, field.reach * 0.83);
    const surfaceGust = this.random() < 0.3;
    const lip = surfaceGust ? 1.67 + 1.18 * this.random() : 1.12 + 0.55 * this.random();
    let z = field.focus,
      source,
      exposure = -Infinity;
    // Wind strips spray most readily from a protruding shoulder. Choose among
    // neighbouring patches by their surface elevation; troughs stay sheltered.
    for (let i = 0; i < 3; i++) {
      const candidate = clamp(field.focus + (this.random() + this.random() - 1) * reach, 2.15, 13);
      const bank = field.emitter(candidate);
      const top = surfaceHeight(bank.axis + this.side * bank.width * lip, candidate, phase, field, this.sample);
      const score = (top - EYE) / candidate + (surfaceGust ? 0.18 : 0.08) * this.random();
      if (score > exposure) {
        exposure = score;
        z = candidate;
        source = bank;
      }
    }
    if (source.wind < 0.12) return;
    // Emit small veils from one breaking patch. Neighbouring drops share a
    // gust, but separate in flight according to their size and air resistance.
    const count = 2 + Math.floor(4 * this.random());
    for (let n = 0; n < count && this.drops.length < LIMIT; n++) {
      const depth = z + (this.random() - 0.5) * 0.18;
      const x = source.axis + this.side * source.width * (lip + (this.random() - 0.5) * 0.15);
      const y = surfaceHeight(x, depth, phase, field, this.sample);
      if (this.sample.h < 0.16) continue;
      const mist = this.random();
      const updraft = clamp(this.side * this.sample.dx, 0, 2.5) * source.wind;
      this.drops.push({
        x,
        y: y + 0.025,
        z: depth,
        vx: this.side * (1.25 + 1.7 * source.wind + 1.05 * this.random()),
        vy: (surfaceGust ? 0.62 : 1.45) + 1.65 * this.random() + 0.55 * source.wind + 0.82 * updraft,
        vz: (this.random() - 0.57) * 1.1,
        windX: this.side * (3.45 + 2.2 * source.wind + 0.75 * this.random()),
        updraft,
        size: 0.007 + 0.012 * this.random() + 0.009 * mist,
        age: 0,
        life: 0.53 + 0.64 * this.random(),
        mist,
      });
    }
  }

  advance(seconds, field, phase) {
    const dt = Math.min(seconds, 0.12);
    if (dt <= 0) return;
    if (field.target) {
      const pulse = 0.8 + 0.24 * Math.sin(field.time * 4.5);
      this.carry += dt * field.strength * (77 + 32 * field.sweep) * pulse;
      while (this.carry >= 1) {
        this.carry--;
        this.emit(field, phase);
      }
    } else this.carry = 0;
    let keep = 0;
    for (const drop of this.drops) {
      drop.age += dt;
      if (drop.age >= drop.life) continue;
      // Integrate linear air drag and gravity analytically for a variable frame interval.
      const drag = 1.55 + 3.15 * drop.mist;
      const relaxation = (1 - Math.exp(-drag * dt)) / drag;
      const terminalY = drop.updraft * Math.exp(-drop.age * 6) - 9.81 / drag;
      drop.x += drop.windX * dt + (drop.vx - drop.windX) * relaxation;
      drop.y += terminalY * dt + (drop.vy - terminalY) * relaxation;
      drop.z += drop.vz * relaxation;
      drop.vx += (drop.windX - drop.vx) * drag * relaxation;
      drop.vy += (terminalY - drop.vy) * drag * relaxation;
      drop.vz *= 1 - drag * relaxation;
      if (drop.y <= surfaceHeight(drop.x, drop.z, phase, field, this.sample)) {
        field.splash(drop.x, drop.z, Math.min(0.42, drop.size * (5 + 3 * Math.abs(drop.vy))));
        continue;
      }
      this.drops[keep++] = drop;
    }
    this.drops.length = keep;
  }

  clear() {
    this.drops.length = 0;
    this.carry = 0;
  }
}

const vertex = `#version 300 es
precision highp float;
in vec3 position;
in vec3 velocity;
in vec3 drop;
uniform vec2 pixels;
uniform vec4 bayRect;
uniform sampler2D surfaceMap;
out vec2 uv;
out vec2 material;
vec2 project(vec3 p) {
  return vec2(.5 + ${FOCAL} * p.x * pixels.y / (p.z * pixels.x), ${HORIZON} + ${FOCAL} * (${EYE} - p.y) / p.z);
}
void main() {
  uv = vec2((gl_VertexID & 1) == 0 ? -1. : 1., (gl_VertexID & 2) == 0 ? -1. : 1.);
  // A drop behind a nearer bank is hidden by it.
  float seen = 1.;
  for (int i = 0; i < 4; i++) {
    float along = .3 + .2 * float(i);
    vec2 ground = position.xz * along;
    float level = textureLod(surfaceMap, (ground - bayRect.xy) * bayRect.zw, 0.).r;
    if (level > ${EYE} + (position.y - ${EYE}) * along + .03) seen = 0.;
  }
  material = vec2(drop.y, drop.z * seen);
  vec2 head = project(position);
  vec2 stroke = (head - project(position - velocity * mix(.02, .075, drop.y * drop.y))) * pixels;
  float lengthPx = length(stroke);
  vec2 axis = lengthPx > .01 ? stroke / lengthPx : vec2(1., 0.);
  float scale = pixels.y / 540.;
  // The finest drops hang as a veil; heavier ones fly as short streaks.
  float veil = smoothstep(.6, 1., drop.y);
  float radius = clamp(drop.x * pixels.y * ${FOCAL} / position.z, .7 * scale, 3.2 * scale) * mix(1., 3.4, veil);
  float halfLength = radius + min(20. * scale, lengthPx * .46);
  vec2 offset = axis * halfLength * uv.x + vec2(-axis.y, axis.x) * radius * uv.y;
  vec2 point = head + offset / pixels;
  gl_Position = vec4(2. * point.x - 1., 1. - 2. * point.y, 0., 1.);
}`;
const fragment = `#version 300 es
precision mediump float;
in vec2 uv;
in vec2 material;
uniform float sunlight;
out vec4 color;
void main() {
  float r = dot(uv, uv);
  if (r >= 1.) discard;
  float veil = smoothstep(.6, 1., material.x);
  float edge = (1. - smoothstep(mix(.2, 0., veil), 1., r)) * (.6 + .4 * smoothstep(-1., .65, uv.x));
  float glint = .35 + .65 * smoothstep(-.58, .72, uv.x - .55 * uv.y);
  vec3 water = mix(vec3(.62, .84, .86), vec3(1., .96, .86), glint * clamp(.4 + .5 * sunlight, 0., 1.));
  color = vec4(water, edge * material.y * mix(.9, .2, veil));
}`;

export function createSprayRenderer(gl) {
  const program = gl.createProgram(),
    vao = gl.createVertexArray(),
    buffer = gl.createBuffer();
  const shaders = [];
  const values = new Float32Array(LIMIT * 9);
  function dispose() {
    for (const shader of shaders) gl.deleteShader(shader);
    gl.deleteVertexArray(vao);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  }
  try {
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || shaders.map((shader) => gl.getShaderInfoLog(shader)).join('\n'));
    }
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, values.byteLength, gl.DYNAMIC_DRAW);
    for (const [offset, name] of ['position', 'velocity', 'drop'].entries()) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 36, 12 * offset);
      gl.vertexAttribDivisor(location, 1);
    }
    gl.bindVertexArray(null);
    const size = gl.getUniformLocation(program, 'pixels'),
      rect = gl.getUniformLocation(program, 'bayRect'),
      light = gl.getUniformLocation(program, 'sunlight'),
      surface = gl.getUniformLocation(program, 'surfaceMap');
    return {
      // Drawn over the finished sea. The surface texture stays bound to unit 0.
      draw(spray, field, strength) {
        const count = spray?.drops.length || 0;
        if (!count) return;
        let i = 0;
        for (const p of spray.drops) {
          values[i++] = p.x;
          values[i++] = p.y;
          values[i++] = p.z;
          values[i++] = p.vx;
          values[i++] = p.vy;
          values[i++] = p.vz;
          values[i++] = p.size;
          values[i++] = p.mist;
          values[i++] = Math.min(1, p.age * 19, (p.life - p.age) * 5.2);
        }
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, values, 0, count * 9);
        gl.uniform2f(size, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform4f(
          rect,
          -field.extent - 0.5 * field.dx,
          field.near - 0.5 * field.dz,
          1 / (field.cols * field.dx),
          1 / (field.rows * field.dz),
        );
        gl.uniform1f(light, strength);
        gl.uniform1i(surface, 0);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
        gl.disable(gl.BLEND);
        gl.bindVertexArray(null);
      },
      dispose,
    };
  } catch (error) {
    gl.bindVertexArray(null);
    dispose();
    throw error;
  }
}

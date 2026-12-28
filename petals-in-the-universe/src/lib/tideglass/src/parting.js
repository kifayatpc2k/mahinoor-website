import { FAR, STILL_DEPTH, SURFACE_CEILING } from './water.js';

// Cell-centred water depth and staggered face discharges, in metres and seconds.
// The pointer supplies a pressure head. Gravity and flux through the four faces
// determine where the displaced volume goes, including when the forcing is gone.
const GRAVITY = 9.81;
const PRESSURE_RELAXATION = 0.028; // seconds of bulk damping in converging water
const Z_MIN = 0.55,
  Z_MAX = FAR;
// Wind over the pointer: the head that presses the channel dry, the lift on the
// lee of each bank and the shear that drags surface water outwards.
const CREST_KNEE = 0.8,
  CREST_ROOM = SURFACE_CEILING - 0.06 - CREST_KNEE;
const CHANNEL_SPEED = 2.6;
// A crest above this level topples: its excess spills sideways and froths.
const CREST_LIMIT = 0.85,
  SPILL_RATE = 24;
const PRESSURE_HEAD = 2.3,
  BANK_LIFT = 0.5,
  WIND_SHEAR = 1.02;
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

// Only water above the higher bed can cross a face. A receding or dry
// upstream column cannot keep sending yesterday's momentum through a stone.
function faceFlux(flux, bedStep, h0, h1, headDrop, gdt, wind, dt) {
  const left = Math.max(0, h0 - Math.max(0, bedStep));
  const right = Math.max(0, h1 + Math.min(0, bedStep));
  const h = 0.5 * (left + right);
  // Bed friction slows a thin wash much more than the moving body of a bank.
  const friction = 0.95 + (0.17 * Math.abs(flux)) / Math.max(0.0225, h * h);
  const next = clamp(
    (flux + gdt * h * headDrop + wind * Math.min(1, h / 0.14)) / (1 + dt * friction),
    -4.5 * h,
    4.5 * h,
  );
  return (next > 0 && left === 0) || (next < 0 && right === 0) ? 0 : next;
}

// A thrown bank is drawn below eye level: the tallest crests are compressed smoothly.
export function drawnLevel(level) {
  return level < CREST_KNEE ? level : CREST_KNEE + CREST_ROOM * (1 - Math.exp((CREST_KNEE - level) / CREST_ROOM));
}

function bilinear(values, i, stride, fx, fz) {
  const a = values[i] + fx * (values[i + 1] - values[i]);
  const b = values[i + stride] + fx * (values[i + stride + 1] - values[i + stride]);
  return a + fz * (b - a);
}

export class PartingWater {
  constructor(aspect, relief) {
    this.aspect = aspect;
    this.near = Z_MIN;
    this.extent = Math.max(4, 8.7 * aspect + 1.2);
    this.cols = clamp(Math.ceil((2 * this.extent) / 0.16), 71, 205);
    this.rows = 65;
    this.dx = (2 * this.extent) / (this.cols - 1);
    this.dz = (Z_MAX - Z_MIN) / (this.rows - 1);
    const crossingTime = 1 / (Math.sqrt(GRAVITY * 3.4) * Math.hypot(1 / this.dx, 1 / this.dz));
    // The damped gravity step requires dt * (dt + 2 * relaxation) < crossingTime².
    this.maxStep = Math.min(1 / 60, 0.9 * (Math.hypot(crossingTime, PRESSURE_RELAXATION) - PRESSURE_RELAXATION));
    const cells = this.rows * this.cols;
    this.bed = new Float32Array(cells);
    this.bedX = new Float32Array(cells);
    this.bedZ = new Float32Array(cells);
    this.rest = new Float32Array(cells).fill(STILL_DEPTH);
    this.bedPeak = 0;
    if (relief) {
      for (let row = 0; row < this.rows; row++) {
        for (let col = 0; col < this.cols; col++) {
          const i = row * this.cols + col;
          this.bed[i] = relief(col * this.dx - this.extent, Z_MIN + row * this.dz);
          this.rest[i] = STILL_DEPTH - this.bed[i];
          this.bedPeak = Math.max(this.bedPeak, this.bed[i]);
        }
      }
      this.gradients(this.bed, this.bedX, this.bedZ);
    }
    this.depth = this.rest.slice();
    this.restVolume = this.rest.reduce((sum, h) => sum + h, 0);
    this.normalX = new Float32Array(cells);
    this.normalZ = new Float32Array(cells);
    this.pressure = new Float32Array(cells);
    this.shear = new Float32Array(cells);
    this.axis = new Float32Array(this.rows);
    this.axisSpeed = new Float32Array(this.rows);
    this.width = new Float32Array(this.rows);
    this.wind = new Float32Array(this.rows);
    this.head = new Float32Array(cells);
    this.fluxX = new Float32Array(cells);
    this.fluxZ = new Float32Array(cells);
    this.velocityX = new Float32Array(cells);
    this.velocityZ = new Float32Array(cells);
    this.advectedX = new Float32Array(cells);
    this.advectedZ = new Float32Array(cells);
    this.available = new Float32Array(cells);
    this.foam = new Float32Array(cells);
    this.nextFoam = new Float32Array(cells);
    this.wetness = new Float32Array(cells).fill(1);
    this.foamPeak = 0;
    this.target = null;
    this.active = false;
    this.strength = 0;
    this.reach = 0;
    this.time = 0;
    this.sweep = 0;
  }

  aim(point) {
    if (!this.active) {
      this.slope = point.x / point.z;
      this.focus = point.z;
      this.reach = 0.65;
      this.newGust = true;
    }
    this.target = point;
    this.active = true;
  }

  release() {
    this.target = null;
  }

  updatePressure(dt, still) {
    const target = this.target;
    const follow = still ? 1 : 1 - Math.exp(-10 * dt);
    if (target) {
      const sweep = clamp(Math.abs(target.x - this.slope * target.z) * 1.5, 0, 1);
      this.sweep += (sweep - this.sweep) * (still ? 1 : 1 - Math.exp(-5 * dt));
      this.slope += (target.x / target.z - this.slope) * follow;
      this.focus += (target.z - this.focus) * follow;
    }
    this.strength += ((target ? 1 : 0) - this.strength) * (still ? 1 : 1 - Math.exp(-(target ? 6.2 : 4.2) * dt));
    this.reach = still ? Z_MAX : Math.min(Z_MAX, this.reach + 6.7 * dt);
    const { cols, rows, dx, dz, focus, slope, pressure } = this;
    const radius = clamp(this.aspect * (0.58 + 0.049 * focus), 0.62, 1.75);
    pressure.fill(0);
    this.shear.fill(0);
    for (let row = 0; row < rows; row++) {
      const z = Z_MIN + row * dz;
      const longitudinal =
        (1 - smooth(this.reach * 0.63, this.reach + 0.2, Math.abs(z - focus))) *
        (1 - smooth(focus + 3.9, focus + 8.6, z)) *
        (1 - smooth(13.4, Z_MAX, z));
      // Constant physical width narrows in perspective. Both banks bend with the channel.
      const aim =
        slope * (0.72 * z + 0.28 * focus) +
        0.19 * radius * (Math.sin(z * 0.73 + slope) - Math.sin(focus * 0.73 + slope));
      // A change of heading reaches the near field first. Each cross-section
      // has inertia, so a sweep bends the channel and leaves its old wake behind.
      if (still || this.newGust) {
        this.axis[row] = aim;
        this.axisSpeed[row] = 0;
      } else {
        const rate = 13 / (1 + 0.4 * Math.abs(z - focus));
        const delta = this.axis[row] - aim;
        const v = this.axisSpeed[row] + rate * delta;
        const decay = Math.exp(-rate * dt);
        // Water cannot be ploughed aside faster than a bore can run ahead of it.
        const next = aim + (delta + v * dt) * decay;
        const move = clamp(next - this.axis[row], -CHANNEL_SPEED * dt, CHANNEL_SPEED * dt);
        this.axisSpeed[row] = Math.abs(next - this.axis[row]) > CHANNEL_SPEED * dt ? move / dt : (this.axisSpeed[row] - rate * v * dt) * decay;
        this.axis[row] += move;
      }
      const centre = this.axis[row];
      const gust = 2.45 * this.time - 0.79 * Math.abs(z - focus);
      const width = radius * (0.99 + 0.067 * Math.sin(0.9 * z + slope) + 0.1 * Math.sin(gust));
      const pulse = 0.96 + 0.15 * Math.sin(gust - 0.7);
      const drive = this.strength * longitudinal * (pulse + 0.2 * this.sweep);
      this.width[row] = width;
      this.wind[row] = drive;
      if (drive < 0.0001) continue;
      const start = Math.max(0, Math.floor((centre + this.extent - 3.6 * width) / dx));
      const end = Math.min(cols - 1, Math.ceil((centre + this.extent + 3.6 * width) / dx));
      const crosswind =
        0.075 * Math.sin(0.77 * z + 1.38 * this.time) + 0.09 * clamp(this.axisSpeed[row] / 3, -1, 1);
      for (let col = start; col <= end; col++) {
        const offset = col * dx - this.extent - centre;
        const side = Math.sign(offset);
        const distance = Math.abs(offset) / (width * (1 + side * crosswind));
        const lip = Math.max(0, 1 - ((distance - 1.42) / 0.75) ** 2);
        pressure[row * cols + col] = drive * (PRESSURE_HEAD * (1 - smooth(0.18, 1.23, distance)) - BANK_LIFT * lip * lip);
        this.shear[row * cols + col] =
          side * WIND_SHEAR * drive * smooth(0, 0.78, distance) * (1 - smooth(1.42, 2.5, distance));
      }
    }
    this.newGust = false;
  }

  // Upwind transport of both horizontal momentum components. Water moving
  // through a face takes its donor's velocity with it, including across a turn.
  transportMomentum(dtX, dtZ) {
    const { cols, rows, depth, fluxX, fluxZ, velocityX, velocityZ, advectedX, advectedZ } = this;
    advectedX.fill(0);
    advectedZ.fill(0);
    for (let row = 0; row < rows; row++) {
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        const inv = 0.5 / Math.max(0.09, depth[i]);
        velocityX[i] = clamp((fluxX[i] + (col ? fluxX[i - 1] : 0)) * inv, -4.5, 4.5);
        velocityZ[i] = clamp((fluxZ[i] + (row ? fluxZ[i - cols] : 0)) * inv, -4.5, 4.5);
      }
    }
    for (let i = 0; i < depth.length; i++) {
      if (fluxX[i]) {
        const q = fluxX[i] * dtX,
          donor = q > 0 ? i : i + 1;
        const mx = q * velocityX[donor],
          mz = q * velocityZ[donor];
        advectedX[i] -= mx;
        advectedX[i + 1] += mx;
        advectedZ[i] -= mz;
        advectedZ[i + 1] += mz;
      }
      if (fluxZ[i]) {
        const q = fluxZ[i] * dtZ,
          donor = q > 0 ? i : i + cols;
        const mx = q * velocityX[donor],
          mz = q * velocityZ[donor];
        advectedX[i] -= mx;
        advectedX[i + cols] += mx;
        advectedZ[i] -= mz;
        advectedZ[i + cols] += mz;
      }
    }
  }

  step(dt) {
    const { cols, rows, depth, rest, bed, head, fluxX, fluxZ, available, pressure } = this;
    const invX = 1 / this.dx,
      invZ = 1 / this.dz;
    const dtX = dt * invX,
      dtZ = dt * invZ;
    // Converging flow raises the pressure head before the faces exchange water.
    // This damps short reflected waves as the two returning banks meet.
    for (let row = 0; row < rows; row++) {
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        const filling =
          ((col ? fluxX[i - 1] : 0) - fluxX[i]) * invX + ((row ? fluxZ[i - cols] : 0) - fluxZ[i]) * invZ;
        head[i] = depth[i] - rest[i] + pressure[i] + PRESSURE_RELAXATION * filling;
      }
    }
    // Transport momentum with the water, then accelerate each open face under
    // pressure, gravity and wind. Outer faces stay closed with zero discharge.
    this.transportMomentum(dtX, dtZ);
    for (let row = 0; row < rows; row++) {
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        if (col + 1 < cols) {
          const j = i + 1;
          const wind = dt * 0.5 * (this.shear[i] + this.shear[j]);
          fluxX[i] = faceFlux(
            fluxX[i] + 0.5 * (this.advectedX[i] + this.advectedX[j]),
            bed[j] - bed[i],
            depth[i],
            depth[j],
            head[i] - head[j],
            dtX * GRAVITY,
            wind,
            dt,
          );
        }
        if (row + 1 < rows) {
          const j = i + cols;
          fluxZ[i] = faceFlux(
            fluxZ[i] + 0.5 * (this.advectedZ[i] + this.advectedZ[j]),
            bed[j] - bed[i],
            depth[i],
            depth[j],
            head[i] - head[j],
            dtZ * GRAVITY,
            0,
            dt,
          );
        }
        const out =
          dtX * (Math.max(0, fluxX[i]) - Math.min(0, col ? fluxX[i - 1] : 0)) +
          dtZ * (Math.max(0, fluxZ[i]) - Math.min(0, row ? fluxZ[i - cols] : 0));
        available[i] = out > depth[i] ? depth[i] / out : 1;
      }
    }
    // Limit the donor once for *all* its outgoing faces. Apply each transfer
    // equally to the two cells so a dry patch cannot create or destroy water.
    for (let i = 0; i < depth.length; i++) {
      const qx = fluxX[i],
        qz = fluxZ[i];
      if (qx) fluxX[i] *= available[qx > 0 ? i : i + 1];
      if (qz) fluxZ[i] *= available[qz > 0 ? i : i + cols];
    }
    let deviation = 0,
      momentum = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        depth[i] = Math.max(
          0,
          depth[i] + dtX * ((col ? fluxX[i - 1] : 0) - fluxX[i]) + dtZ * ((row ? fluxZ[i - cols] : 0) - fluxZ[i]),
        );
        deviation = Math.max(deviation, Math.abs(depth[i] - rest[i]));
        momentum = Math.max(momentum, Math.abs(fluxX[i]), Math.abs(fluxZ[i]));
      }
    }
    return Math.max(deviation, momentum * 0.65);
  }

  spill(dt) {
    const { cols, rows, depth, bed, head, foam } = this;
    let toppling = false;
    for (let i = 0; i < depth.length; i++) {
      const excess = bed[i] + depth[i] - STILL_DEPTH - CREST_LIMIT;
      head[i] = excess > 0 ? Math.min(depth[i], Math.min(1, SPILL_RATE * dt) * excess) : 0;
      if (excess > 0) toppling = true;
    }
    if (!toppling) return;
    for (let row = 1; row < rows - 1; row++) {
      for (let col = 1, i = row * cols + 1; col < cols - 1; col++, i++) {
        const moved = head[i];
        if (!moved) continue;
        depth[i] -= moved;
        depth[i - 1] += 0.25 * moved;
        depth[i + 1] += 0.25 * moved;
        depth[i - cols] += 0.25 * moved;
        depth[i + cols] += 0.25 * moved;
        foam[i] = Math.min(1, foam[i] + 4 * moved);
      }
    }
  }

  gradients(values, gx, gz) {
    const { cols, rows } = this;
    for (let row = 0; row < rows; row++) {
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        gx[i] = col > 0 && col < cols - 1 ? (values[i + 1] - values[i - 1]) / (2 * this.dx) : 0;
        gz[i] = row > 0 && row < rows - 1 ? (values[i + cols] - values[i - cols]) / (2 * this.dz) : 0;
      }
    }
  }

  updateNormals() {
    for (let i = 0; i < this.depth.length; i++) this.head[i] = this.depth[i] - this.rest[i];
    this.gradients(this.head, this.normalX, this.normalZ);
  }

  // Whitewater is a surface tracer. Carry the surviving bubbles downstream,
  // then entrain fresh air where a windward lip breaks or a bore meets the shallows.
  transportFoam(dt, still = false) {
    const { cols, rows, dx, dz, depth, fluxX, fluxZ, shear, foam, nextFoam } = this;
    const survival = Math.exp(-0.98 * dt);
    const drainage = Math.exp(-0.7 * dt);
    let peak = 0;
    for (let row = 0; row < rows; row++) {
      for (let col = 0, i = row * cols; col < cols; col++, i++) {
        const h = depth[i];
        if (h > 0.025) this.wetness[i] = 1;
        else
          this.wetness[i] = still ? smooth(0, 0.025, h) : Math.max(smooth(0, 0.025, h), this.wetness[i] * drainage);
        if (h < 0.012) {
          nextFoam[i] = 0;
          continue;
        }
        const left = col ? fluxX[i - 1] : 0,
          back = row ? fluxZ[i - cols] : 0;
        const steep = Math.abs(this.normalX[i]) + 0.35 * Math.abs(this.normalZ[i]);
        const wind = Math.abs(shear[i]);
        const converging = (left - fluxX[i]) / dx + (back - fluxZ[i]) / dz;
        const invDepth = 0.5 / Math.max(0.13, h);
        const flowX = (fluxX[i] + left) * invDepth,
          flowZ = (fluxZ[i] + back) * invDepth;
        const agitation = wind + Math.abs(flowX) + Math.abs(flowZ);
        const breaking =
          wind *
          smooth(0.16, 0.73, h - this.rest[i]) *
          (0.3 + 0.7 * smooth(0.1, 1.15, Math.abs(flowX) + Math.abs(flowZ) + Math.max(0, converging))) *
          (0.6 + 0.4 * smooth(0.11, 1.1, steep));
        const wash = smooth(0.15, 1.05, steep) * (1 - smooth(0.14, 0.62, h)) * smooth(0.03, 0.32, agitation);
        const runup = flowX * this.bedX[i] + flowZ * this.bedZ[i];
        const impact = smooth(0.07, 0.52, runup) * (1 - smooth(0.16, 0.46, h));
        const source =
          (3.2 * breaking + 2.4 * wash + 1.65 * smooth(0.24, 1.55, converging) + 3.6 * impact) *
          smooth(0.012, 0.08, h);
        let value;
        if (still) {
          value = source / (source + 0.98);
        } else {
          const u = clamp(flowX + 0.94 * shear[i], -4, 4);
          const v = clamp(flowZ, -3, 3);
          const x = clamp(col - (u * dt) / dx, 0, cols - 1.001);
          const z = clamp(row - (v * dt) / dz, 0, rows - 1.001);
          const ix = Math.floor(x),
            iz = Math.floor(z),
            j = iz * cols + ix;
          const fx = x - ix,
            fz = z - iz;
          const upper = foam[j] + fx * (foam[j + 1] - foam[j]);
          const lower = foam[j + cols] + fx * (foam[j + cols + 1] - foam[j + cols]);
          const carried = survival * (upper + (lower - upper) * fz);
          value = carried + (1 - carried) * Math.min(1, dt * source);
        }
        nextFoam[i] = value;
        peak = Math.max(peak, value);
      }
    }
    this.foam = nextFoam;
    this.nextFoam = foam;
    this.foamPeak = peak;
  }

  splash(x, z, amount) {
    const cx = (x + this.extent) / this.dx,
      cz = (z - Z_MIN) / this.dz;
    const col = Math.floor(cx),
      row = Math.floor(cz);
    if (col < 0 || col + 1 >= this.cols || row < 0 || row + 1 >= this.rows) return;
    for (let j = row; j <= row + 1; j++) {
      for (let k = col; k <= col + 1; k++) {
        const i = j * this.cols + k;
        if (this.depth[i] < 0.03) continue;
        const weight = (1 - Math.abs(cx - k)) * (1 - Math.abs(cz - j));
        this.foam[i] += (1 - this.foam[i]) * amount * weight;
        this.foamPeak = Math.max(this.foamPeak, this.foam[i]);
      }
    }
  }

  advance(seconds) {
    if (!this.active || seconds <= 0) return;
    const dt = Math.min(seconds, 0.12);
    this.time += dt;
    this.updatePressure(dt, false);
    const steps = Math.ceil(dt / this.maxStep);
    let residual = 0;
    for (let i = 0; i < steps; i++) residual = this.step(dt / steps);
    this.spill(dt);
    if (!this.target && this.strength < 0.003 && residual < 0.07) {
      if (residual < 0.005 && this.foamPeak < 0.018) {
        this.reset();
        return;
      }
      // Absorb the small returning swell at the end of the wake. Damping the
      // deviation about the conserved mean leaves the total water volume intact.
      const attenuation = Math.exp(-1.75 * dt);
      for (let i = 0; i < this.depth.length; i++) {
        this.depth[i] = this.rest[i] + (this.depth[i] - this.rest[i]) * attenuation;
        this.fluxX[i] *= attenuation;
        this.fluxZ[i] *= attenuation;
      }
    }
    this.updateNormals();
    this.transportFoam(dt);
  }

  // For reduced motion and the non-animated Canvas renderer, solve the same
  // hydrostatic equilibrium directly, including the volume displaced onto the banks.
  settleStill() {
    if (!this.target) {
      this.reset();
      return;
    }
    this.updatePressure(0, true);
    let lo = 0,
      hi = 2 * STILL_DEPTH;
    for (let n = 0; n < 15; n++) {
      const level = (lo + hi) * 0.5;
      let volume = 0;
      for (let i = 0; i < this.depth.length; i++) volume += Math.max(0, level - this.pressure[i] - this.bed[i]);
      if (volume < this.restVolume) lo = level;
      else hi = level;
    }
    const level = (lo + hi) * 0.5;
    for (let i = 0; i < this.depth.length; i++) this.depth[i] = Math.max(0, level - this.pressure[i] - this.bed[i]);
    this.fluxX.fill(0);
    this.fluxZ.fill(0);
    this.updateNormals();
    this.transportFoam(0, true);
  }

  reset() {
    this.depth.set(this.rest);
    this.wetness.fill(1);
    this.normalX.fill(0);
    this.normalZ.fill(0);
    this.foam.fill(0);
    this.foamPeak = 0;
    this.fluxX.fill(0);
    this.fluxZ.fill(0);
    this.target = null;
    this.active = false;
    this.strength = 0;
    this.reach = 0;
    this.time = 0;
    this.sweep = 0;
  }

  emitter(z) {
    const row = clamp(Math.round((z - Z_MIN) / this.dz), 0, this.rows - 1);
    return { axis: this.axis[row], width: this.width[row], wind: this.wind[row] };
  }

  bedAt(x, z) {
    const cx = (x + this.extent) / this.dx,
      cz = (z - Z_MIN) / this.dz;
    if (cx < 0 || cz < 0 || cx >= this.cols - 1 || cz >= this.rows - 1) return 0;
    const col = Math.floor(cx),
      row = Math.floor(cz);
    return bilinear(this.bed, row * this.cols + col, this.cols, cx - col, cz - row);
  }

  // Depth, free-surface level and slope at a point of the bay.
  sample(x, z, result) {
    result.dx = 0;
    result.dz = 0;
    result.foam = 0;
    result.wetness = 1;
    const cx = (x + this.extent) / this.dx,
      cz = (z - Z_MIN) / this.dz;
    if (!this.active || cx < 0 || cz < 0 || cx >= this.cols - 1 || cz >= this.rows - 1) {
      result.bed = cx < 0 || cz < 0 || cx >= this.cols - 1 || cz >= this.rows - 1 ? 0 : this.bedAt(x, z);
      result.h = STILL_DEPTH - result.bed;
      result.level = 0;
      return;
    }
    const col = Math.floor(cx),
      row = Math.floor(cz),
      fx = cx - col,
      fz = cz - row;
    const i = col + row * this.cols;
    result.bed = bilinear(this.bed, i, this.cols, fx, fz);
    result.h = bilinear(this.depth, i, this.cols, fx, fz);
    result.level = result.bed + result.h - STILL_DEPTH;
    result.dx = bilinear(this.normalX, i, this.cols, fx, fz);
    result.dz = bilinear(this.normalZ, i, this.cols, fx, fz);
    result.foam = bilinear(this.foam, i, this.cols, fx, fz);
    result.wetness = bilinear(this.wetness, i, this.cols, fx, fz);
  }

  // Two texel fields for the renderer: free-surface level, depth, foam and
  // wetness; then the surface velocity and the wind that drives it.
  pack(surface, flow) {
    const { cols, rows, depth, bed, foam, wetness, fluxX, fluxZ, shear, wind } = this;
    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++) {
        const h = depth[i],
          o = 4 * i;
        surface[o] = drawnLevel(bed[i] + h - STILL_DEPTH);
        surface[o + 1] = h;
        surface[o + 2] = foam[i];
        surface[o + 3] = wetness[i];
        const inv = 0.5 / Math.max(0.13, h);
        flow[o] = h < 0.012 ? 0 : clamp((fluxX[i] + (col ? fluxX[i - 1] : 0)) * inv + 0.6 * shear[i], -4, 4);
        flow[o + 1] = h < 0.012 ? 0 : clamp((fluxZ[i] + (row ? fluxZ[i - cols] : 0)) * inv, -4, 4);
        flow[o + 2] = Math.min(1, Math.abs(shear[i]) + 0.35 * wind[row] * (h > 0.05 ? 1 : 0));
        flow[o + 3] = 0;
      }
    }
  }

  // The part of the bay whose surface or wetness differs from rest, as
  // [x0, z0, x1, z1]. The renderer traces the relief only inside it.
  disturbed(result) {
    const { cols, rows, depth, rest, wetness, foam } = this;
    let c0 = cols,
      c1 = -1,
      r0 = rows,
      r1 = -1;
    for (let row = 0, i = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++, i++) {
        if (Math.abs(depth[i] - rest[i]) > 0.02 || wetness[i] < 0.995 || foam[i] > 0.02) {
          if (col < c0) c0 = col;
          if (col > c1) c1 = col;
          if (row < r0) r0 = row;
          if (row > r1) r1 = row;
        }
      }
    }
    if (c1 < 0) return false;
    result[0] = (c0 - 1.5) * this.dx - this.extent;
    result[1] = Z_MIN + (r0 - 1.5) * this.dz;
    result[2] = (c1 + 1.5) * this.dx - this.extent;
    result[3] = Z_MIN + (r1 + 1.5) * this.dz;
    return true;
  }
}

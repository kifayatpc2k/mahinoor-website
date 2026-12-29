import { normalize } from './configuration.js';
import { makeScene } from './scene.js';
import { createRenderer, paintStill } from './renderer.js';
import { waterHit } from './water.js';
import { PartingWater } from './parting.js';
import { WindSpray } from './spray.js';

// Pixels drawn per frame. Every pixel traces its own ray, so the budget is
// lower than the screen on a large high-density display, and lower again on a
// graphics processor that needs more than FRAME_COST milliseconds for a frame.
const LIVE_PIXELS = 1500000,
  LEAST_PIXELS = 300000,
  STILL_PIXELS = 180000,
  FRAME_COST = 9;

export function mountTideglass(host, initial = {}) {
  if (host?.nodeType !== 1 || !host.ownerDocument.defaultView) throw new TypeError('A host element is required.');
  const doc = host.ownerDocument,
    win = doc.defaultView;
  const root = doc.createElement('div'),
    canvas = doc.createElement('canvas');
  root.className = 'tideglass';
  root.setAttribute('aria-hidden', 'true');
  root.append(canvas);
  host.append(root);
  const events = new win.AbortController(),
    { signal } = events;
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)'),
    contrast = win.matchMedia('(forced-colors: active)');
  let options = normalize(initial),
    renderer,
    still,
    context,
    scene;
  let width = 0,
    height = 0,
    phase = 0,
    previous = null,
    frame = 0;
  let visible = true,
    paused = false,
    destroyed = false;
  let parting = null,
    inputDirty = false;
  let aimU, aimV, inscriptions, builtSize;
  let livePixels = LIVE_PIXELS,
    probed = false;
  const spray = new WindSpray();
  const labelCanvas = doc.createElement('canvas');

  function useStill() {
    canvas.hidden = true;
    if (!still) {
      still = doc.createElement('canvas');
      root.append(still);
      context = still.getContext('2d', { alpha: false });
    }
  }
  function selectRenderer() {
    try {
      renderer = createRenderer(canvas);
    } catch {
      renderer = null;
    }
    if (renderer) {
      still?.remove();
      still = null;
      context = null;
      canvas.hidden = false;
    } else {
      useStill();
    }
  }
  function draw() {
    if (!scene) return;
    if (renderer) {
      try {
        renderer.draw(phase, options, parting, spray);
        return;
      } catch {
        // A context can exist on a device that cannot allocate the float textures.
        renderer.dispose();
        renderer = null;
        useStill();
        measure();
        return;
      }
    }
    if (context) paintStill(context, scene, phase, options, parting);
  }
  function awake() {
    return Boolean(scene && visible && !doc.hidden && !destroyed && !paused && !contrast.matches);
  }
  function moving() {
    return Boolean(awake() && renderer && !motion.matches && (options.speed > 0 || parting?.active));
  }
  function tick(now) {
    frame = 0;
    if (!awake()) {
      previous = null;
      return;
    }
    if (!renderer || motion.matches) {
      previous = null;
      if (inputDirty) {
        parting?.settleStill();
        spray.clear();
        inputDirty = false;
        draw();
      }
      return;
    }
    if (previous !== null) {
      const elapsed = Math.max(0, (now - previous) / 1000);
      phase = (phase + (elapsed * options.speed) / 800) % 1;
      if (parting?.active) {
        parting.advance(elapsed);
        spray.advance(elapsed, parting, phase);
      }
      draw();
    }
    inputDirty = false;
    previous = now;
    syncClock();
  }
  function syncClock() {
    if (awake() && (moving() || inputDirty)) {
      if (!frame) frame = win.requestAnimationFrame(tick);
    } else {
      win.cancelAnimationFrame(frame);
      frame = 0;
      previous = null;
    }
  }
  function release() {
    aimU = aimV = undefined;
    if (!parting?.target) return;
    parting.release();
    inputDirty = true;
    syncClock();
  }
  function point(event) {
    if (!awake() || event.isPrimary === false || (event.pointerType === 'touch' && !event.buttons)) return;
    const rect = root.getBoundingClientRect();
    const u = (event.clientX - rect.left) / rect.width,
      v = (event.clientY - rect.top) / rect.height;
    if (!(u >= 0 && u <= 1 && v >= 0 && v <= 1)) {
      release();
      return;
    }
    if (parting?.target && aimU === u && aimV === v) return;
    const hit = waterHit(u, v, rect.width / rect.height, phase);
    if (!hit) {
      release();
      return;
    }
    aimU = u;
    aimV = v;
    parting.aim(hit);
    inputDirty = true;
    syncClock();
  }
  function measure(rebuild = false) {
    if (destroyed) return;
    const box = root.getBoundingClientRect();
    width = box.width;
    height = box.height;
    if (still && !context) still.style.backgroundColor = options.sandColor;
    if (width > 0 && height > 0 && (renderer || context)) {
      const dpr = Math.min(2, win.devicePixelRatio || 1);
      const scale = Math.min(dpr, Math.sqrt((renderer ? livePixels : STILL_PIXELS) / (width * height)));
      const output = renderer ? canvas : still;
      const outW = Math.max(1, Math.round(width * scale)),
        outH = Math.max(1, Math.round(height * scale));
      if (output.width !== outW) output.width = outW;
      if (output.height !== outH) output.height = outH;
      const aspect = width / height;
      const labels = host.getAttribute('data-tideglass-labels') ?? '';
      if (
        rebuild ||
        !scene ||
        labels !== inscriptions ||
        builtSize !== options.glassSize ||
        Math.abs(scene.aspect - aspect) > 0.002
      ) {
        const reshaped = !scene || builtSize !== options.glassSize || Math.abs(scene.aspect - aspect) > 0.002;
        inscriptions = labels;
        builtSize = options.glassSize;
        scene = makeScene(aspect, options, labels.split('|', 3), labelCanvas);
        renderer?.setScene(scene);
        if (reshaped || !parting) {
          parting = new PartingWater(aspect, scene.relief);
          spray.clear();
          if (aimU !== undefined) {
            const hit = waterHit(aimU, aimV, aspect, phase);
            if (hit) {
              parting.aim(hit);
              if (motion.matches || !renderer) parting.settleStill();
            }
          }
        }
      }
      draw();
      if (renderer && !probed) {
        // Time the shader once and size the canvas to what this device can trace.
        probed = true;
        const cost = renderer.cost(phase, options, parting);
        const affordable = cost > 0 ? Math.max(LEAST_PIXELS, (FRAME_COST / cost) * 1e6) : LIVE_PIXELS;
        if (affordable < 0.9 * livePixels) {
          livePixels = affordable;
          measure();
          return;
        }
        draw();
      }
    } else {
      scene = null;
    }
    syncClock();
  }
  selectRenderer();
  // Listen passively in the document so a foreground headline, link or form can
  // remain the real hit target above this pointer-transparent background.
  const pointerEvents = { signal, passive: true, capture: true };
  doc.addEventListener('pointermove', point, pointerEvents);
  doc.addEventListener('pointerdown', point, pointerEvents);
  doc.addEventListener(
    'pointerup',
    (event) => {
      if (event.pointerType !== 'mouse') release();
    },
    pointerEvents,
  );
  doc.addEventListener('pointercancel', release, pointerEvents);
  doc.addEventListener(
    'pointerout',
    (event) => {
      if (!event.relatedTarget) release();
    },
    pointerEvents,
  );
  doc.addEventListener('scroll', release, pointerEvents);
  win.addEventListener('blur', release, { signal });
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      renderer = null;
      parting?.settleStill();
      spray.clear();
      useStill();
      measure();
    },
    { signal },
  );
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      selectRenderer();
      probed = false;
      livePixels = LIVE_PIXELS;
      measure(true);
    },
    { signal },
  );
  const resized = win.ResizeObserver && new win.ResizeObserver(() => measure());
  const textChanged = new win.MutationObserver(() => measure());
  textChanged.observe(host, { attributes: true, attributeFilter: ['data-tideglass-labels'] });
  const intersected =
    win.IntersectionObserver &&
    new win.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) release();
      syncClock();
    });
  resized?.observe(root);
  intersected?.observe(root);
  win.addEventListener('resize', () => measure(), { signal });
  doc.addEventListener(
    'visibilitychange',
    () => {
      if (doc.hidden) release();
      syncClock();
    },
    { signal },
  );
  motion.addEventListener(
    'change',
    () => {
      inputDirty = Boolean(parting);
      syncClock();
    },
    { signal },
  );
  contrast.addEventListener('change', syncClock, { signal });
  measure();

  function getState() {
    return {
      options: { ...options },
      width,
      height,
      phase,
      paused,
      running: moving(),
      destroyed,
      reducedMotion: motion.matches,
      parting: Boolean(parting?.active),
      sprayCount: spray.drops.length,
      foamPeak: parting?.foamPeak ?? 0,
      renderer: renderer ? 'webgl2' : context ? 'canvas2d' : 'ground',
    };
  }
  return {
    root,
    ready: Promise.resolve(),
    getState,
    async update(partial = {}) {
      if (destroyed) throw new Error('Tideglass has been destroyed.');
      options = normalize({ ...options, ...partial });
      measure();
      return getState();
    },
    pause() {
      paused = true;
      syncClock();
    },
    play() {
      paused = false;
      syncClock();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      syncClock();
      events.abort();
      resized?.disconnect();
      intersected?.disconnect();
      textChanged.disconnect();
      renderer?.dispose();
      renderer = null;
      scene = null;
      context = null;
      parting = null;
      spray.clear();
      root.remove();
    },
  };
}

export const STORY_SFX_CUES = [
  "rabbit-whistle",
  "rabbit-hop",
  "rabbit-settle",
  "butterfly-emerge",
  "butterfly-forming",
  "butterfly-complete",
  "letter-open",
  "letter-revealed",
] as const;

export type StorySfxCue = (typeof STORY_SFX_CUES)[number];

export type ButterflySoundscape = {
  intensify: () => void;
  stop: () => void;
};

const knownCues: ReadonlySet<string> = new Set(STORY_SFX_CUES);
const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>();
const STORY_SFX_BUS_GAIN = 0.24;

export function isStorySfxCue(value: unknown): value is StorySfxCue {
  return typeof value === "string" && knownCues.has(value);
}

function getNoiseBuffer(context: AudioContext) {
  const cached = noiseBuffers.get(context);
  if (cached) return cached;

  const sampleCount = Math.ceil(context.sampleRate * 2);
  const buffer = context.createBuffer(1, sampleCount, context.sampleRate);
  const samples = buffer.getChannelData(0);
  const fadeSamples = Math.min(256, Math.floor(sampleCount / 8));

  for (let index = 0; index < sampleCount; index += 1) {
    const fadeIn = Math.min(1, index / Math.max(fadeSamples, 1));
    const fadeOut = Math.min(1, (sampleCount - 1 - index) / Math.max(fadeSamples, 1));
    samples[index] = (Math.random() * 2 - 1) * Math.min(fadeIn, fadeOut);
  }

  noiseBuffers.set(context, buffer);
  return buffer;
}

export function prepareStorySfx(context: AudioContext) {
  getNoiseBuffer(context);
}

export function createStorySfxBus(context: AudioContext, muted: boolean) {
  const bus = context.createGain();
  bus.gain.value = muted ? 0 : STORY_SFX_BUS_GAIN;

  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -24;
  limiter.knee.value = 18;
  limiter.ratio.value = 3;
  limiter.attack.value = 0.006;
  limiter.release.value = 0.22;

  bus.connect(limiter);
  limiter.connect(context.destination);
  return bus;
}

export function setStorySfxMuted(context: AudioContext, bus: GainNode, muted: boolean) {
  const now = context.currentTime;
  bus.gain.cancelScheduledValues(now);
  bus.gain.setValueAtTime(bus.gain.value, now);
  bus.gain.linearRampToValueAtTime(muted ? 0 : STORY_SFX_BUS_GAIN, now + 0.06);
}

function playNoiseBurst(
  context: AudioContext,
  bus: GainNode,
  options: { duration: number; frequency: number; peak: number; type: BiquadFilterType; delay?: number },
) {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  const startAt = context.currentTime + (options.delay ?? 0);
  const endAt = startAt + options.duration;

  source.buffer = getNoiseBuffer(context);
  filter.type = options.type;
  filter.frequency.setValueAtTime(options.frequency, startAt);
  filter.Q.setValueAtTime(0.72, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.exponentialRampToValueAtTime(options.peak, startAt + Math.min(0.035, options.duration * 0.25));
  envelope.gain.exponentialRampToValueAtTime(0.0001, endAt);

  source.connect(filter).connect(envelope).connect(bus);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    envelope.disconnect();
  };
  const maxOffset = Math.max(0, source.buffer.duration - options.duration);
  source.start(startAt, Math.random() * maxOffset);
  source.stop(endAt + 0.01);
}

function playRabbitHop(context: AudioContext, bus: GainNode) {
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(112, now);
  oscillator.frequency.exponentialRampToValueAtTime(66, now + 0.11);
  envelope.gain.setValueAtTime(0.0001, now);
  envelope.gain.exponentialRampToValueAtTime(0.035, now + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
  oscillator.connect(envelope).connect(bus);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  oscillator.start(now);
  oscillator.stop(now + 0.14);
  playNoiseBurst(context, bus, { duration: 0.1, frequency: 380, peak: 0.024, type: "lowpass" });
}

function playChime(context: AudioContext, bus: GainNode, frequencies: readonly number[]) {
  const now = context.currentTime;
  frequencies.forEach((frequency, index) => {
    const startAt = now + index * 0.095;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    envelope.gain.setValueAtTime(0.0001, startAt);
    envelope.gain.exponentialRampToValueAtTime(0.026, startAt + 0.03);
    envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.82);
    oscillator.connect(envelope).connect(bus);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.85);
  });
}

export function playStorySfx(context: AudioContext, bus: GainNode, cue: StorySfxCue) {
  if (context.state === "suspended") void context.resume().catch(() => undefined);

  switch (cue) {
    case "rabbit-whistle": {
      const startAt = context.currentTime + 0.015;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(1580, startAt);
      oscillator.frequency.exponentialRampToValueAtTime(2030, startAt + 0.16);
      oscillator.frequency.exponentialRampToValueAtTime(1740, startAt + 0.38);
      oscillator.frequency.exponentialRampToValueAtTime(1500, startAt + 0.54);
      envelope.gain.setValueAtTime(0.0001, startAt);
      envelope.gain.exponentialRampToValueAtTime(0.035, startAt + 0.035);
      envelope.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.56);
      oscillator.connect(envelope).connect(bus);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.58);
      return;
    }
    case "rabbit-hop":
      playRabbitHop(context, bus);
      return;
    case "rabbit-settle":
      playNoiseBurst(context, bus, { duration: 0.42, frequency: 1450, peak: 0.025, type: "bandpass" });
      return;
    case "letter-open":
      playNoiseBurst(context, bus, { duration: 0.4, frequency: 2100, peak: 0.035, type: "bandpass" });
      playNoiseBurst(context, bus, { duration: 0.28, frequency: 3200, peak: 0.018, type: "highpass", delay: 0.12 });
      return;
    case "butterfly-complete":
      playChime(context, bus, [784, 1175]);
      return;
    case "letter-revealed":
      playChime(context, bus, [698, 1047]);
      return;
    case "butterfly-emerge":
    case "butterfly-forming":
      return;
  }
}

export function startButterflySoundscape(context: AudioContext, bus: GainNode): ButterflySoundscape {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const envelope = context.createGain();
  const flutter = context.createOscillator();
  const flutterDepth = context.createGain();
  const startAt = context.currentTime;
  let stopped = false;

  source.buffer = getNoiseBuffer(context);
  source.loop = true;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2750, startAt);
  filter.Q.setValueAtTime(0.55, startAt);
  envelope.gain.setValueAtTime(0.0001, startAt);
  envelope.gain.linearRampToValueAtTime(0.008, startAt + 0.8);
  flutter.frequency.setValueAtTime(7.5, startAt);
  flutterDepth.gain.setValueAtTime(0.0025, startAt);

  source.connect(filter).connect(envelope).connect(bus);
  flutter.connect(flutterDepth).connect(envelope.gain);
  source.start(startAt);
  flutter.start(startAt);
  source.onended = () => {
    source.disconnect();
    filter.disconnect();
    envelope.disconnect();
    flutter.disconnect();
    flutterDepth.disconnect();
  };

  return {
    intensify() {
      if (stopped) return;
      const now = context.currentTime;
      envelope.gain.cancelScheduledValues(now);
      envelope.gain.setValueAtTime(envelope.gain.value, now);
      envelope.gain.linearRampToValueAtTime(0.014, now + 1.1);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const now = context.currentTime;
      envelope.gain.cancelScheduledValues(now);
      envelope.gain.setValueAtTime(envelope.gain.value, now);
      envelope.gain.linearRampToValueAtTime(0.0001, now + 0.72);
      source.stop(now + 0.78);
      flutter.stop(now + 0.78);
    },
  };
}
/**
 * Pure TypeScript Karplus-Strong plucked guitar synthesizer, rhythmic pattern scheduler
 * (Slow Strum, Fingerpicked Arpeggio, Rhythmic Groove), subtle woodblock beat pulse,
 * live Web Audio playback, and 16-bit PCM WAV encoder.
 */

import { WalkTimeline } from './easing';
import { ChordWalk, Voicing, createSeededRng } from './music';

export type PlayPattern = 'slow-strum' | 'arpeggio' | 'groove';

export interface AudioPerformanceOptions {
  pattern: PlayPattern;
  clickEnabled: boolean;
}

export const PLAY_PATTERN_LABELS: Record<PlayPattern, string> = {
  'slow-strum': 'Slow Strum',
  arpeggio: 'Arpeggio',
  groove: 'Groove',
};

export interface PerformanceEvent {
  timeSec: number;
  kind: 'pluck' | 'click' | 'tap';
  stepIndex: number;
  voiceIndex?: number;
  midi?: number;
  gain: number;
  decay: number;
  durationSec: number;
  accent?: boolean;
}

export function karplusStrongPluck(
  freq: number,
  durationSec: number,
  sampleRate: number,
  rng: () => number,
  decay = 0.9966,
): Float32Array {
  const nSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const period = Math.max(2, Math.round(sampleRate / Math.max(30, freq)));

  const rawBuf = new Float32Array(period);
  for (let i = 0; i < period; i++) {
    rawBuf[i] = rng() * 2 - 1;
  }

  // Initial gentle low-pass smoothing for a warm nylon / archtop tone
  const buf = new Float32Array(period);
  for (let i = 0; i < period; i++) {
    const prev = rawBuf[(i - 1 + period) % period];
    buf[i] = 0.5 * (rawBuf[i] + prev);
  }

  const out = new Float32Array(nSamples);
  let pos = 0;
  for (let i = 0; i < nSamples; i++) {
    const val = buf[pos];
    out[i] = val;
    const nextPos = (pos + 1) % period;
    buf[pos] = decay * 0.5 * (val + buf[nextPos]);
    pos = nextPos;
  }

  // Soft 4ms attack and gentle release envelope
  const atk = Math.min(Math.floor(0.004 * sampleRate), Math.floor(nSamples / 4));
  if (atk > 1) {
    for (let i = 0; i < atk; i++) {
      out[i] *= i / atk;
    }
  }

  const rel = Math.min(Math.floor(0.12 * sampleRate), Math.floor(nSamples / 2));
  if (rel > 1) {
    const startRel = nSamples - rel;
    for (let i = 0; i < rel; i++) {
      out[startRel + i] *= 1 - i / rel;
    }
  }

  return out;
}

/** Synthesize a clean, subtle wooden rim/click pulse (accented on beat 1, softer on beat 2). */
function synthClickPulse(sampleRate: number, accent: boolean): Float32Array {
  const dur = accent ? 0.026 : 0.02;
  const n = Math.max(1, Math.floor(dur * sampleRate));
  const out = new Float32Array(n);
  const f1 = accent ? 1180 : 820;
  const f2 = accent ? 2360 : 1540;
  const tau = accent ? 0.0055 : 0.0042;

  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t / tau);
    const attack = Math.min(1, i / Math.max(1, sampleRate * 0.0008));
    out[i] =
      attack *
      env *
      (0.75 * Math.sin(2 * Math.PI * f1 * t) + 0.25 * Math.sin(2 * Math.PI * f2 * t));
  }
  return out;
}

/** Synthesize a soft acoustic guitar body palm-tap for rhythmic groove backbeats. */
function synthBodyTap(sampleRate: number, rng: () => number): Float32Array {
  const dur = 0.045;
  const n = Math.max(1, Math.floor(dur * sampleRate));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const thump = Math.sin(2 * Math.PI * (145 - 40 * t * 10) * t) * Math.exp(-t / 0.011);
    const brush = (rng() * 2 - 1) * Math.exp(-t / 0.0045) * 0.28;
    out[i] = (thump * 0.72 + brush) * Math.min(1, i / Math.max(1, sampleRate * 0.001));
  }
  return out;
}

/**
 * Generate the deterministic event schedule for one chord step starting at `onsetSec`.
 * Each step covers 2 musical beats (`stepDuration = 2 * beatSec`).
 */
export function buildStepPerformanceEvents(
  voicing: Voicing,
  stepIndex: number,
  onsetSec: number,
  stepDuration: number,
  options: AudioPerformanceOptions,
): PerformanceEvent[] {
  const events: PerformanceEvent[] = [];
  const beatSec = stepDuration / 2;
  const nVoices = voicing.midiNotes.length;

  // Optional subtle 2-beat click pulse locked to the chord step
  if (options.clickEnabled) {
    events.push({
      timeSec: onsetSec,
      kind: 'click',
      stepIndex,
      gain: 0.22,
      decay: 0,
      durationSec: 0.03,
      accent: true,
    });
    events.push({
      timeSec: onsetSec + beatSec,
      kind: 'click',
      stepIndex,
      gain: 0.13,
      decay: 0,
      durationSec: 0.025,
      accent: false,
    });
  }

  // Scale / Arpeggio Box positions (10–17 notes across 6 strings):
  // Always play melodically from lowest note to highest note so every pitch rings clearly!
  if (voicing.isScaleBox && nVoices > 0) {
    const activeWindow = stepDuration * 0.86;
    const noteGap = nVoices > 1 ? activeWindow / nVoices : 0;
    const isGroove = options.pattern === 'groove';
    const baseDecay = isGroove ? 0.9942 : options.pattern === 'arpeggio' ? 0.9958 : 0.9962;

    if (isGroove) {
      events.push({
        timeSec: onsetSec + beatSec,
        kind: 'tap',
        stepIndex,
        gain: 0.18,
        decay: 0,
        durationSec: 0.05,
        accent: false,
      });
    }

    for (let i = 0; i < nVoices; i++) {
      const isRoot = voicing.roles[i] === 'R';
      const remaining = Math.max(0.22, stepDuration - i * noteGap + 0.05);
      const sustain = Math.min(remaining, Math.max(0.24, noteGap * (isGroove ? 1.8 : 2.5)));
      events.push({
        timeSec: onsetSec + i * noteGap,
        kind: 'pluck',
        stepIndex,
        voiceIndex: i,
        midi: voicing.midiNotes[i],
        gain: isRoot ? 0.34 : 0.25,
        decay: baseDecay,
        durationSec: sustain,
        accent: isRoot,
      });
    }
    return events;
  }

  if (options.pattern === 'slow-strum') {
    const stagger = nVoices >= 5 ? 0.032 : 0.042;
    for (let i = 0; i < nVoices; i++) {
      const voiceDelay = i * stagger;
      // Ring completely through the full step and release gently right as the next chord begins
      const sustain = Math.max(0.38, stepDuration - voiceDelay + 0.045);
      events.push({
        timeSec: onsetSec + voiceDelay,
        kind: 'pluck',
        stepIndex,
        voiceIndex: i,
        midi: voicing.midiNotes[i],
        gain: i === 0 ? 0.31 : i === nVoices - 1 ? 0.29 : 0.24,
        decay: 0.997,
        durationSec: sustain,
        accent: i === 0,
      });
    }
    return events;
  }

  if (options.pattern === 'arpeggio') {
    // Pick every chord tone one by one evenly across the 2 beats (handles 3-, 4-, 5-, and 6-string shapes!)
    const order =
      nVoices === 3
        ? [0, 1, 2, 1]
        : Array.from({ length: nVoices }, (_, i) => i);
    const slotDur = (beatSec * 2) / Math.max(4, order.length);
    for (let slot = 0; slot < order.length; slot++) {
      const vIdx = order[slot];
      const remaining = Math.max(0.26, stepDuration - slot * slotDur);
      const sustain = remaining + 0.055;
      events.push({
        timeSec: onsetSec + slot * slotDur,
        kind: 'pluck',
        stepIndex,
        voiceIndex: vIdx,
        midi: voicing.midiNotes[vIdx],
        gain: slot === 0 ? 0.34 : 0.27,
        decay: 0.9968,
        durationSec: sustain,
        accent: slot === 0,
      });
    }
    return events;
  }

  // Rhythmic Groove:
  // Beat 1 (0.00): full crisp down-strum
  // "a" of 1 (0.75 beat): light syncopated upper-voice brush
  // Beat 2 (1.00 beat): soft muted palm/body tap
  // "&" of 2 (1.50 beat): bouncy up-strum (high to low) leading into the next chord
  for (let i = 0; i < nVoices; i++) {
    events.push({
      timeSec: onsetSec + i * 0.014,
      kind: 'pluck',
      stepIndex,
      voiceIndex: i,
      midi: voicing.midiNotes[i],
      gain: i === 0 ? 0.31 : 0.23,
      decay: 0.9958,
      durationSec: beatSec * 0.92,
      accent: true,
    });
  }

  // Syncopated ghost up-brush on "a" of beat 1
  const ghostStart = onsetSec + beatSec * 0.75;
  for (let k = 0; k < Math.min(2, nVoices); k++) {
    const vIdx = nVoices - 1 - k;
    events.push({
      timeSec: ghostStart + k * 0.012,
      kind: 'pluck',
      stepIndex,
      voiceIndex: vIdx,
      midi: voicing.midiNotes[vIdx],
      gain: 0.14,
      decay: 0.989,
      durationSec: beatSec * 0.28,
      accent: false,
    });
  }

  // Subtle acoustic body tap on beat 2
  events.push({
    timeSec: onsetSec + beatSec,
    kind: 'tap',
    stepIndex,
    gain: 0.22,
    decay: 0,
    durationSec: 0.05,
    accent: false,
  });

  // Syncopated upstroke on "&" of beat 2 (top 3 active strings, high to low)
  const upStart = onsetSec + beatSec * 1.5;
  const upCount = Math.min(3, nVoices);
  for (let k = 0; k < upCount; k++) {
    const vIdx = nVoices - 1 - k;
    events.push({
      timeSec: upStart + k * 0.015,
      kind: 'pluck',
      stepIndex,
      voiceIndex: vIdx,
      midi: voicing.midiNotes[vIdx],
      gain: 0.23,
      decay: 0.9952,
      durationSec: Math.max(0.22, beatSec * 0.56),
      accent: k === 0,
    });
  }

  return events;
}

/** Build the complete sorted event schedule for an entire chord walk timeline. */
export function buildWalkPerformanceEvents(
  walk: ChordWalk,
  timeline: WalkTimeline,
  options: AudioPerformanceOptions,
): PerformanceEvent[] {
  const allEvents: PerformanceEvent[] = [];
  for (let stepIdx = 0; stepIdx < walk.steps.length; stepIdx++) {
    const onset = timeline.strumOnsetForStep(stepIdx);
    const stepEvents = buildStepPerformanceEvents(
      walk.steps[stepIdx],
      stepIdx,
      onset,
      timeline.stepDuration,
      options,
    );
    allEvents.push(...stepEvents);
  }
  allEvents.sort((a, b) => a.timeSec - b.timeSec);
  return allEvents;
}

/** Mix a list of PerformanceEvents into a normalized Float32Array PCM buffer. */
function renderEventsToSamples(
  events: PerformanceEvent[],
  totalDurationSec: number,
  sampleRate: number,
  seed: number,
  tailSec = 0.25,
  targetPeak = 0.82,
): Float32Array {
  const rng = createSeededRng(seed);
  const totalSamples = Math.max(
    1,
    Math.round(totalDurationSec * sampleRate) + Math.floor(sampleRate * tailSec),
  );
  const mix = new Float32Array(totalSamples);

  const clickAccent = synthClickPulse(sampleRate, true);
  const clickSoft = synthClickPulse(sampleRate, false);

  for (const ev of events) {
    const start = Math.round(ev.timeSec * sampleRate);
    if (start < 0 || start >= totalSamples) continue;

    let wave: Float32Array;
    if (ev.kind === 'click') {
      wave = ev.accent ? clickAccent : clickSoft;
    } else if (ev.kind === 'tap') {
      wave = synthBodyTap(sampleRate, rng);
    } else {
      const freq = 440 * Math.pow(2, ((ev.midi ?? 60) - 69) / 12);
      wave = karplusStrongPluck(freq, ev.durationSec, sampleRate, rng, ev.decay);
    }

    const end = Math.min(totalSamples, start + wave.length);
    for (let i = start; i < end; i++) {
      mix[i] += wave[i - start] * ev.gain;
    }
  }

  let peak = 0;
  for (let i = 0; i < mix.length; i++) {
    const abs = Math.abs(mix[i]);
    if (abs > peak) peak = abs;
  }

  if (peak > 1e-6) {
    const norm = targetPeak / peak;
    for (let i = 0; i < mix.length; i++) {
      mix[i] *= norm;
    }
  }

  return mix;
}

export function synthesizeWalkSamples(
  walk: ChordWalk,
  timeline: WalkTimeline,
  sampleRate = 44100,
  options: AudioPerformanceOptions = { pattern: 'slow-strum', clickEnabled: false },
): Float32Array {
  const events = buildWalkPerformanceEvents(walk, timeline, options);
  return renderEventsToSamples(events, timeline.totalDuration, sampleRate, walk.seed + 777, 0.25, 0.82);
}

/** Synthesize an exact loop-length buffer (`timeline.totalDuration`) for seamless Web Audio looping. */
export function synthesizeWalkLoopBuffer(
  ctx: AudioContext,
  walk: ChordWalk,
  timeline: WalkTimeline,
  options: AudioPerformanceOptions,
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const events = buildWalkPerformanceEvents(walk, timeline, options);
  const loopSamples = Math.max(1, Math.round(timeline.totalDuration * sampleRate));
  const raw = renderEventsToSamples(events, timeline.totalDuration, sampleRate, walk.seed + 777, 0.22, 0.8);

  // Fold the natural release tail past the loop end at unity gain (taper(0) === 1.0)
  // so sample (loopSamples - 1) -> sample 0 has zero waveform discontinuity or click.
  const looped = new Float32Array(loopSamples);
  for (let i = 0; i < loopSamples; i++) {
    looped[i] = raw[i] ?? 0;
  }
  const tailLen = Math.max(0, raw.length - loopSamples);
  for (let i = 0; i < tailLen; i++) {
    const targetIdx = i % loopSamples;
    const taper = 0.5 * (1 + Math.cos((Math.PI * i) / Math.max(1, tailLen)));
    looped[targetIdx] += raw[loopSamples + i] * taper;
  }

  // Soft-clip safeguard if folded tail overlaps Beat 1
  let peak = 0;
  for (let i = 0; i < loopSamples; i++) {
    const a = Math.abs(looped[i]);
    if (a > peak) peak = a;
  }
  if (peak > 0.94) {
    const scale = 0.94 / peak;
    for (let i = 0; i < loopSamples; i++) {
      looped[i] *= scale;
    }
  }

  const audioBuffer = ctx.createBuffer(1, loopSamples, sampleRate);
  audioBuffer.getChannelData(0).set(looped);
  return audioBuffer;
}

export function encodeWavBlob(samples: Float32Array, sampleRate = 44100): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

let sharedAudioCtx: AudioContext | null = null;
let activeAuditionSrc: AudioBufferSourceNode | null = null;

export function getAudioContext(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/** Audition a single voicing immediately using the currently selected pattern & tempo. */
export function auditionVoicing(
  voicing: Voicing,
  seed = 42,
  stepDuration = 1.25,
  options: AudioPerformanceOptions = { pattern: 'slow-strum', clickEnabled: false },
): void {
  const ctx = getAudioContext();
  if (activeAuditionSrc) {
    try {
      activeAuditionSrc.stop();
    } catch {
      // ignore
    }
    activeAuditionSrc = null;
  }

  const events = buildStepPerformanceEvents(voicing, 0, 0.01, stepDuration, {
    pattern: options.pattern,
    clickEnabled: false, // keep single-chord audition pure guitar
  });
  const samples = renderEventsToSamples(
    events,
    stepDuration,
    ctx.sampleRate,
    seed + voicing.inversionIndex * 97 + voicing.minFret * 13,
    0.35,
    0.72,
  );

  const audioBuffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  audioBuffer.getChannelData(0).set(samples);

  const src = ctx.createBufferSource();
  src.buffer = audioBuffer;
  src.connect(ctx.destination);
  src.start();
  activeAuditionSrc = src;
}

import { ChordQuality, PitchClass, TabNote, TimelineChord } from '../types/music';

let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!sharedAudioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function playGuitarPluck(midi: number, duration = 0.75, volume = 0.24, when?: number): void {
  const ctx = getAudioContext();
  const start = when ?? ctx.currentTime;
  const freq = midiToFreq(midi);

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc2.type = 'sawtooth';
  osc1.frequency.setValueAtTime(freq, start);
  osc2.frequency.setValueAtTime(freq, start);
  osc2.detune.setValueAtTime(3.5, start);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.setValueAtTime(2.2, start);
  filter.frequency.setValueAtTime(Math.min(4800, freq * 7), start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.9), start + Math.min(0.45, duration * 0.7));

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.009);
  gain.gain.exponentialRampToValueAtTime(volume * 0.45, start + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.35, start);

  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(start);
  osc2.start(start);
  osc1.stop(start + duration + 0.03);
  osc2.stop(start + duration + 0.03);
}

export function playLickSequence(
  notes: TabNote[],
  bpm: number,
  onStep: (stepIndex: number | null) => void,
  onComplete: () => void
): () => void {
  const ctx = getAudioContext();
  const eighthSec = (60 / bpm) * 0.5;
  const baseTime = ctx.currentTime + 0.04;
  const timers: number[] = [];

  notes.forEach((note, idx) => {
    const offsetSec = note.step * eighthSec;
    playGuitarPluck(note.midi, Math.max(0.35, eighthSec * 1.6), 0.22, baseTime + offsetSec);
    const t = window.setTimeout(() => {
      onStep(idx);
    }, offsetSec * 1000);
    timers.push(t);
  });

  const maxStep = notes.reduce((acc, n) => Math.max(acc, n.step), 0);
  const endTimer = window.setTimeout(() => {
    onStep(null);
    onComplete();
  }, (maxStep + 1.5) * eighthSec * 1000);
  timers.push(endTimer);

  return () => {
    timers.forEach((id) => window.clearTimeout(id));
    onStep(null);
  };
}

function getChordVoicingMidi(root: PitchClass, quality: ChordQuality): number[] {
  const base = 48 + root; // C3..B3 range
  switch (quality) {
    case 'maj':
      return [base, base + 4, base + 7, base + 11];
    case 'm':
      return [base, base + 3, base + 7, base + 12];
    case 'm7':
      return [base, base + 3, base + 7, base + 10];
    case 'm7b5':
      return [base, base + 3, base + 6, base + 10];
    case 'dim7':
      return [base, base + 3, base + 6, base + 9];
    case '7':
    default:
      // Warm rootless-friendly 7/9 comp voicing
      return [base, base + 4, base + 7, base + 10, base + 14];
  }
}

function playOrganChord(midiNotes: number[], time: number, duration: number, volume = 0.085): void {
  const ctx = getAudioContext();
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1650, time);
  filter.frequency.exponentialRampToValueAtTime(750, time + duration);

  master.gain.setValueAtTime(0.0001, time);
  master.gain.linearRampToValueAtTime(volume, time + 0.015);
  master.gain.exponentialRampToValueAtTime(volume * 0.5, time + duration * 0.65);
  master.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  filter.connect(master);
  master.connect(ctx.destination);

  midiNotes.forEach((m) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(m), time);
    osc.connect(filter);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  });
}

function playBassNoteScaled(midi: number, time: number, duration: number, volumeScale = 1): void {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(midiToFreq(midi), time);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(420, time);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.24 * volumeScale, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(time);
  osc.stop(time + duration + 0.02);
}

function playDrumHit(type: 'kick' | 'snare' | 'hat', time: number, accent = 1): void {
  const ctx = getAudioContext();

  if (type === 'kick') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    gain.gain.setValueAtTime(0.25 * accent, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(time);
    osc.stop(time + 0.15);
    return;
  }

  // Noise buffer for snare/hat
  const bufferSize = Math.floor(ctx.sampleRate * (type === 'snare' ? 0.12 : 0.05));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = type === 'hat' ? 'highpass' : 'bandpass';
  filter.frequency.setValueAtTime(type === 'hat' ? 7200 : 1900, time);

  const gain = ctx.createGain();
  const peak = (type === 'snare' ? 0.085 : 0.045) * accent;
  gain.gain.setValueAtTime(peak, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + (type === 'snare' ? 0.11 : 0.045));

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(time);
}

export interface SynthEngineCallbacks {
  onBeatTick: (barIndex: number, beatIndex: number) => void;
}

export class BackingTrackSequencer {
  private timerId: number | null = null;
  private beatTimerIds: Set<number> = new Set();
  private isPlaying = false;
  private nextNoteTime = 0;
  private eighthStep = 0; // 0..7 per bar (8 eighth notes)
  private currentBar = 0;

  private bpm = 96;
  private feel: 'shuffle' | 'straight' = 'shuffle';
  private chordLock = false;
  private progression: TimelineChord[] = [];
  private stemVolumes = { drums: 1, bass: 1, chords: 1 };
  private callbacks: SynthEngineCallbacks;

  constructor(callbacks: SynthEngineCallbacks) {
    this.callbacks = callbacks;
  }

  public updateConfig(opts: {
    bpm: number;
    feel: 'shuffle' | 'straight';
    chordLock: boolean;
    progression: TimelineChord[];
    activeBarIndex?: number;
    stemVolumes?: { drums: number; bass: number; chords: number };
  }) {
    this.bpm = opts.bpm;
    this.feel = opts.feel;
    this.chordLock = opts.chordLock;
    this.progression = opts.progression;
    if (opts.stemVolumes) {
      this.stemVolumes = { ...opts.stemVolumes };
    }
    if (typeof opts.activeBarIndex === 'number' && !this.isPlaying) {
      this.currentBar = opts.activeBarIndex % Math.max(1, this.progression.length);
    }
  }

  private clearBeatTimers() {
    this.beatTimerIds.forEach((id) => window.clearTimeout(id));
    this.beatTimerIds.clear();
  }

  public jumpToBar(barIndex: number) {
    if (this.progression.length === 0) return;
    this.clearBeatTimers();
    this.currentBar = ((barIndex % this.progression.length) + this.progression.length) % this.progression.length;
    this.eighthStep = 0;
  }

  public start(startBar = 0) {
    if (this.isPlaying || this.progression.length === 0) return;
    const ctx = getAudioContext();
    this.isPlaying = true;
    this.currentBar = startBar % this.progression.length;
    this.eighthStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.clearBeatTimers();
  }

  private scheduler() {
    if (!this.isPlaying || this.progression.length === 0) return;
    const ctx = getAudioContext();
    const lookahead = 0.11;

    while (this.nextNoteTime < ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentBar, this.eighthStep, this.nextNoteTime);
      this.advanceStep();
    }
  }

  private scheduleStep(barIdx: number, step: number, time: number) {
    const chord = this.progression[barIdx] ?? this.progression[0];
    if (!chord) return;

    const quarterSec = 60 / this.bpm;
    const isDownbeat = step % 2 === 0;
    const beatIdx = Math.floor(step / 2); // 0, 1, 2, 3

    // Emit UI sync callback aligned close to playback time
    const delayMs = Math.max(0, (time - getAudioContext().currentTime) * 1000);
    if (isDownbeat) {
      const capturedBar = barIdx;
      const capturedBeat = beatIdx;
      const tid = window.setTimeout(() => {
        this.beatTimerIds.delete(tid);
        if (this.isPlaying) {
          this.callbacks.onBeatTick(capturedBar, capturedBeat);
        }
      }, delayMs);
      this.beatTimerIds.add(tid);
    }

    // Drums stem
    const drumVol = this.stemVolumes.drums;
    if (drumVol > 0.01) {
      if (step === 0 || step === 4) playDrumHit('kick', time, 1 * drumVol);
      if (step === 2 || step === 6) playDrumHit('snare', time, 0.9 * drumVol);
      if (isDownbeat) {
        playDrumHit('hat', time, 0.85 * drumVol);
      } else if (this.feel === 'shuffle') {
        playDrumHit('hat', time, 0.55 * drumVol);
      }
    }

    // Walking / Shuffle Bass stem
    const bassVol = this.stemVolumes.bass;
    if (bassVol > 0.01) {
      const bassRoot = 36 + chord.root; // C2..B2
      const thirdOffset = chord.quality === 'm' || chord.quality === 'm7' || chord.quality === 'm7b5' ? 3 : 4;
      const fifthOffset = chord.quality === 'm7b5' || chord.quality === 'dim7' ? 6 : 7;
      const seventhOffset = chord.quality === 'maj' ? 9 : 10;

      if (step === 0) playBassNoteScaled(bassRoot, time, quarterSec * 0.85, bassVol);
      if (step === 2) playBassNoteScaled(bassRoot + thirdOffset, time, quarterSec * 0.85, bassVol);
      if (step === 4) playBassNoteScaled(bassRoot + fifthOffset, time, quarterSec * 0.85, bassVol);
      if (step === 6) playBassNoteScaled(bassRoot + seventhOffset, time, quarterSec * 0.85, bassVol);
    }

    // Warm electric organ/guitar comping chords stem
    const chordsVol = this.stemVolumes.chords;
    if (chordsVol > 0.01) {
      const voicing = getChordVoicingMidi(chord.root, chord.quality);
      if (step === 0) {
        playOrganChord(voicing, time, quarterSec * 0.72, 0.08 * chordsVol);
      } else if (step === 3) {
        playOrganChord(voicing, time, quarterSec * 0.35, 0.055 * chordsVol);
      } else if (step === 4) {
        playOrganChord(voicing, time, quarterSec * 0.55, 0.068 * chordsVol);
      } else if (step === 7 && this.feel === 'shuffle') {
        playOrganChord(voicing, time, quarterSec * 0.25, 0.045 * chordsVol);
      }
    }
  }

  private advanceStep() {
    const quarterSec = 60 / this.bpm;
    // Shuffle splits a quarter note into ~2/3 + 1/3 (triplet swing)
    const isDownbeat = this.eighthStep % 2 === 0;
    const stepDuration =
      this.feel === 'shuffle'
        ? isDownbeat
          ? quarterSec * 0.65
          : quarterSec * 0.35
        : quarterSec * 0.5;

    this.nextNoteTime += stepDuration;
    this.eighthStep += 1;

    if (this.eighthStep >= 8) {
      this.eighthStep = 0;
      if (!this.chordLock && this.progression.length > 0) {
        this.currentBar = (this.currentBar + 1) % this.progression.length;
      }
    }
  }
}

import { BarFormCount, ChordQuality, PitchClass, TimelineChord } from '../types/music';
import { mod12 } from './musicTheory';

interface ChordTemplate {
  quality: ChordQuality;
  weights: number[]; // 12-element template relative to root = 0
}

// Weighted templates for Major, Minor, Dominant 7, Minor 7, Half-Diminished (m7b5)
const CHORD_TEMPLATES: ChordTemplate[] = [
  { quality: 'maj', weights: [1.0, 0, 0, 0, 0.85, 0, 0, 0.8, 0, 0, 0, 0] },
  { quality: 'm', weights: [1.0, 0, 0, 0.85, 0, 0, 0, 0.8, 0, 0, 0, 0] },
  { quality: '7', weights: [1.0, 0, 0, 0, 0.82, 0, 0, 0.72, 0, 0, 0.72, 0] },
  { quality: 'm7', weights: [1.0, 0, 0, 0.82, 0, 0, 0, 0.72, 0, 0, 0.72, 0] },
  { quality: 'm7b5', weights: [1.0, 0, 0, 0.8, 0, 0, 0.78, 0, 0, 0, 0.7, 0] },
];

export const REAL_WORLD_BAR_FORMS: Array<{
  count: BarFormCount;
  label: string;
  hint: string;
}> = [
  { count: 8, label: '8 Bars', hint: 'Hook / Bridge' },
  { count: 12, label: '12 Bars', hint: 'Blues / Rock' },
  { count: 16, label: '16 Bars', hint: 'Verse / Funk' },
  { count: 24, label: '24 Bars', hint: 'Double / Extended' },
];

export interface DetectedChordCandidate {
  root: PitchClass;
  quality: ChordQuality;
  confidence: number;
}

export interface SongHarmonicAnalysis {
  bpm: number;
  feel: 'shuffle' | 'straight';
  detectedKeyRoot: PitchClass;
  barSec: number;
  barOffsetSec: number;
  barChromas: number[][];
}

export function matchChromaToChord(
  chroma: number[],
  keyRootBias?: PitchClass
): DetectedChordCandidate {
  let sumSq = 0;
  for (let i = 0; i < 12; i++) sumSq += chroma[i] * chroma[i];
  const norm = Math.sqrt(sumSq) || 1;
  const vec = chroma.map((v) => v / norm);

  let bestRoot: PitchClass = 0;
  let bestQuality: ChordQuality = '7';
  let bestScore = -1;

  // Common rock/blues/pop root degrees relative to key center (I, IV, V, bVII, vi, ii, bIII)
  const commonDegreeBoost = new Set([0, 5, 7, 10, 9, 2, 3]);

  for (let root = 0; root < 12; root++) {
    const degreeRel = keyRootBias !== undefined ? mod12(root - keyRootBias) : -1;
    const diatonicMultiplier =
      keyRootBias !== undefined && commonDegreeBoost.has(degreeRel) ? 1.05 : 1.0;

    for (const tpl of CHORD_TEMPLATES) {
      let dot = 0;
      let tplNormSq = 0;
      for (let i = 0; i < 12; i++) {
        const w = tpl.weights[i];
        if (w > 0) {
          dot += vec[(root + i) % 12] * w;
          tplNormSq += w * w;
        }
      }
      const rawScore = dot / Math.sqrt(tplNormSq);
      const score = rawScore * diatonicMultiplier;
      if (score > bestScore) {
        bestScore = score;
        bestRoot = root as PitchClass;
        bestQuality = tpl.quality;
      }
    }
  }

  return {
    root: bestRoot,
    quality: bestQuality,
    confidence: Math.max(0, Math.min(1, bestScore)),
  };
}

// Compute 12-bin chromagram focused on harmonic core (E2=82Hz .. E5=659Hz)
// so drums, cymbals & shrill vocal overtones do not create false chord jitter
function computeFrameChroma(
  samples: Float32Array,
  startIdx: number,
  frameLen: number,
  sampleRate: number,
  harmonicFocused = true
): number[] {
  const chroma = new Array(12).fill(0);
  const N = Math.min(frameLen, samples.length - startIdx);
  if (N < 512) return chroma;

  const minMidi = harmonicFocused ? 40 : 36;
  const maxMidi = harmonicFocused ? 76 : 83;

  for (let midi = minMidi; midi <= maxMidi; midi++) {
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const omega = (2 * Math.PI * freq) / sampleRate;
    const coeff = 2 * Math.cos(omega);

    let s1 = 0;
    let s2 = 0;
    for (let i = 0; i < N; i += 2) {
      const x = samples[startIdx + i];
      const s0 = x + coeff * s1 - s2;
      s2 = s1;
      s1 = s0;
    }
    const power = Math.max(0, s1 * s1 + s2 * s2 - coeff * s1 * s2);
    const mag = Math.sqrt(power) / (N * 0.5);
    const pc = mod12(midi);
    // Prioritize bass root + rhythm chord mid-register
    const registerWeight = midi >= 43 && midi <= 67 ? 1.2 : 0.85;
    chroma[pc] += mag * registerWeight;
  }

  return chroma;
}

function getRomanForChord(root: PitchClass, quality: ChordQuality, keyRoot: PitchClass): string {
  const rel = mod12(root - keyRoot);
  const isMinor = quality === 'm' || quality === 'm7' || quality === 'm7b5';
  const baseNumerals: Record<number, string> = {
    0: isMinor ? 'i' : 'I',
    1: '♭II',
    2: isMinor ? 'ii' : 'II',
    3: '♭III',
    4: isMinor ? 'iii' : 'III',
    5: isMinor ? 'iv' : 'IV',
    6: '♯IV',
    7: isMinor ? 'v' : 'V',
    8: '♭VI',
    9: isMinor ? 'vi' : 'VI',
    10: '♭VII',
    11: 'vii°',
  };
  const numeral = baseNumerals[rel] ?? 'I';
  if (quality === '7') return `${numeral}7`;
  if (quality === 'm7') return `${numeral}7`;
  if (quality === 'm7b5') return `${numeral}ø`;
  if (quality === 'dim7') return `${numeral}°7`;
  return numeral;
}

// Compact raw bar chromagrams into a clean N-bar real-world song form (8, 12, 16, or 24 bars)
export function compactSongToBarForm(
  analysis: SongHarmonicAnalysis,
  targetBars: BarFormCount
): TimelineChord[] {
  const { barChromas, detectedKeyRoot, barSec, barOffsetSec } = analysis;
  if (barChromas.length === 0) return [];

  const slotChromas: number[][] = Array.from({ length: targetBars }, () =>
    new Array(12).fill(0)
  );
  const slotCounts = new Array(targetBars).fill(0);

  // Fold bars modulo targetBars to average out solos, fills & vocals and reveal the core band loop
  for (let i = 0; i < barChromas.length; i++) {
    const slot = i % targetBars;
    const chroma = barChromas[i];
    for (let pc = 0; pc < 12; pc++) {
      slotChromas[slot][pc] += chroma[pc];
    }
    slotCounts[slot] += 1;
  }

  // If the uploaded clip is shorter than targetBars (e.g., an 8-bar clip viewed as 12 or 24), tile cleanly
  for (let slot = 0; slot < targetBars; slot++) {
    if (slotCounts[slot] === 0) {
      const source = barChromas[slot % barChromas.length];
      for (let pc = 0; pc < 12; pc++) {
        slotChromas[slot][pc] = source[pc];
      }
      slotCounts[slot] = 1;
    }
  }

  // Normalize each slot and match with subtle tonal-center tuning
  const candidates = slotChromas.map((chroma) =>
    matchChromaToChord(chroma, detectedKeyRoot)
  );

  // Harmonic smoothing: eliminate isolated 1-bar micro-glitches surrounded by identical strong chords
  const smoothed = candidates.map((c, idx) => {
    const prev = candidates[(idx - 1 + targetBars) % targetBars];
    const next = candidates[(idx + 1) % targetBars];
    if (
      prev.root === next.root &&
      prev.quality === next.quality &&
      (c.root !== prev.root || c.quality !== prev.quality) &&
      c.confidence < 0.72
    ) {
      return { ...prev, confidence: (prev.confidence + next.confidence) * 0.5 };
    }
    return c;
  });

  return smoothed.map((c, idx) => ({
    id: `compact-${targetBars}-${idx + 1}`,
    barNumber: idx + 1,
    roman: getRomanForChord(c.root, c.quality, detectedKeyRoot),
    root: c.root,
    quality: c.quality,
    startTime: barOffsetSec + idx * barSec,
    endTime: barOffsetSec + (idx + 1) * barSec,
    isTurnaround: idx === targetBars - 1,
    confidence: c.confidence,
  }));
}

export async function analyzeAudioBufferHarmonicForm(
  audioBuffer: AudioBuffer,
  onProgress?: (pct: number) => void
): Promise<SongHarmonicAnalysis> {
  const sampleRate = audioBuffer.sampleRate;
  const length = audioBuffer.length;

  // Mix down channels to mono
  const mono = new Float32Array(length);
  const numChannels = audioBuffer.numberOfChannels;
  for (let ch = 0; ch < numChannels; ch++) {
    const data = audioBuffer.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      mono[i] += data[i] / numChannels;
    }
  }

  const { bpm, feel } = estimateAudioTempoAndFeel(audioBuffer);
  const barSec = (60 / bpm) * 4;
  const barSamples = Math.max(sampleRate * 0.8, Math.floor(barSec * sampleRate));
  const frameSamples = Math.min(Math.floor(barSamples * 0.45), Math.floor(sampleRate * 0.36));

  const totalBars = Math.min(120, Math.max(1, Math.floor(length / barSamples)));
  const rawBars: Array<{ chroma: number[]; energy: number }> = [];

  for (let b = 0; b < totalBars; b++) {
    const barStart = b * barSamples;
    // Sample beat 1 (65% weight) and beat 3 (35% weight) where chord changes naturally sit
    const beat1Start = Math.min(length - frameSamples - 1, barStart + Math.floor(barSamples * 0.12));
    const beat3Start = Math.min(length - frameSamples - 1, barStart + Math.floor(barSamples * 0.56));

    const c1 = computeFrameChroma(mono, Math.max(0, beat1Start), frameSamples, sampleRate, true);
    const c3 = computeFrameChroma(mono, Math.max(0, beat3Start), frameSamples, sampleRate, true);

    const combined = new Array(12).fill(0);
    let energy = 0;
    for (let pc = 0; pc < 12; pc++) {
      const val = c1[pc] * 0.65 + c3[pc] * 0.35;
      combined[pc] = val;
      energy += val;
    }

    rawBars.push({ chroma: combined, energy });

    if (b % 4 === 0 && onProgress) {
      onProgress(Math.min(96, Math.round(((b + 1) / totalBars) * 100)));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Trim near-silent intro bars so Bar 1 locks to the main band entry
  const sortedEnergies = [...rawBars.map((r) => r.energy)].sort((a, b) => a - b);
  const medianEnergy = sortedEnergies[Math.floor(sortedEnergies.length * 0.5)] || 0.001;
  const activeThreshold = medianEnergy * 0.25;

  let firstActiveIdx = rawBars.findIndex((r) => r.energy >= activeThreshold);
  if (firstActiveIdx < 0) firstActiveIdx = 0;

  let lastActiveIdx = rawBars.length - 1;
  while (lastActiveIdx > firstActiveIdx && rawBars[lastActiveIdx].energy < activeThreshold) {
    lastActiveIdx--;
  }

  const activeBars = rawBars
    .slice(firstActiveIdx, lastActiveIdx + 1)
    .filter((r) => r.energy > 0.0005)
    .map((r) => r.chroma);

  // Estimate global song key root across all active bars
  const globalChroma = new Array(12).fill(0);
  for (const bar of activeBars) {
    for (let pc = 0; pc < 12; pc++) {
      globalChroma[pc] += bar[pc];
    }
  }
  const keyMatch = matchChromaToChord(globalChroma);

  if (onProgress) onProgress(100);

  return {
    bpm,
    feel,
    detectedKeyRoot: keyMatch.root,
    barSec,
    barOffsetSec: firstActiveIdx * barSec,
    barChromas: activeBars.length > 0 ? activeBars : rawBars.map((r) => r.chroma),
  };
}

// Live FFT chromagram extraction from AnalyserNode (fftSize = 4096)
export function extractChromaFromFFT(
  freqDataDb: Float32Array,
  sampleRate: number,
  fftSize: number
): number[] {
  const chroma = new Array(12).fill(0);
  const binHz = sampleRate / fftSize;

  // Scan musical range ~65 Hz (C2) to ~1100 Hz (C#6)
  const minBin = Math.max(1, Math.floor(65 / binHz));
  const maxBin = Math.min(freqDataDb.length - 1, Math.ceil(1100 / binHz));

  for (let bin = minBin; bin <= maxBin; bin++) {
    const db = freqDataDb[bin];
    if (db < -78) continue; // Noise gate
    const linear = Math.pow(10, db / 20);
    const freq = bin * binHz;
    const midiFloat = 69 + 12 * Math.log2(freq / 440);
    const midi = Math.round(midiFloat);
    const pc = mod12(midi);
    chroma[pc] += linear;
  }

  return chroma;
}

// Estimate song tempo (60–160 BPM) and rhythmic groove ('shuffle' vs 'straight') via energy onset autocorrelation
export function estimateAudioTempoAndFeel(audioBuffer: AudioBuffer): {
  bpm: number;
  feel: 'shuffle' | 'straight';
} {
  const sampleRate = audioBuffer.sampleRate;
  const maxSeconds = Math.min(audioBuffer.duration, 28);
  const totalSamples = Math.floor(maxSeconds * sampleRate);
  if (totalSamples < sampleRate * 2) {
    return { bpm: 96, feel: 'straight' };
  }

  // Mix to mono (up to 28s)
  const mono = new Float32Array(totalSamples);
  const chCount = audioBuffer.numberOfChannels;
  for (let ch = 0; ch < chCount; ch++) {
    const data = audioBuffer.getChannelData(ch);
    for (let i = 0; i < totalSamples; i++) {
      mono[i] += data[i] / chCount;
    }
  }

  // Compute 10ms RMS onset flux envelope (100 Hz envelope rate)
  const hop = Math.max(1, Math.floor(sampleRate * 0.01));
  const envLen = Math.floor(totalSamples / hop);
  const onset = new Float32Array(envLen);
  let prevEnergy = 0;

  for (let e = 0; e < envLen; e++) {
    let sumSq = 0;
    const base = e * hop;
    for (let j = 0; j < hop; j++) {
      const s = mono[base + j];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / hop);
    onset[e] = Math.max(0, rms - prevEnergy);
    prevEnergy = rms;
  }

  // Autocorrelation across beat lags corresponding to 60..160 BPM (100 Hz envelope => lag = 6000 / bpm)
  let bestLag = 62; // ~97 BPM
  let bestScore = -1;

  for (let bpm = 60; bpm <= 160; bpm++) {
    const lag = Math.round(6000 / bpm);
    let corr = 0;
    for (let i = 0; i < envLen - lag; i++) {
      corr += onset[i] * onset[i + lag];
    }
    // Slight preference for mid-tempo 80–130 BPM to avoid octave errors
    const tempoBias = bpm >= 80 && bpm <= 132 ? 1.08 : 1.0;
    const score = corr * tempoBias;
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }

  const detectedBpm = Math.max(60, Math.min(160, Math.round(6000 / bestLag)));

  // Compare triplet swing subdivision (2/3 of beat) vs straight eighth subdivision (1/2 of beat)
  const halfLag = Math.round(bestLag * 0.5);
  const swingLag = Math.round(bestLag * 0.66);
  let straightCorr = 0;
  let swingCorr = 0;

  for (let i = 0; i < envLen - bestLag; i++) {
    straightCorr += onset[i] * onset[i + halfLag];
    swingCorr += onset[i] * onset[i + swingLag];
  }

  const feel: 'shuffle' | 'straight' = swingCorr > straightCorr * 1.04 ? 'shuffle' : 'straight';
  return { bpm: detectedBpm, feel };
}

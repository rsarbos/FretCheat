/**
 * Music theory engine: tunings, chord formulas, Drop-2 / Drop-3 7th chords,
 * Close / Spread Triad inversions, Diatonic Harmonized Scale walks,
 * Voice-Led Chord Progressions (closest-voice DP solver), and
 * CAGED Chord & Scale / Arpeggio Box walks across the full fretboard.
 */

export const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export const DISPLAY_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
export const FLAT_KEYS = new Set([1, 3, 5, 8, 10]); // Db, Eb, F, Ab, Bb

export const NOTE_TO_PC: Record<string, number> = {
  C: 0, 'B#': 0,
  'C#': 1, DB: 1,
  D: 2,
  'D#': 3, EB: 3,
  E: 4, FB: 4,
  F: 5, 'E#': 5,
  'F#': 6, GB: 6,
  G: 7,
  'G#': 8, AB: 8,
  A: 9,
  'A#': 10, BB: 10,
  B: 11, CB: 11,
};

export type ChordCategory = 'seventh' | 'triad' | 'diatonic' | 'progression' | 'caged';

export type SeventhQuality =
  | 'maj7'
  | 'm7'
  | '7'
  | 'm7b5'
  | 'dim7'
  | '6'
  | 'm6'
  | 'maj7#5'
  | 'mMaj7';
export type TriadQuality = 'maj' | 'min' | 'dim' | 'aug' | 'sus2' | 'sus4';
export type ChordQuality = SeventhQuality | TriadQuality;

export type ScaleType =
  | 'major'
  | 'natural-minor'
  | 'dorian'
  | 'mixolydian'
  | 'lydian'
  | 'harmonic-minor';

export type ProgressionPresetId =
  | 'ii-V-I'
  | 'minor-ii-V-i'
  | 'turnaround'
  | 'backdoor'
  | 'modal-shift'
  | 'andalusian';

export type CagedSubMode =
  | 'caged-major'
  | 'caged-minor'
  | 'pentatonic-minor'
  | 'pentatonic-major'
  | 'caged-modes'
  | 'caged-arpeggio';

export type VoicingType = 'drop2' | 'drop3' | 'triad-close' | 'triad-spread';
export type WalkDirection = 'asc' | 'desc';

export interface ChordFormula {
  intervals: readonly number[];
  roles: readonly string[];
  label: string;
  symbolSuffix: string;
  category: 'seventh' | 'triad';
}

export const CHORD_FORMULAS: Record<ChordQuality, ChordFormula> = {
  // 4-note chords
  maj7: { intervals: [0, 4, 7, 11], roles: ['R', '3', '5', '7'], label: 'Major 7', symbolSuffix: 'maj7', category: 'seventh' },
  m7: { intervals: [0, 3, 7, 10], roles: ['R', 'b3', '5', 'b7'], label: 'Minor 7', symbolSuffix: 'm7', category: 'seventh' },
  '7': { intervals: [0, 4, 7, 10], roles: ['R', '3', '5', 'b7'], label: 'Dominant 7', symbolSuffix: '7', category: 'seventh' },
  m7b5: { intervals: [0, 3, 6, 10], roles: ['R', 'b3', 'b5', 'b7'], label: 'Half-Diminished', symbolSuffix: 'm7b5', category: 'seventh' },
  dim7: { intervals: [0, 3, 6, 9], roles: ['R', 'b3', 'b5', 'bb7'], label: 'Diminished 7', symbolSuffix: 'dim7', category: 'seventh' },
  '6': { intervals: [0, 4, 7, 9], roles: ['R', '3', '5', '6'], label: 'Major 6', symbolSuffix: '6', category: 'seventh' },
  m6: { intervals: [0, 3, 7, 9], roles: ['R', 'b3', '5', '6'], label: 'Minor 6', symbolSuffix: 'm6', category: 'seventh' },
  'maj7#5': { intervals: [0, 4, 8, 11], roles: ['R', '3', '#5', '7'], label: 'Augmented Maj7', symbolSuffix: 'maj7#5', category: 'seventh' },
  mMaj7: { intervals: [0, 3, 7, 11], roles: ['R', 'b3', '5', '7'], label: 'Minor Major 7', symbolSuffix: 'm(maj7)', category: 'seventh' },

  // 3-note triads
  maj: { intervals: [0, 4, 7], roles: ['R', '3', '5'], label: 'Major Triad', symbolSuffix: '', category: 'triad' },
  min: { intervals: [0, 3, 7], roles: ['R', 'b3', '5'], label: 'Minor Triad', symbolSuffix: 'm', category: 'triad' },
  dim: { intervals: [0, 3, 6], roles: ['R', 'b3', 'b5'], label: 'Diminished Triad', symbolSuffix: 'dim', category: 'triad' },
  aug: { intervals: [0, 4, 8], roles: ['R', '3', '#5'], label: 'Augmented Triad', symbolSuffix: 'aug', category: 'triad' },
  sus2: { intervals: [0, 2, 7], roles: ['R', '2', '5'], label: 'Suspended 2 Triad', symbolSuffix: 'sus2', category: 'triad' },
  sus4: { intervals: [0, 5, 7], roles: ['R', '4', '5'], label: 'Suspended 4 Triad', symbolSuffix: 'sus4', category: 'triad' },
};

export interface ScaleDefinition {
  id: ScaleType;
  name: string;
  shortName: string;
  intervals: readonly [number, number, number, number, number, number, number];
  degreeRoles: readonly [string, string, string, string, string, string, string];
  romans: readonly [string, string, string, string, string, string, string];
  seventhQualities: readonly [
    SeventhQuality,
    SeventhQuality,
    SeventhQuality,
    SeventhQuality,
    SeventhQuality,
    SeventhQuality,
    SeventhQuality,
  ];
  triadQualities: readonly [
    TriadQuality,
    TriadQuality,
    TriadQuality,
    TriadQuality,
    TriadQuality,
    TriadQuality,
    TriadQuality,
  ];
}

export const SCALE_DEFINITIONS: Record<ScaleType, ScaleDefinition> = {
  major: {
    id: 'major',
    name: 'Major (Ionian)',
    shortName: 'Major',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeRoles: ['R', '2', '3', '4', '5', '6', '7'],
    romans: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'],
    seventhQualities: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'],
    triadQualities: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
  },
  'natural-minor': {
    id: 'natural-minor',
    name: 'Natural Minor (Aeolian)',
    shortName: 'Minor',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeRoles: ['R', '2', 'b3', '4', '5', 'b6', 'b7'],
    romans: ['i', 'ii°', 'bIII', 'iv', 'v', 'bVI', 'bVII'],
    seventhQualities: ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'],
    triadQualities: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
  },
  dorian: {
    id: 'dorian',
    name: 'Dorian',
    shortName: 'Dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degreeRoles: ['R', '2', 'b3', '4', '5', '6', 'b7'],
    romans: ['i', 'ii', 'bIII', 'IV', 'v', 'vi°', 'bVII'],
    seventhQualities: ['m7', 'm7', 'maj7', '7', 'm7', 'm7b5', 'maj7'],
    triadQualities: ['min', 'min', 'maj', 'maj', 'min', 'dim', 'maj'],
  },
  mixolydian: {
    id: 'mixolydian',
    name: 'Mixolydian',
    shortName: 'Mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degreeRoles: ['R', '2', '3', '4', '5', '6', 'b7'],
    romans: ['I', 'ii', 'iii°', 'IV', 'v', 'vi', 'bVII'],
    seventhQualities: ['7', 'm7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7'],
    triadQualities: ['maj', 'min', 'dim', 'maj', 'min', 'min', 'maj'],
  },
  lydian: {
    id: 'lydian',
    name: 'Lydian',
    shortName: 'Lydian',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degreeRoles: ['R', '2', '3', '#4', '5', '6', '7'],
    romans: ['I', 'II', 'iii', '#iv°', 'V', 'vi', 'vii'],
    seventhQualities: ['maj7', '7', 'm7', 'm7b5', 'maj7', 'm7', 'm7'],
    triadQualities: ['maj', 'maj', 'min', 'dim', 'maj', 'min', 'min'],
  },
  'harmonic-minor': {
    id: 'harmonic-minor',
    name: 'Harmonic Minor',
    shortName: 'Harm. Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeRoles: ['R', '2', 'b3', '4', '5', 'b6', '7'],
    romans: ['i', 'ii°', 'bIII+', 'iv', 'V', 'bVI', 'vii°'],
    seventhQualities: ['mMaj7', 'm7b5', 'maj7#5', 'm7', '7', 'maj7', 'dim7'],
    triadQualities: ['min', 'dim', 'aug', 'min', 'maj', 'maj', 'dim'],
  },
};

export const SCALE_TYPES: ScaleType[] = [
  'major',
  'natural-minor',
  'dorian',
  'mixolydian',
  'lydian',
  'harmonic-minor',
];

export interface ProgressionStepDef {
  semitones: number;
  seventhQuality: SeventhQuality;
  triadQuality: TriadQuality;
  romanSeventh: string;
  romanTriad: string;
}

export interface ProgressionPreset {
  id: ProgressionPresetId;
  name: string;
  shortName: string;
  romansSummary: string;
  steps: readonly ProgressionStepDef[];
}

export const PROGRESSION_PRESETS: Record<ProgressionPresetId, ProgressionPreset> = {
  'ii-V-I': {
    id: 'ii-V-I',
    name: 'Major ii–V–I Cadence',
    shortName: 'ii–V–I',
    romansSummary: 'ii7 – V7 – Imaj7',
    steps: [
      { semitones: 2, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'ii7', romanTriad: 'ii' },
      { semitones: 7, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'V7', romanTriad: 'V' },
      { semitones: 0, seventhQuality: 'maj7', triadQuality: 'maj', romanSeventh: 'Imaj7', romanTriad: 'I' },
    ],
  },
  'minor-ii-V-i': {
    id: 'minor-ii-V-i',
    name: 'Minor iiø–V–i Cadence',
    shortName: 'Minor ii–V–i',
    romansSummary: 'iiø7 – V7 – im7',
    steps: [
      { semitones: 2, seventhQuality: 'm7b5', triadQuality: 'dim', romanSeventh: 'iiø7', romanTriad: 'ii°' },
      { semitones: 7, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'V7', romanTriad: 'V' },
      { semitones: 0, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'im7', romanTriad: 'i' },
    ],
  },
  turnaround: {
    id: 'turnaround',
    name: 'Jazz Turnaround (I–vi–ii–V)',
    shortName: 'I–vi–ii–V',
    romansSummary: 'Imaj7 – vi7 – ii7 – V7',
    steps: [
      { semitones: 0, seventhQuality: 'maj7', triadQuality: 'maj', romanSeventh: 'Imaj7', romanTriad: 'I' },
      { semitones: 9, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'vi7', romanTriad: 'vi' },
      { semitones: 2, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'ii7', romanTriad: 'ii' },
      { semitones: 7, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'V7', romanTriad: 'V' },
    ],
  },
  backdoor: {
    id: 'backdoor',
    name: 'Backdoor Modal Cadence',
    shortName: 'Backdoor',
    romansSummary: 'iv7 – bVII7 – Imaj7',
    steps: [
      { semitones: 5, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'iv7', romanTriad: 'iv' },
      { semitones: 10, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'bVII7', romanTriad: 'bVII' },
      { semitones: 0, seventhQuality: 'maj7', triadQuality: 'maj', romanSeventh: 'Imaj7', romanTriad: 'I' },
    ],
  },
  'modal-shift': {
    id: 'modal-shift',
    name: 'Modal Interchange Shift',
    shortName: 'Modal Shift',
    romansSummary: 'Imaj7 – iv7 – bVImaj7 – bVII7',
    steps: [
      { semitones: 0, seventhQuality: 'maj7', triadQuality: 'maj', romanSeventh: 'Imaj7', romanTriad: 'I' },
      { semitones: 5, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'iv7', romanTriad: 'iv' },
      { semitones: 8, seventhQuality: 'maj7', triadQuality: 'maj', romanSeventh: 'bVImaj7', romanTriad: 'bVI' },
      { semitones: 10, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'bVII7', romanTriad: 'bVII' },
    ],
  },
  andalusian: {
    id: 'andalusian',
    name: 'Minor Walkdown Cycle',
    shortName: 'Walkdown',
    romansSummary: 'im7 – bVII7 – bVImaj7 – V7',
    steps: [
      { semitones: 0, seventhQuality: 'm7', triadQuality: 'min', romanSeventh: 'im7', romanTriad: 'i' },
      { semitones: 10, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'bVII7', romanTriad: 'bVII' },
      { semitones: 8, seventhQuality: 'maj7', triadQuality: 'maj', romanSeventh: 'bVImaj7', romanTriad: 'bVI' },
      { semitones: 7, seventhQuality: '7', triadQuality: 'maj', romanSeventh: 'V7', romanTriad: 'V' },
    ],
  },
};

export const PROGRESSION_IDS: ProgressionPresetId[] = [
  'ii-V-I',
  'minor-ii-V-i',
  'turnaround',
  'backdoor',
  'modal-shift',
  'andalusian',
];

export interface CagedModeInfo {
  id: CagedSubMode;
  name: string;
  shortName: string;
  isBox: boolean;
}

export const CAGED_MODES: Record<CagedSubMode, CagedModeInfo> = {
  'caged-major': { id: 'caged-major', name: 'CAGED Major Chords', shortName: 'CAGED Maj', isBox: false },
  'caged-minor': { id: 'caged-minor', name: 'CAGED Minor Chords', shortName: 'CAGED Min', isBox: false },
  'pentatonic-minor': { id: 'pentatonic-minor', name: 'Minor Pentatonic Boxes', shortName: 'Min Pent.', isBox: true },
  'pentatonic-major': { id: 'pentatonic-major', name: 'Major Pentatonic Boxes', shortName: 'Maj Pent.', isBox: true },
  'caged-modes': { id: 'caged-modes', name: 'Modal CAGED Positions', shortName: 'Modal Boxes', isBox: true },
  'caged-arpeggio': { id: 'caged-arpeggio', name: 'CAGED Arpeggio Boxes', shortName: 'Arp. Boxes', isBox: true },
};

export const CAGED_SUBMODES: CagedSubMode[] = [
  'caged-major',
  'caged-minor',
  'pentatonic-minor',
  'pentatonic-major',
  'caged-modes',
  'caged-arpeggio',
];

export const SEVENTH_QUALITIES: SeventhQuality[] = [
  'maj7',
  'm7',
  '7',
  'm7b5',
  'dim7',
  '6',
  'm6',
  'maj7#5',
];

export const TRIAD_QUALITIES: TriadQuality[] = [
  'maj',
  'min',
  'dim',
  'aug',
  'sus2',
  'sus4',
];

export const DEFAULT_TUNING_STR = 'E2-A2-D3-G3-B3-E4';

export const TUNING_PRESETS: { name: string; value: string }[] = [
  { name: 'Standard (E–A–D–G–B–E)', value: 'E2-A2-D3-G3-B3-E4' },
  { name: 'Drop D (D–A–D–G–B–E)', value: 'D2-A2-D3-G3-B3-E4' },
  { name: 'Eb Standard', value: 'Eb2-Ab2-Db3-Gb3-Bb3-Eb4' },
  { name: 'All Fourths (E–A–D–G–C–F)', value: 'E2-A2-D3-G3-C4-F4' },
  { name: 'DADGAD', value: 'D2-A2-D3-G3-A3-D4' },
];

export const STRING_GROUPS: Record<VoicingType, Record<string, number[]>> = {
  drop2: {
    'E-A-D-G': [0, 1, 2, 3],
    'A-D-G-B': [1, 2, 3, 4],
    'D-G-B-E': [2, 3, 4, 5],
  },
  drop3: {
    'E-D-G-B': [0, 2, 3, 4],
    'A-G-B-E': [1, 3, 4, 5],
  },
  'triad-close': {
    'E-A-D': [0, 1, 2],
    'A-D-G': [1, 2, 3],
    'D-G-B': [2, 3, 4],
    'G-B-E': [3, 4, 5],
  },
  'triad-spread': {
    'E-A-G': [0, 1, 3],
    'A-D-B': [1, 2, 4],
    'D-G-E': [2, 3, 5],
  },
};

export const VOICING_DISPLAY: Record<VoicingType, string> = {
  drop2: 'Drop-2',
  drop3: 'Drop-3',
  'triad-close': 'Close Triad',
  'triad-spread': 'Spread Triad',
};

export function isTriadVoicing(v: VoicingType): boolean {
  return v === 'triad-close' || v === 'triad-spread';
}

export interface Tuning {
  names: string[];
  midi: number[];
  numStrings: number;
  label: string;
}

export interface Voicing {
  strings: number[];
  frets: number[];
  midiNotes: number[];
  noteNames: string[];
  roles: string[];
  inversionIndex: number;
  shapeLabel: string;
  chordName?: string;
  roman?: string;
  isScaleBox?: boolean;
  minFret: number;
  maxFret: number;
  span: number;
  centerFretPos: number;
  avgFret: number;
  fullStringFrets: (number | null)[];
  tabString: string;
}

export interface ChordWalk {
  category: ChordCategory;
  root: string;
  rootPc: number;
  quality: ChordQuality;
  scaleType?: ScaleType;
  progressionId?: ProgressionPresetId;
  cagedSubMode?: CagedSubMode;
  isBoxWalk?: boolean;
  voicingType: VoicingType;
  stringGroupName: string;
  stringIndices: number[];
  tuning: Tuning;
  direction: WalkDirection;
  steps: Voicing[];
  seed: number;
  chordName: string;
  voicingLabel: string;
  groupDisplay: string;
}

export interface WalkConfig {
  category: ChordCategory;
  root: string; // note name or 'auto'
  quality: ChordQuality | 'auto';
  scaleType: ScaleType;
  progressionId: ProgressionPresetId;
  cagedSubMode: CagedSubMode;
  voicingType: VoicingType | 'auto';
  stringGroup: string; // e.g. 'A-D-G-B', 'D-G-B', or 'auto'
  tuningStr: string;
  direction: WalkDirection;
  octaveUp: boolean;
  returnStart: boolean;
  maxFret?: number;
  seed: number;
}

/** Deterministic Mulberry32 PRNG */
export function createSeededRng(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngChoice<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

const NOTE_RE = /^([A-Ga-g])([#bB]?)(-?\d+)?$/;

export function parseNotePc(note: string): [number, string] {
  const m = NOTE_RE.exec(note.trim());
  if (!m) {
    throw new Error(`Invalid note name: ${note}`);
  }
  const letter = m[1].toUpperCase();
  const acc = m[2] === 'B' ? 'b' : m[2];
  const raw = letter + acc;
  const pc = NOTE_TO_PC[raw.toUpperCase()];
  if (pc === undefined) {
    throw new Error(`Unknown note name: ${note}`);
  }
  return [pc, raw];
}

export function pcToName(pc: number, preferFlats = false): string {
  const palette = preferFlats ? FLAT_NAMES : SHARP_NAMES;
  return palette[((pc % 12) + 12) % 12];
}

const FLAT_MINOR_ROOTS = new Set([0, 2, 5, 7]); // C, D, F, G
const FLAT_DOM_ROOTS = new Set([0, 5]); // C, F

/** Decide enharmonic spelling (flats vs sharps) from root + chord/scale interval roles. */
export function preferFlatsForRoles(
  rootPc: number,
  rootName: string,
  roles: readonly string[],
  forceFlats = false,
): boolean {
  if (forceFlats) return true;
  if (rootName.includes('#')) return false;
  if (rootName.includes('b') || rootName === 'F') return true;
  const pc = ((rootPc % 12) + 12) % 12;
  const hasFlatMinor = roles.some(
    (r) => r === 'b3' || r === 'b5' || r === 'b6' || r === 'b2' || r === 'bb7',
  );
  if (hasFlatMinor) return FLAT_MINOR_ROOTS.has(pc);
  if (roles.includes('b7')) return FLAT_DOM_ROOTS.has(pc);
  return false;
}

/** Return the exact display chord (or scale/arpeggio) name for a step, including slash-bass on inverted chords. */
export function formatStepChordName(walk: ChordWalk, step: Voicing): string {
  const baseName = step.chordName ?? walk.chordName;
  if (walk.isBoxWalk) return baseName;
  const bassNote = step.noteNames[0];
  const bassIsRoot = step.roles[0] === 'R';
  if (!bassIsRoot && bassNote) {
    return `${baseName}/${bassNote}`;
  }
  return baseName;
}

export function parseTuning(tuningStr: string): Tuning {
  const tokens = tuningStr
    .trim()
    .split(/[,\s-]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length !== 6) {
    throw new Error(`Expected 6 strings in tuning (e.g. ${DEFAULT_TUNING_STR}), got ${tokens.length}.`);
  }
  const names: string[] = [];
  const midi: number[] = [];
  for (const tok of tokens) {
    const m = NOTE_RE.exec(tok);
    if (!m || m[3] === undefined) {
      throw new Error(`Tuning note must include octave (e.g. E2), got "${tok}".`);
    }
    const [pc, norm] = parseNotePc(m[1] + m[2]);
    const octave = parseInt(m[3], 10);
    names.push(norm);
    midi.push((octave + 1) * 12 + pc);
  }
  return {
    names,
    midi,
    numStrings: 6,
    label: names.join('-'),
  };
}

function makeVoicing(
  strings: number[],
  frets: number[],
  midiNotes: number[],
  noteNames: string[],
  roles: string[],
  inversionIndex: number,
  shapeLabel = '',
  numStrings = 6,
  chordName?: string,
  roman?: string,
  isScaleBox = false,
): Voicing {
  const nonzero = frets.filter((f) => f > 0);
  const minFret = nonzero.length ? Math.min(...nonzero) : 0;
  const maxFret = frets.length ? Math.max(...frets) : 0;
  const span = nonzero.length ? Math.max(...nonzero) - Math.min(...nonzero) : 0;
  const positions = frets.map((f) => (f === 0 ? -0.35 : f - 0.5));
  const centerFretPos = positions.length
    ? 0.5 * (Math.min(...positions) + Math.max(...positions))
    : 0;
  const avgFret = frets.length ? frets.reduce((acc, f) => acc + f, 0) / frets.length : 0;

  const fullStringFrets: (number | null)[] = Array(numStrings).fill(null);
  for (let i = 0; i < strings.length; i++) {
    // For scale boxes with multiple frets per string, keep the lowest fret on each string for open-string markers
    const sIdx = strings[i];
    if (fullStringFrets[sIdx] === null || frets[i] < fullStringFrets[sIdx]!) {
      fullStringFrets[sIdx] = frets[i];
    }
  }

  let tabString: string;
  if (isScaleBox) {
    const uniqueFrets = frets.length;
    tabString = `fr ${minFret}–${maxFret} · ${uniqueFrets} notes`;
  } else {
    tabString = fullStringFrets.map((f) => (f === null ? 'x' : String(f))).join(' ');
  }

  return {
    strings,
    frets,
    midiNotes,
    noteNames,
    roles,
    inversionIndex,
    shapeLabel,
    chordName,
    roman,
    isScaleBox,
    minFret,
    maxFret,
    span,
    centerFretPos,
    avgFret,
    fullStringFrets,
    tabString,
  };
}

function withMeta(
  v: Voicing,
  shapeLabel: string,
  chordName?: string,
  roman?: string,
): Voicing {
  return {
    ...v,
    shapeLabel,
    ...(chordName !== undefined ? { chordName } : {}),
    ...(roman !== undefined ? { roman } : {}),
  };
}

function shiftOctave(v: Voicing, octaves = 1, numStrings = 6): Voicing {
  const delta = 12 * octaves;
  return makeVoicing(
    v.strings,
    v.frets.map((f) => f + delta),
    v.midiNotes.map((m) => m + delta),
    v.noteNames,
    v.roles,
    v.inversionIndex,
    v.shapeLabel,
    numStrings,
    v.chordName,
    v.roman,
    Boolean(v.isScaleBox),
  );
}

interface VoicingTemplate {
  offsets: number[];
  roles: string[];
  bassPcOffset: number;
  invIndex: number;
}

function dropVoicingTemplates(
  intervals: readonly number[],
  roles: readonly string[],
  drop: 2 | 3,
): VoicingTemplate[] {
  const n = intervals.length;
  const templates: VoicingTemplate[] = [];

  for (let inv = 0; inv < n; inv++) {
    const closeSemi: number[] = [];
    const closeRole: string[] = [];
    for (let k = 0; k < n; k++) {
      const idx = (inv + k) % n;
      let semi = intervals[idx];
      while (closeSemi.length > 0 && semi <= closeSemi[closeSemi.length - 1]) {
        semi += 12;
      }
      closeSemi.push(semi);
      closeRole.push(roles[idx]);
    }

    const dropIdx = n - drop;
    const dropped: [number, string] = [closeSemi[dropIdx] - 12, closeRole[dropIdx]];
    const remaining: [number, string][] = [];
    for (let i = 0; i < n; i++) {
      if (i !== dropIdx) {
        remaining.push([closeSemi[i], closeRole[i]]);
      }
    }

    const voiced = [...remaining, dropped].sort((a, b) => a[0] - b[0]);
    const bass = voiced[0][0];
    templates.push({
      offsets: voiced.map((item) => item[0] - bass),
      roles: voiced.map((item) => item[1]),
      bassPcOffset: ((bass % 12) + 12) % 12,
      invIndex: inv,
    });
  }
  return templates;
}

function triadVoicingTemplates(
  intervals: readonly number[],
  roles: readonly string[],
  spread: boolean,
): VoicingTemplate[] {
  const n = intervals.length; // 3
  const templates: VoicingTemplate[] = [];

  for (let inv = 0; inv < n; inv++) {
    const closeSemi: number[] = [];
    const closeRole: string[] = [];
    for (let k = 0; k < n; k++) {
      const idx = (inv + k) % n;
      let semi = intervals[idx];
      while (closeSemi.length > 0 && semi <= closeSemi[closeSemi.length - 1]) {
        semi += 12;
      }
      closeSemi.push(semi);
      closeRole.push(roles[idx]);
    }

    const voiced: [number, string][] = spread
      ? [
          [closeSemi[0], closeRole[0]],
          [closeSemi[2], closeRole[2]],
          [closeSemi[1] + 12, closeRole[1]],
        ]
      : [
          [closeSemi[0], closeRole[0]],
          [closeSemi[1], closeRole[1]],
          [closeSemi[2], closeRole[2]],
        ];

    const bass = voiced[0][0];
    templates.push({
      offsets: voiced.map((item) => item[0] - bass),
      roles: voiced.map((item) => item[1]),
      bassPcOffset: ((bass % 12) + 12) % 12,
      invIndex: inv,
    });
  }
  return templates;
}

function triadInversionLabel(invIndex: number): string {
  if (invIndex === 0) return 'Root Position';
  if (invIndex === 1) return '1st Inversion';
  return '2nd Inversion';
}

export function generateCandidateVoicings(
  rootPc: number,
  quality: ChordQuality,
  voicingType: VoicingType,
  tuning: Tuning,
  stringIndices: number[],
  preferFlats = false,
  minFret = 1,
  maxFret = 23,
  maxSpan = 4,
): Voicing[] {
  const formula = CHORD_FORMULAS[quality];
  const templates = isTriadVoicing(voicingType)
    ? triadVoicingTemplates(formula.intervals, formula.roles, voicingType === 'triad-spread')
    : dropVoicingTemplates(formula.intervals, formula.roles, voicingType === 'drop2' ? 2 : 3);

  const bassOpen = tuning.midi[stringIndices[0]];
  const candidates: Voicing[] = [];

  for (const tpl of templates) {
    const targetBassPc = (rootPc + tpl.bassPcOffset) % 12;
    const firstFret = (((targetBassPc - bassOpen) % 12) + 12) % 12;
    for (let baseFret = firstFret; baseFret <= maxFret; baseFret += 12) {
      const bassMidi = bassOpen + baseFret;
      const midis = tpl.offsets.map((off) => bassMidi + off);
      const frets = midis.map((m, i) => m - tuning.midi[stringIndices[i]]);

      if (frets.some((f) => f < minFret || f > maxFret)) continue;
      const nonzero = frets.filter((f) => f > 0);
      if (nonzero.length && Math.max(...nonzero) - Math.min(...nonzero) > maxSpan) continue;

      const noteNames = midis.map((m) => pcToName(m % 12, preferFlats));

      candidates.push(
        makeVoicing(
          stringIndices,
          frets,
          midis,
          noteNames,
          tpl.roles,
          tpl.invIndex,
          '',
          tuning.numStrings,
        ),
      );
    }
  }

  candidates.sort((a, b) => {
    if (a.avgFret !== b.avgFret) return a.avgFret - b.avgFret;
    if (a.minFret !== b.minFret) return a.minFret - b.minFret;
    for (let i = 0; i < Math.min(a.frets.length, b.frets.length); i++) {
      if (a.frets[i] !== b.frets[i]) return a.frets[i] - b.frets[i];
    }
    return 0;
  });

  return candidates;
}

export function resolveStringGroup(
  voicingType: VoicingType,
  stringGroup: string,
  rng: () => number,
): [string, number[]] {
  const available = STRING_GROUPS[voicingType];
  const keys = Object.keys(available);

  if (stringGroup === 'auto') {
    const name = rngChoice(rng, keys);
    return [name, available[name]];
  }

  const key = stringGroup.toUpperCase().replace(/–/g, '-').replace(/\s+/g, '');
  if (key in available) {
    return [key, available[key]];
  }

  const defaultKey =
    voicingType === 'drop2'
      ? 'A-D-G-B'
      : voicingType === 'triad-close'
        ? 'D-G-B'
        : voicingType === 'triad-spread'
          ? 'A-D-B'
          : keys[0];
  return [defaultKey, available[defaultKey]];
}

/**
 * Voice-leading transition cost between two voicings on the same string set.
 * Rewards anchored common tones and minimizes total finger travel & individual voice leaps.
 */
function voiceLeadingCost(u: Voicing, v: Voicing): number {
  const n = Math.min(u.frets.length, v.frets.length);
  let totalMove = 0;
  let maxMove = 0;
  let commonTones = 0;
  for (let i = 0; i < n; i++) {
    const d = Math.abs(u.frets[i] - v.frets[i]);
    totalMove += d;
    if (d > maxMove) maxMove = d;
    if (d === 0) commonTones += 1;
  }
  const leapPenalty = maxMove > 3 ? (maxMove - 3) * 4.5 : 0;
  const spanPenalty = v.span > 4 ? (v.span - 4) * 3 : 0;
  return totalMove * 1.6 + leapPenalty + spanPenalty - commonTones * 1.4;
}

/**
 * Build a Voice-Led Chord Progression walk (ii-V-I, Minor ii-V-i, Turnarounds, Modal Shifts)
 * using dynamic programming to minimize finger movement and lock common tones in place.
 */
function buildVoiceLedProgressionWalk(
  rootName: string,
  rootPc: number,
  preferFlats: boolean,
  progressionId: ProgressionPresetId,
  voicingType: VoicingType,
  groupName: string,
  groupIndices: number[],
  tuning: Tuning,
  direction: WalkDirection,
  octaveUp: boolean,
  returnStart: boolean,
  maxFret: number,
  seed: number,
): ChordWalk {
  const preset = PROGRESSION_PRESETS[progressionId] ?? PROGRESSION_PRESETS['ii-V-I'];
  const useTriads = isTriadVoicing(voicingType);

  // Build candidate voicings for each step of the progression
  const stepCandidates: Voicing[][] = preset.steps.map((st) => {
    const chordRootPc = (rootPc + st.semitones) % 12;
    const q: ChordQuality = useTriads ? st.triadQuality : st.seventhQuality;
    const roman = useTriads ? st.romanTriad : st.romanSeventh;
    const rootUsesFlats = preferFlats || roman.startsWith('b');
    const chordRootName = pcToName(chordRootPc, rootUsesFlats);
    const stepPreferFlats = preferFlatsForRoles(
      chordRootPc,
      chordRootName,
      CHORD_FORMULAS[q].roles,
      rootUsesFlats,
    );
    const chordName = `${chordRootName}${CHORD_FORMULAS[q].symbolSuffix}`;

    let cands = generateCandidateVoicings(
      chordRootPc,
      q,
      voicingType,
      tuning,
      groupIndices,
      stepPreferFlats,
      1,
      Math.min(maxFret, 18),
      4,
    );
    if (cands.length === 0) {
      cands = generateCandidateVoicings(
        chordRootPc,
        q,
        voicingType,
        tuning,
        groupIndices,
        stepPreferFlats,
        0,
        maxFret,
        5,
      );
    }
    if (cands.length === 0) {
      throw new Error(`Could not find playable ${VOICING_DISPLAY[voicingType]} voicing for ${chordName} on ${groupName}.`);
    }
    return cands.map((v) => withMeta(v, `${roman} · ${CHORD_FORMULAS[q].label}`, chordName, roman));
  });

  // Helper: solve optimal voice-led chain targeting a comfortable fret center
  const solveZoneChain = (targetCenterFret: number, minZoneFret: number, maxZoneFret: number): Voicing[] => {
    const filtered = stepCandidates.map((cands) => {
      const inZone = cands.filter((v) => v.avgFret >= minZoneFret && v.avgFret <= maxZoneFret);
      return inZone.length > 0 ? inZone : cands;
    });

    const numSteps = filtered.length;
    let bestPath: Voicing[] | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let s0 = 0; s0 < filtered[0].length; s0++) {
      const startV = filtered[0][s0];
      // DP tables: cost[t][i] = min cost to reach candidate i at step t
      const costs: number[][] = [filtered[0].map((_, idx) => (idx === s0 ? 0 : Number.POSITIVE_INFINITY))];
      const parents: number[][] = [filtered[0].map(() => -1)];

      for (let t = 1; t < numSteps; t++) {
        const prevCands = filtered[t - 1];
        const currCands = filtered[t];
        const rowCost = new Array<number>(currCands.length).fill(Number.POSITIVE_INFINITY);
        const rowParent = new Array<number>(currCands.length).fill(-1);

        for (let j = 0; j < currCands.length; j++) {
          for (let i = 0; i < prevCands.length; i++) {
            const base = costs[t - 1][i];
            if (!Number.isFinite(base)) continue;
            const c = base + voiceLeadingCost(prevCands[i], currCands[j]);
            if (c < rowCost[j]) {
              rowCost[j] = c;
              rowParent[j] = i;
            }
          }
        }
        costs.push(rowCost);
        parents.push(rowParent);
      }

      const lastRow = costs[numSteps - 1];
      for (let lastIdx = 0; lastIdx < lastRow.length; lastIdx++) {
        if (!Number.isFinite(lastRow[lastIdx])) continue;
        // Include smooth cyclic closure cost back to chord 0 so looping feels seamless
        const closeCost = voiceLeadingCost(filtered[numSteps - 1][lastIdx], startV) * 0.55;
        const zoneBias = Math.abs(startV.avgFret - targetCenterFret) * 0.55;
        const total = lastRow[lastIdx] + closeCost + zoneBias;

        if (total < bestScore) {
          bestScore = total;
          const path: Voicing[] = new Array(numSteps);
          let cur = lastIdx;
          for (let t = numSteps - 1; t >= 0; t--) {
            path[t] = filtered[t][cur];
            cur = parents[t][cur];
          }
          bestPath = path;
        }
      }
    }

    return bestPath ?? filtered.map((c) => c[0]);
  };

  // Ascending = warm lower-mid neck (fr 3–9), Descending = upper-mid neck (fr 8–14)
  const primaryChain =
    direction === 'asc'
      ? solveZoneChain(5.5, 1, 11)
      : solveZoneChain(10.5, 6, 16);

  const steps: Voicing[] = [];
  const labelWithMove = (chain: Voicing[], suffix = ''): Voicing[] =>
    chain.map((v, idx) => {
      const prev = idx > 0 ? chain[idx - 1] : null;
      let moveTag = '';
      if (prev) {
        let anchored = 0;
        let moved = 0;
        for (let k = 0; k < Math.min(prev.frets.length, v.frets.length); k++) {
          const d = Math.abs(v.frets[k] - prev.frets[k]);
          if (d === 0) anchored++;
          moved += d;
        }
        moveTag =
          anchored > 0
            ? ` · ${anchored} held`
            : moved <= 4
              ? ` · close shift`
              : '';
      }
      const roman = v.roman ?? '';
      return withMeta(v, `${roman}${suffix}${moveTag}`, v.chordName, roman);
    });

  steps.push(...labelWithMove(primaryChain));

  // If octaveUp is checked, walk a second voice-led pass in the complementary upper/lower zone!
  if (octaveUp) {
    const secondTarget = direction === 'asc' ? primaryChain[0].avgFret + 5.5 : Math.max(3, primaryChain[0].avgFret - 5.5);
    const secondMin = direction === 'asc' ? Math.min(14, Math.floor(primaryChain[0].avgFret + 3)) : 1;
    const secondMax = direction === 'asc' ? Math.min(maxFret, 21) : Math.max(8, Math.ceil(primaryChain[0].avgFret - 1));
    const secondaryChain = solveZoneChain(secondTarget, secondMin, secondMax);
    const isDifferent =
      secondaryChain[0].avgFret !== primaryChain[0].avgFret ||
      secondaryChain[0].tabString !== primaryChain[0].tabString;
    if (isDifferent) {
      const zoneLabel = direction === 'asc' ? ' (Upper Pos)' : ' (Lower Pos)';
      steps.push(...labelWithMove(secondaryChain, zoneLabel));
    }
  }

  if (returnStart && steps.length > 0) {
    steps.push({ ...steps[0] });
  }

  const actualGroupName = groupIndices.map((idx) => tuning.names[idx]).join('-');

  return {
    category: 'progression',
    root: rootName,
    rootPc,
    quality: useTriads ? preset.steps[0].triadQuality : preset.steps[0].seventhQuality,
    progressionId,
    voicingType,
    stringGroupName: groupName,
    stringIndices: groupIndices,
    tuning,
    direction,
    steps,
    seed,
    chordName: `${rootName} ${preset.shortName}`,
    voicingLabel: `${VOICING_DISPLAY[voicingType]} · Voice-Led`,
    groupDisplay: actualGroupName.replace(/-/g, '–'),
  };
}

/**
 * Standard-tuning CAGED chord form descriptors.
 * `rootString`: the reference string whose fret determines the movable anchor.
 * `rootOffsetFromAnchor`: how many frets above the anchor the root sits on `rootString`.
 */
interface CagedChordShapeDef {
  letter: 'C' | 'A' | 'G' | 'E' | 'D';
  rootString: number;
  rootOffsetFromAnchor: number;
  entries: readonly { stringIdx: number; fretOffset: number; role: string }[];
}

const CAGED_MAJOR_SHAPES: readonly CagedChordShapeDef[] = [
  {
    letter: 'C',
    rootString: 1,
    rootOffsetFromAnchor: 3,
    entries: [
      { stringIdx: 1, fretOffset: 3, role: 'R' },
      { stringIdx: 2, fretOffset: 2, role: '3' },
      { stringIdx: 3, fretOffset: 0, role: '5' },
      { stringIdx: 4, fretOffset: 1, role: 'R' },
      { stringIdx: 5, fretOffset: 0, role: '3' },
    ],
  },
  {
    letter: 'A',
    rootString: 1,
    rootOffsetFromAnchor: 0,
    entries: [
      { stringIdx: 1, fretOffset: 0, role: 'R' },
      { stringIdx: 2, fretOffset: 2, role: '5' },
      { stringIdx: 3, fretOffset: 2, role: 'R' },
      { stringIdx: 4, fretOffset: 2, role: '3' },
      { stringIdx: 5, fretOffset: 0, role: '5' },
    ],
  },
  {
    letter: 'G',
    rootString: 0,
    rootOffsetFromAnchor: 3,
    entries: [
      { stringIdx: 0, fretOffset: 3, role: 'R' },
      { stringIdx: 1, fretOffset: 2, role: '3' },
      { stringIdx: 2, fretOffset: 0, role: '5' },
      { stringIdx: 3, fretOffset: 0, role: 'R' },
      { stringIdx: 4, fretOffset: 0, role: '3' },
      { stringIdx: 5, fretOffset: 3, role: 'R' },
    ],
  },
  {
    letter: 'E',
    rootString: 0,
    rootOffsetFromAnchor: 0,
    entries: [
      { stringIdx: 0, fretOffset: 0, role: 'R' },
      { stringIdx: 1, fretOffset: 2, role: '5' },
      { stringIdx: 2, fretOffset: 2, role: 'R' },
      { stringIdx: 3, fretOffset: 1, role: '3' },
      { stringIdx: 4, fretOffset: 0, role: '5' },
      { stringIdx: 5, fretOffset: 0, role: 'R' },
    ],
  },
  {
    letter: 'D',
    rootString: 2,
    rootOffsetFromAnchor: 0,
    entries: [
      { stringIdx: 2, fretOffset: 0, role: 'R' },
      { stringIdx: 3, fretOffset: 2, role: '5' },
      { stringIdx: 4, fretOffset: 3, role: 'R' },
      { stringIdx: 5, fretOffset: 2, role: '3' },
    ],
  },
];

const CAGED_MINOR_SHAPES: readonly CagedChordShapeDef[] = [
  {
    letter: 'C',
    rootString: 1,
    rootOffsetFromAnchor: 3,
    entries: [
      { stringIdx: 1, fretOffset: 3, role: 'R' },
      { stringIdx: 2, fretOffset: 1, role: 'b3' },
      { stringIdx: 3, fretOffset: 0, role: '5' },
      { stringIdx: 4, fretOffset: 1, role: 'R' },
    ],
  },
  {
    letter: 'A',
    rootString: 1,
    rootOffsetFromAnchor: 0,
    entries: [
      { stringIdx: 1, fretOffset: 0, role: 'R' },
      { stringIdx: 2, fretOffset: 2, role: '5' },
      { stringIdx: 3, fretOffset: 2, role: 'R' },
      { stringIdx: 4, fretOffset: 1, role: 'b3' },
      { stringIdx: 5, fretOffset: 0, role: '5' },
    ],
  },
  {
    letter: 'G',
    rootString: 0,
    rootOffsetFromAnchor: 3,
    entries: [
      { stringIdx: 0, fretOffset: 3, role: 'R' },
      { stringIdx: 1, fretOffset: 1, role: 'b3' },
      { stringIdx: 2, fretOffset: 0, role: '5' },
      { stringIdx: 3, fretOffset: 0, role: 'R' },
      { stringIdx: 4, fretOffset: 3, role: '5' },
      { stringIdx: 5, fretOffset: 3, role: 'R' },
    ],
  },
  {
    letter: 'E',
    rootString: 0,
    rootOffsetFromAnchor: 0,
    entries: [
      { stringIdx: 0, fretOffset: 0, role: 'R' },
      { stringIdx: 1, fretOffset: 2, role: '5' },
      { stringIdx: 2, fretOffset: 2, role: 'R' },
      { stringIdx: 3, fretOffset: 0, role: 'b3' },
      { stringIdx: 4, fretOffset: 0, role: '5' },
      { stringIdx: 5, fretOffset: 0, role: 'R' },
    ],
  },
  {
    letter: 'D',
    rootString: 2,
    rootOffsetFromAnchor: 0,
    entries: [
      { stringIdx: 2, fretOffset: 0, role: 'R' },
      { stringIdx: 3, fretOffset: 2, role: '5' },
      { stringIdx: 4, fretOffset: 3, role: 'R' },
      { stringIdx: 5, fretOffset: 1, role: 'b3' },
    ],
  },
];

const STANDARD_MIDI = [40, 45, 50, 55, 59, 64]; // E2 A2 D3 G3 B3 E4

/**
 * Compute the 5 sorted CAGED anchor frets (within 0..11) for a given rootPc and tuning.
 */
function getCagedAnchors(rootPc: number, tuning: Tuning): { letter: 'C' | 'A' | 'G' | 'E' | 'D'; anchor: number }[] {
  const specs: { letter: 'C' | 'A' | 'G' | 'E' | 'D'; rootString: number; offset: number }[] = [
    { letter: 'C', rootString: 1, offset: 3 },
    { letter: 'A', rootString: 1, offset: 0 },
    { letter: 'G', rootString: 0, offset: 3 },
    { letter: 'E', rootString: 0, offset: 0 },
    { letter: 'D', rootString: 2, offset: 0 },
  ];

  const items = specs.map((sp) => {
    const openPc = ((tuning.midi[sp.rootString] % 12) + 12) % 12;
    const rootFret = (((rootPc - openPc) % 12) + 12) % 12;
    let anchor = rootFret - sp.offset;
    if (anchor < 0) anchor += 12;
    return { letter: sp.letter, anchor };
  });

  items.sort((a, b) => a.anchor - b.anchor);
  return items;
}

/**
 * Build a 6-string strictly-ascending scale or arpeggio box inside `[winStart, winEnd]`.
 */
function buildWindowBoxVoicing(
  rootPc: number,
  intervals: readonly number[],
  intervalRoles: readonly string[],
  tuning: Tuning,
  winStart: number,
  winEnd: number,
  preferFlats: boolean,
  shapeLabel: string,
  chordName: string,
  roman: string,
  invIdx: number,
): Voicing {
  const pcToRole = new Map<number, string>();
  for (let i = 0; i < intervals.length; i++) {
    pcToRole.set((rootPc + intervals[i]) % 12, intervalRoles[i]);
  }

  // First find the lowest pitch in the window on each string (used to avoid cross-string duplicates)
  const firstMidiPerString: (number | null)[] = tuning.midi.map((openMidi) => {
    for (let f = winStart; f <= winEnd; f++) {
      if (f < 0) continue;
      const pc = (((openMidi + f) % 12) + 12) % 12;
      if (pcToRole.has(pc)) {
        return openMidi + f;
      }
    }
    return null;
  });

  const strings: number[] = [];
  const frets: number[] = [];
  const midiNotes: number[] = [];
  const noteNames: string[] = [];
  const roles: string[] = [];

  let prevMaxMidi = -999;

  for (let s = 0; s < tuning.numStrings; s++) {
    const openMidi = tuning.midi[s];
    // Find next string's lowest pitch in window so we don't duplicate it on string s
    let nextCeiling = Number.POSITIVE_INFINITY;
    for (let ns = s + 1; ns < tuning.numStrings; ns++) {
      if (firstMidiPerString[ns] !== null) {
        nextCeiling = firstMidiPerString[ns]!;
        break;
      }
    }

    for (let f = winStart; f <= winEnd; f++) {
      if (f < 0) continue;
      const m = openMidi + f;
      if (m <= prevMaxMidi) continue;
      if (m >= nextCeiling) break;
      const pc = ((m % 12) + 12) % 12;
      const role = pcToRole.get(pc);
      if (role !== undefined) {
        strings.push(s);
        frets.push(f);
        midiNotes.push(m);
        noteNames.push(pcToName(pc, preferFlats));
        roles.push(role);
        prevMaxMidi = m;
      }
    }
  }

  return makeVoicing(
    strings,
    frets,
    midiNotes,
    noteNames,
    roles,
    invIdx,
    shapeLabel,
    tuning.numStrings,
    chordName,
    roman,
    true,
  );
}

/**
 * Build the 5 interlocking 2-note-per-string Pentatonic Boxes (Major or Minor)
 * starting from the nut and walking up to the 15th+ fret.
 */
function buildPentatonicBoxes(
  rootName: string,
  rootPc: number,
  isMinor: boolean,
  preferFlats: boolean,
  tuning: Tuning,
  maxFret: number,
): Voicing[] {
  const intervals = isMinor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  const degreeRoles = isMinor ? ['R', 'b3', '4', '5', 'b7'] : ['R', '2', '3', '5', '6'];
  // Canonical box numbering & CAGED form associations keyed by the starting scale degree on low E
  const minorBoxMeta = [
    { boxNum: 1, form: 'Em' }, // starts on R
    { boxNum: 2, form: 'Dm' }, // starts on b3
    { boxNum: 3, form: 'Cm' }, // starts on 4
    { boxNum: 4, form: 'Am' }, // starts on 5
    { boxNum: 5, form: 'Gm' }, // starts on b7
  ];
  const majorBoxMeta = [
    { boxNum: 1, form: 'G' }, // starts on R (Wait: G/E forms: E-shape starts on 6? Actually in standard CAGED: R on low E = G/E, let's map cleanly!)
    { boxNum: 2, form: 'E' },
    { boxNum: 3, form: 'D' },
    { boxNum: 4, form: 'C' },
    { boxNum: 5, form: 'A' },
  ];

  // Wait: verify standard CAGED Major Pentatonic Box names on low E:
  // For C Major Pentatonic (C D E G A):
  // E fret 0 (E=3) -> 0-3 (E,G) -> C Form!
  // E fret 3 (G=5) -> 3-5 (G,A) -> A Form!
  // E fret 5 (A=6) -> 5-8 (A,C) -> G Form! (same box as Am Box 1!)
  // E fret 8 (C=R) -> 8-10 (C,D) -> E Form! (root C on fret 8 low E!)
  // E fret 10 (D=2) -> 10-12 (D,E) -> D Form!
  const majorFormByDegIdx = [
    { boxNum: 1, form: 'E' }, // deg 0 (R) -> E form (e.g. C at fr 8)
    { boxNum: 2, form: 'D' }, // deg 1 (2) -> D form (D at fr 10)
    { boxNum: 3, form: 'C' }, // deg 2 (3) -> C form (E at fr 0/12)
    { boxNum: 4, form: 'A' }, // deg 3 (5) -> A form (G at fr 3)
    { boxNum: 5, form: 'G' }, // deg 4 (6) -> G form (A at fr 5)
  ];
  void majorBoxMeta;

  const pcToRole = new Map<number, string>();
  const pcToDegIdx = new Map<number, number>();
  for (let i = 0; i < intervals.length; i++) {
    const pc = (rootPc + intervals[i]) % 12;
    pcToRole.set(pc, degreeRoles[i]);
    pcToDegIdx.set(pc, i);
  }

  // Find all 5 scale frets on string 0 within [0..11]
  const lowEOpen = tuning.midi[0];
  const startFrets: { fret: number; degIdx: number }[] = [];
  for (let f = 0; f < 12; f++) {
    const pc = (((lowEOpen + f) % 12) + 12) % 12;
    const degIdx = pcToDegIdx.get(pc);
    if (degIdx !== undefined) {
      startFrets.push({ fret: f, degIdx });
    }
  }
  startFrets.sort((a, b) => a.fret - b.fret);

  const chordTitle = isMinor ? `${rootName}m Pentatonic` : `${rootName} Pentatonic`;
  const boxes: Voicing[] = [];

  for (let idx = 0; idx < startFrets.length; idx++) {
    const { fret: startF, degIdx } = startFrets[idx];
    const meta = isMinor ? minorBoxMeta[degIdx] : majorFormByDegIdx[degIdx];

    const strings: number[] = [];
    const frets: number[] = [];
    const midiNotes: number[] = [];
    const noteNames: string[] = [];
    const roles: string[] = [];

    let prevMaxMidi = lowEOpen + startF - 1;

    for (let s = 0; s < tuning.numStrings; s++) {
      const openMidi = tuning.midi[s];
      let pickedOnString = 0;
      for (let f = 0; f <= maxFret; f++) {
        const m = openMidi + f;
        if (m <= prevMaxMidi) continue;
        const pc = ((m % 12) + 12) % 12;
        const role = pcToRole.get(pc);
        if (role !== undefined) {
          strings.push(s);
          frets.push(f);
          midiNotes.push(m);
          noteNames.push(pcToName(pc, preferFlats));
          roles.push(role);
          prevMaxMidi = m;
          pickedOnString++;
          if (pickedOnString === 2) break;
        }
      }
    }

    const label = `Box ${meta.boxNum} · ${meta.form} Form`;
    boxes.push(
      makeVoicing(
        strings,
        frets,
        midiNotes,
        noteNames,
        roles,
        meta.boxNum - 1,
        label,
        tuning.numStrings,
        chordTitle,
        `Box ${meta.boxNum}`,
        true,
      ),
    );
  }

  return boxes;
}

/**
 * Build a CAGED Chord Walk or Scale / Arpeggio Box Walk from the nut up to the 15th+ fret.
 */
function buildCagedOrBoxWalk(
  rootName: string,
  rootPc: number,
  preferFlats: boolean,
  cagedSubMode: CagedSubMode,
  scaleType: ScaleType,
  quality: ChordQuality,
  voicingType: VoicingType,
  groupName: string,
  groupIndices: number[],
  tuning: Tuning,
  direction: WalkDirection,
  octaveUp: boolean,
  returnStart: boolean,
  maxFret: number,
  seed: number,
): ChordWalk {
  const modeInfo = CAGED_MODES[cagedSubMode] ?? CAGED_MODES['caged-major'];
  let baseSteps: Voicing[] = [];
  let displayTitle = rootName;
  let voicingLabel = modeInfo.name;

  if (cagedSubMode === 'caged-major' || cagedSubMode === 'caged-minor') {
    const isMinor = cagedSubMode === 'caged-minor';
    const shapes = isMinor ? CAGED_MINOR_SHAPES : CAGED_MAJOR_SHAPES;
    const chordTitle = isMinor ? `${rootName}m` : rootName;
    displayTitle = chordTitle;
    voicingLabel = isMinor ? 'CAGED Minor' : 'CAGED Major';

    const built: { anchor: number; voicing: Voicing }[] = [];

    for (let sIdx = 0; sIdx < shapes.length; sIdx++) {
      const def = shapes[sIdx];
      const rootOpenPc = ((tuning.midi[def.rootString] % 12) + 12) % 12;
      const rootFret = (((rootPc - rootOpenPc) % 12) + 12) % 12;
      let anchor = rootFret - def.rootOffsetFromAnchor;
      if (anchor < 0) anchor += 12;

      const rootDelta = tuning.midi[def.rootString] - STANDARD_MIDI[def.rootString];
      const strings: number[] = [];
      const frets: number[] = [];
      const midiNotes: number[] = [];
      const noteNames: string[] = [];
      const roles: string[] = [];

      for (const entry of def.entries) {
        // Compensate for any non-standard tuning string offset relative to the root string
        const stringShift = STANDARD_MIDI[entry.stringIdx] - tuning.midi[entry.stringIdx] + rootDelta;
        const fret = anchor + entry.fretOffset + stringShift;
        if (fret < 0 || fret > maxFret) continue;
        const m = tuning.midi[entry.stringIdx] + fret;
        strings.push(entry.stringIdx);
        frets.push(fret);
        midiNotes.push(m);
        const cagedFlats = preferFlatsForRoles(
          rootPc,
          rootName,
          isMinor ? ['R', 'b3', '5'] : ['R', '3', '5'],
          preferFlats,
        );
        noteNames.push(pcToName(m % 12, cagedFlats));
        roles.push(entry.role);
      }

      const formTitle = isMinor ? `${def.letter}m Shape` : `${def.letter} Shape`;
      const v = makeVoicing(
        strings,
        frets,
        midiNotes,
        noteNames,
        roles,
        sIdx,
        formTitle,
        tuning.numStrings,
        chordTitle,
        def.letter,
        false,
      );
      built.push({ anchor, voicing: v });
    }

    built.sort((a, b) => a.anchor - b.anchor || a.voicing.avgFret - b.voicing.avgFret);
    baseSteps = built.map((b) => b.voicing);
  } else if (cagedSubMode === 'pentatonic-minor' || cagedSubMode === 'pentatonic-major') {
    const isMinor = cagedSubMode === 'pentatonic-minor';
    displayTitle = isMinor ? `${rootName}m Pentatonic` : `${rootName} Pentatonic`;
    voicingLabel = '5 Interlocking Boxes';
    const pentFlats = preferFlatsForRoles(
      rootPc,
      rootName,
      isMinor ? ['R', 'b3', '4', '5', 'b7'] : ['R', '2', '3', '5', '6'],
      preferFlats,
    );
    baseSteps = buildPentatonicBoxes(rootName, rootPc, isMinor, pentFlats, tuning, maxFret);
  } else if (cagedSubMode === 'caged-modes') {
    const scale = SCALE_DEFINITIONS[scaleType] ?? SCALE_DEFINITIONS.major;
    displayTitle = `${rootName} ${scale.shortName}`;
    voicingLabel = '5 CAGED Positions';
    const scaleFlats = preferFlatsForRoles(rootPc, rootName, scale.degreeRoles, preferFlats);
    const anchors = getCagedAnchors(rootPc, tuning);

    baseSteps = anchors.map((item, idx) => {
      const winStart = item.letter === 'C' ? item.anchor : Math.max(0, item.anchor - 1);
      const winEnd = winStart + 4;
      return buildWindowBoxVoicing(
        rootPc,
        scale.intervals,
        scale.degreeRoles,
        tuning,
        winStart,
        winEnd,
        scaleFlats,
        `Pos ${idx + 1} · ${item.letter} Form`,
        displayTitle,
        `${item.letter} Form`,
        idx,
      );
    });
  } else {
    // 'caged-arpeggio': 5 CAGED Arpeggio Boxes for the chosen chord quality
    const q: ChordQuality = CHORD_FORMULAS[quality] ? quality : 'maj7';
    const formula = CHORD_FORMULAS[q];
    displayTitle = `${rootName}${formula.symbolSuffix}`;
    voicingLabel = '5 CAGED Arpeggios';
    const arpFlats = preferFlatsForRoles(rootPc, rootName, formula.roles, preferFlats);
    const anchors = getCagedAnchors(rootPc, tuning);

    baseSteps = anchors.map((item, idx) => {
      const winStart = item.letter === 'C' ? item.anchor : Math.max(0, item.anchor - 1);
      const winEnd = winStart + 4;
      return buildWindowBoxVoicing(
        rootPc,
        formula.intervals,
        formula.roles,
        tuning,
        winStart,
        winEnd,
        arpFlats,
        `${item.letter} Form Arpeggio`,
        displayTitle,
        `${item.letter} Form`,
        idx,
      );
    });
  }

  // Assemble final ascending/descending sequence with optional Octave Up (reaching 15th+ fret!)
  const first = baseSteps[0];
  const steps: Voicing[] = [];

  if (direction === 'asc') {
    steps.push(...baseSteps);
    if (octaveUp && first && first.maxFret + 12 <= maxFret) {
      const oct = shiftOctave(first, 1, tuning.numStrings);
      steps.push(withMeta(oct, `${first.shapeLabel} — Octave Up`, first.chordName, first.roman));
    }
    if (returnStart && first) {
      steps.push({ ...first });
    }
  } else {
    if (octaveUp && first && first.maxFret + 12 <= maxFret) {
      const oct = shiftOctave(first, 1, tuning.numStrings);
      steps.push(withMeta(oct, `${first.shapeLabel} — Octave Up`, first.chordName, first.roman));
    }
    steps.push(...[...baseSteps].reverse());
    if (returnStart && steps.length > 0) {
      steps.push({ ...steps[0] });
    }
  }

  return {
    category: 'caged',
    root: rootName,
    rootPc,
    quality,
    scaleType: cagedSubMode === 'caged-modes' ? scaleType : undefined,
    cagedSubMode,
    isBoxWalk: modeInfo.isBox,
    voicingType,
    stringGroupName: groupName,
    stringIndices: [0, 1, 2, 3, 4, 5],
    tuning,
    direction,
    steps,
    seed,
    chordName: displayTitle,
    voicingLabel,
    groupDisplay: 'All 6 Strings',
  };
}

/**
 * Build a Diatonic Harmonized Scale walk: walks through all 7 scale degrees
 * (I -> ii -> iii -> IV -> V -> vi -> vii° -> I 8va) using parallel voicings
 * ascending smoothly along a single fixed string set.
 */
function buildDiatonicScaleWalk(
  rootName: string,
  rootPc: number,
  preferFlats: boolean,
  scaleType: ScaleType,
  voicingType: VoicingType,
  groupName: string,
  groupIndices: number[],
  tuning: Tuning,
  direction: WalkDirection,
  octaveUp: boolean,
  returnStart: boolean,
  maxFret: number,
  seed: number,
): ChordWalk {
  const scale = SCALE_DEFINITIONS[scaleType];
  const useTriads = isTriadVoicing(voicingType);
  const degreeQualities: readonly ChordQuality[] = useTriads
    ? scale.triadQualities
    : scale.seventhQualities;
  const numInvs = useTriads ? 3 : 4;

  const scaleFlats = preferFlatsForRoles(rootPc, rootName, scale.degreeRoles, preferFlats);

  const degreeCandidates: Voicing[][] = scale.intervals.map((semi, degIdx) => {
    const degPc = (rootPc + semi) % 12;
    const q = degreeQualities[degIdx];
    const roman = scale.romans[degIdx];
    const degRootFlats = scaleFlats || roman.startsWith('b');
    const degRootName = pcToName(degPc, degRootFlats);
    const degPreferFlats = preferFlatsForRoles(
      degPc,
      degRootName,
      CHORD_FORMULAS[q].roles,
      degRootFlats,
    );
    const degChordName = `${degRootName}${CHORD_FORMULAS[q].symbolSuffix}`;

    let cands = generateCandidateVoicings(
      degPc,
      q,
      voicingType,
      tuning,
      groupIndices,
      degPreferFlats,
      0,
      maxFret,
      4,
    );
    if (cands.length === 0) {
      cands = generateCandidateVoicings(
        degPc,
        q,
        voicingType,
        tuning,
        groupIndices,
        degPreferFlats,
        0,
        maxFret,
        5,
      );
    }
    return cands.map((v) => withMeta(v, `${roman} · ${degChordName}`, degChordName, roman));
  });

  interface ChainCandidate {
    chain: Voicing[];
    score: number;
  }

  let bestChain: ChainCandidate | null = null;

  for (let inv = 0; inv < numInvs; inv++) {
    const tonicCands = degreeCandidates[0].filter((v) => v.inversionIndex === inv);
    for (const startV of tonicCands) {
      const chain: Voicing[] = [startV];
      let prevBass = startV.frets[0];
      let valid = true;

      for (let deg = 1; deg < 7; deg++) {
        const sameInv = degreeCandidates[deg].filter(
          (v) => v.inversionIndex === inv && v.frets[0] > prevBass && v.frets[0] <= prevBass + 4,
        );
        const anyMatching =
          sameInv.length > 0
            ? sameInv
            : degreeCandidates[deg].filter(
                (v) => v.frets[0] > prevBass && v.frets[0] <= prevBass + 5,
              );

        if (anyMatching.length === 0) {
          valid = false;
          break;
        }
        anyMatching.sort((a, b) => a.frets[0] - b.frets[0] || a.span - b.span);
        const chosen = anyMatching[0];
        chain.push(chosen);
        prevBass = chosen.frets[0];
      }

      if (!valid) continue;

      const fitsOctave = startV.maxFret + 12 <= maxFret;
      const prefersFretted = startV.minFret >= 1 ? 0 : 12;
      const rootInBassBonus = startV.roles[0] === 'R' ? -6 : 0;
      const maxSpanInChain = Math.max(...chain.map((v) => v.span));
      const octavePenalty = octaveUp && !fitsOctave ? 100 : 0;

      const score =
        octavePenalty +
        startV.minFret * 2 +
        prefersFretted +
        rootInBassBonus +
        maxSpanInChain * 3;

      if (!bestChain || score < bestChain.score) {
        bestChain = { chain, score };
      }
    }
  }

  if (!bestChain) {
    const fallbackChain: Voicing[] = [];
    let cursor = -1;
    for (let deg = 0; deg < 7; deg++) {
      const cands = degreeCandidates[deg];
      if (cands.length === 0) {
        throw new Error(
          `Could not build harmonized ${rootName} ${scale.shortName} walk on ${groupName}.`,
        );
      }
      const next = cands.find((v) => v.frets[0] > cursor) ?? cands[cands.length - 1];
      fallbackChain.push(next);
      cursor = next.frets[0];
    }
    bestChain = { chain: fallbackChain, score: 999 };
  }

  const labeledAsc = bestChain.chain.map((v, idx) => {
    const roman = scale.romans[idx];
    const qLabel = CHORD_FORMULAS[degreeQualities[idx]].label;
    return withMeta(v, `${roman} · ${qLabel}`, v.chordName, roman);
  });

  const first = labeledAsc[0];
  const steps: Voicing[] = [];

  if (direction === 'asc') {
    steps.push(...labeledAsc);
    if (octaveUp && first.maxFret + 12 <= maxFret) {
      const oct = shiftOctave(first, 1, tuning.numStrings);
      steps.push(withMeta(oct, `${first.roman ?? 'I'} — Octave Up`, first.chordName, first.roman));
    }
    if (returnStart) {
      steps.push({ ...first });
    }
  } else {
    if (octaveUp && first.maxFret + 12 <= maxFret) {
      const oct = shiftOctave(first, 1, tuning.numStrings);
      steps.push(withMeta(oct, `${first.roman ?? 'I'} — Octave Up`, first.chordName, first.roman));
    }
    steps.push(...[...labeledAsc].reverse());
    if (returnStart) {
      steps.push({ ...steps[0] });
    }
  }

  const actualGroupName = groupIndices.map((idx) => tuning.names[idx]).join('-');

  return {
    category: 'diatonic',
    root: rootName,
    rootPc,
    quality: degreeQualities[0],
    scaleType,
    voicingType,
    stringGroupName: groupName,
    stringIndices: groupIndices,
    tuning,
    direction,
    steps,
    seed,
    chordName: `${rootName} ${scale.shortName}`,
    voicingLabel: `${VOICING_DISPLAY[voicingType]}`,
    groupDisplay: actualGroupName.replace(/-/g, '–'),
  };
}

export function buildChordWalk(config: WalkConfig): ChordWalk {
  const maxFret = config.maxFret ?? 24;
  const rng = createSeededRng(config.seed);
  const tuning = parseTuning(config.tuningStr || DEFAULT_TUNING_STR);
  const category = config.category;

  let rootPc: number;
  let rootName: string;
  let preferFlats: boolean;

  if (config.root.toLowerCase() === 'auto') {
    rootPc = Math.floor(rng() * 12);
    preferFlats = FLAT_KEYS.has(rootPc);
    rootName = pcToName(rootPc, preferFlats);
  } else {
    [rootPc, rootName] = parseNotePc(config.root);
    preferFlats = rootName.includes('b') || rootName === 'F';
  }

  // 1. Voice-Led Chord Progressions
  if (category === 'progression') {
    const voicingType: VoicingType =
      config.voicingType === 'auto'
        ? rngChoice(rng, ['drop2', 'drop3', 'triad-close', 'triad-spread'] as const)
        : config.voicingType;
    const [groupName, groupIndices] = resolveStringGroup(voicingType, config.stringGroup, rng);
    return buildVoiceLedProgressionWalk(
      rootName,
      rootPc,
      preferFlats,
      config.progressionId || 'ii-V-I',
      voicingType,
      groupName,
      groupIndices,
      tuning,
      config.direction,
      config.octaveUp,
      config.returnStart,
      maxFret,
      config.seed,
    );
  }

  // 2. CAGED & Scale / Arpeggio Box Walks
  if (category === 'caged') {
    const cagedSubMode: CagedSubMode = config.cagedSubMode || 'caged-major';
    const voicingType: VoicingType =
      config.voicingType === 'auto' ? 'drop2' : config.voicingType;
    const [groupName, groupIndices] = resolveStringGroup(voicingType, config.stringGroup, rng);
    const arpQuality: ChordQuality =
      config.quality === 'auto'
        ? rngChoice(rng, ['maj7', 'm7', '7', 'm7b5'] as const)
        : config.quality;
    return buildCagedOrBoxWalk(
      rootName,
      rootPc,
      preferFlats,
      cagedSubMode,
      config.scaleType || 'major',
      arpQuality,
      voicingType,
      groupName,
      groupIndices,
      tuning,
      config.direction,
      config.octaveUp,
      config.returnStart,
      maxFret,
      config.seed,
    );
  }

  // 3. Diatonic Harmonized Scale Walk
  if (category === 'diatonic') {
    const voicingType: VoicingType =
      config.voicingType === 'auto'
        ? rngChoice(rng, ['drop2', 'drop3', 'triad-close', 'triad-spread'] as const)
        : config.voicingType;
    const [groupName, groupIndices] = resolveStringGroup(voicingType, config.stringGroup, rng);
    return buildDiatonicScaleWalk(
      rootName,
      rootPc,
      preferFlats,
      config.scaleType || 'major',
      voicingType,
      groupName,
      groupIndices,
      tuning,
      config.direction,
      config.octaveUp,
      config.returnStart,
      maxFret,
      config.seed,
    );
  }

  // 4. Single-chord 7th or Triad Inversion Walk
  let quality: ChordQuality;
  if (config.quality === 'auto') {
    quality =
      category === 'triad'
        ? rngChoice(rng, ['maj', 'min', 'sus2', 'sus4'] as const)
        : rngChoice(rng, ['maj7', 'm7', '7', 'm7b5'] as const);
  } else if (CHORD_FORMULAS[config.quality].category !== category) {
    quality = category === 'triad' ? 'maj' : 'maj7';
  } else {
    quality = config.quality;
  }

  let voicingType: VoicingType;
  if (config.voicingType === 'auto') {
    voicingType =
      category === 'triad'
        ? rngChoice(rng, ['triad-close', 'triad-spread'] as const)
        : rngChoice(rng, ['drop2', 'drop3'] as const);
  } else if (category === 'triad' && !isTriadVoicing(config.voicingType)) {
    voicingType = 'triad-close';
  } else if (category === 'seventh' && isTriadVoicing(config.voicingType)) {
    voicingType = 'drop2';
  } else {
    voicingType = config.voicingType;
  }

  const [groupName, groupIndices] = resolveStringGroup(voicingType, config.stringGroup, rng);
  const actualGroupName = groupIndices.map((idx) => tuning.names[idx]).join('-');
  const cycleLen = category === 'triad' ? 3 : 4;
  const chordFlats = preferFlatsForRoles(
    rootPc,
    rootName,
    CHORD_FORMULAS[quality].roles,
    preferFlats,
  );

  let candidates = generateCandidateVoicings(
    rootPc,
    quality,
    voicingType,
    tuning,
    groupIndices,
    chordFlats,
    1,
    maxFret,
    4,
  );

  if (candidates.length < cycleLen) {
    candidates = generateCandidateVoicings(
      rootPc,
      quality,
      voicingType,
      tuning,
      groupIndices,
      chordFlats,
      0,
      maxFret,
      5,
    );
  }

  if (candidates.length < cycleLen) {
    candidates = generateCandidateVoicings(
      rootPc,
      quality,
      voicingType,
      tuning,
      groupIndices,
      chordFlats,
      0,
      maxFret,
      6,
    );
  }

  if (candidates.length < cycleLen) {
    throw new Error(
      `Could not find ${cycleLen} distinct playable ${VOICING_DISPLAY[voicingType]} voicings for ${rootName}${CHORD_FORMULAS[quality].symbolSuffix} on ${actualGroupName}.`,
    );
  }

  let chosenWindow: Voicing[] | null = null;
  let fallbackWindow: Voicing[] | null = null;

  for (let start = 0; start <= candidates.length - cycleLen; start++) {
    const win = candidates.slice(start, start + cycleLen);
    const distinctInvs = new Set(win.map((v) => v.inversionIndex));
    if (distinctInvs.size < cycleLen) continue;
    let strictlyIncreasing = true;
    for (let i = 0; i < cycleLen - 1; i++) {
      if (win[i + 1].avgFret <= win[i].avgFret) {
        strictlyIncreasing = false;
        break;
      }
    }
    if (!strictlyIncreasing) continue;
    if (!fallbackWindow) fallbackWindow = win;
    if (!config.octaveUp || win[0].maxFret + 12 <= maxFret) {
      chosenWindow = win;
      break;
    }
  }

  let baseCycle = chosenWindow || fallbackWindow;
  if (!baseCycle) {
    const seen = new Set<number>();
    baseCycle = [];
    for (const v of candidates) {
      if (!seen.has(v.inversionIndex)) {
        seen.add(v.inversionIndex);
        baseCycle.push(v);
      }
      if (baseCycle.length === cycleLen) break;
    }
  }

  baseCycle = [...baseCycle].sort((a, b) =>
    a.avgFret !== b.avgFret ? a.avgFret - b.avgFret : a.minFret - b.minFret,
  );

  const formula = CHORD_FORMULAS[quality];
  const fullChordName = `${rootName}${formula.symbolSuffix}`;

  const labeledAsc = baseCycle.map((v, i) => {
    const label =
      category === 'triad' ? triadInversionLabel(v.inversionIndex) : `Shape ${i + 1}`;
    return withMeta(v, label, fullChordName);
  });

  const firstLabel = labeledAsc[0].shapeLabel;
  const steps: Voicing[] = [];

  if (config.direction === 'asc') {
    steps.push(...labeledAsc);
    if (config.octaveUp && labeledAsc[0].maxFret + 12 <= maxFret) {
      steps.push(
        withMeta(
          shiftOctave(labeledAsc[0], 1, tuning.numStrings),
          `${firstLabel} — Octave Up`,
          fullChordName,
        ),
      );
    }
    if (config.returnStart) {
      steps.push(withMeta(labeledAsc[0], firstLabel, fullChordName));
    }
  } else {
    if (config.octaveUp && labeledAsc[0].maxFret + 12 <= maxFret) {
      steps.push(
        withMeta(
          shiftOctave(labeledAsc[0], 1, tuning.numStrings),
          `${firstLabel} — Octave Up`,
          fullChordName,
        ),
      );
    }
    steps.push(...[...labeledAsc].reverse());
    if (config.returnStart) {
      steps.push({ ...steps[0] });
    }
  }

  return {
    category,
    root: rootName,
    rootPc,
    quality,
    voicingType,
    stringGroupName: groupName,
    stringIndices: groupIndices,
    tuning,
    direction: config.direction,
    steps,
    seed: config.seed,
    chordName: fullChordName,
    voicingLabel: VOICING_DISPLAY[voicingType],
    groupDisplay: actualGroupName.replace(/-/g, '–'),
  };
}

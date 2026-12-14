import {
  CagedPosition,
  ChordQuality,
  FretNoteInfo,
  KeyOption,
  PitchClass,
  ProgressionMode,
  SoloConceptId,
  SoloConceptOption,
  StringSetFilter,
  TabNote,
  TheoryLickCard,
  TimelineChord,
  ToneRole,
} from '../types/music';

export const KEY_OPTIONS: KeyOption[] = [
  { pitchClass: 0, label: 'C', shortName: 'C', preferFlats: false },
  { pitchClass: 1, label: 'C♯ / D♭', shortName: 'D♭', preferFlats: true },
  { pitchClass: 2, label: 'D', shortName: 'D', preferFlats: false },
  { pitchClass: 3, label: 'E♭', shortName: 'E♭', preferFlats: true },
  { pitchClass: 4, label: 'E', shortName: 'E', preferFlats: false },
  { pitchClass: 5, label: 'F', shortName: 'F', preferFlats: true },
  { pitchClass: 6, label: 'F♯ / G♭', shortName: 'F♯', preferFlats: false },
  { pitchClass: 7, label: 'G', shortName: 'G', preferFlats: false },
  { pitchClass: 8, label: 'A♭', shortName: 'A♭', preferFlats: true },
  { pitchClass: 9, label: 'A', shortName: 'A', preferFlats: false },
  { pitchClass: 10, label: 'B♭', shortName: 'B♭', preferFlats: true },
  { pitchClass: 11, label: 'B', shortName: 'B', preferFlats: false },
];

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// Standard guitar tuning MIDI numbers from high e (String 1, index 0) to low E (String 6, index 5)
export const STRING_OPEN_MIDI = [64, 59, 55, 50, 45, 40] as const;
export const STRING_NAMES = ['e', 'B', 'G', 'D', 'A', 'E'] as const;
export const STRING_NUMBERS = [1, 2, 3, 4, 5, 6] as const;

export const SOLO_CONCEPT_OPTIONS: SoloConceptOption[] = [
  // Category A: Triads
  {
    id: 'basic_triads',
    category: 'triads',
    name: 'Basic Chord Triads (Major)',
    shortName: 'Basic Triads',
    subtitle: '[R, M3, P5] across adjacent 3-string sets (1–3, 2–4, 3–5, 4–6)',
  },
  {
    id: 'mixolydian_triad_pairs',
    category: 'triads',
    name: 'Mixolydian Triad Pairs (Major + ♭VII Major)',
    shortName: 'Mixolydian Pairs',
    subtitle: 'Active Major + Whole-Step Below [♭7, 9, 11]',
  },
  {
    id: 'dom9_triad_pairs',
    category: 'triads',
    name: 'Dominant 9th Triad Pairs (Major + v Minor)',
    shortName: 'Dom 9th Pairs',
    subtitle: 'Active Major + Minor on the 5th [5, ♭7, 9]',
  },
  {
    id: 'chromatic_approach_triads',
    category: 'triads',
    name: 'Chromatic Half-Step Approach Triads',
    shortName: 'Chromatic Triads',
    subtitle: 'Half-step below slide-in approach to target triad',
  },
  // Category B: Scales
  {
    id: 'minor_major_pentatonic',
    category: 'scales',
    name: 'Minor + Major Pentatonic Hybrid',
    shortName: 'Pentatonic Hybrid',
    subtitle: 'Major Pent + ♭3 on I7, Key Blues Scale on IV7/V7',
  },
  {
    id: 'chord_mixolydian',
    category: 'scales',
    name: 'Chord-by-Chord Mixolydian Scales',
    shortName: 'Mixolydian Mode',
    subtitle: 'Exact [R, 9, 3, 4, 5, 13, ♭7] for each active chord',
  },
  {
    id: 'dorian_funk_blues',
    category: 'scales',
    name: 'Dorian / Funk-Blues Hybrid',
    shortName: 'Dorian Funk-Blues',
    subtitle: 'Key Dorian [R, 9, ♭3, 4, 5, 13, ♭7] highlighting natural 6th',
  },
  // Category C: Arpeggios
  {
    id: 'dom7_arpeggio',
    category: 'arpeggios',
    name: 'Core Dominant 7th Arpeggios',
    shortName: 'Dom 7 Arpeggio',
    subtitle: '4-note [R, M3, P5, ♭7] guide-tone backbone',
  },
  {
    id: 'rootless_dom9_m7b5',
    category: 'arpeggios',
    name: 'Rootless Dom 9th (m7♭5 Substitution)',
    shortName: 'm7♭5 Rootless 9',
    subtitle: 'Half-diminished built on the 3rd [3, 5, ♭7, 9]',
  },
  {
    id: 'dim7_turnaround',
    category: 'arpeggios',
    name: 'Diminished 7th Turnaround Arpeggios',
    shortName: 'Dim 7 Turnaround',
    subtitle: 'Symmetrical [3, 5, ♭7, ♭9] for Bar 4 & 12 turnarounds',
  },
  // Category D: Jazz & Altered Tension
  {
    id: 'bebop_dominant',
    category: 'altered',
    name: 'Dominant Bebop Scale (Passing Maj 7)',
    shortName: 'Bebop Dominant',
    subtitle: 'Mixolydian + chromatic Maj 7 [R, 9, 3, 11, 5, 13, ♭7, 7]',
  },
  {
    id: 'lydian_dominant',
    category: 'altered',
    name: 'Lydian Dominant (♯11 Fusion)',
    shortName: 'Lydian Dom ♯11',
    subtitle: 'Modern jazz-blues [R, 9, 3, ♯11, 5, 13, ♭7] for IV7 & 7 chords',
  },
  {
    id: 'altered_dominant',
    category: 'altered',
    name: 'Altered Dominant (7alt / Super Locrian)',
    shortName: 'Altered 7alt',
    subtitle: 'Outside tension [R, ♭9, ♯9, 3, ♯11, ♭13, ♭7] for V7 turnarounds',
  },
  // Category E: Guide Tones & Double-Stops
  {
    id: 'guide_tones_3_b7',
    category: 'intervals',
    name: 'Guide-Tone Shells & 6ths (3 ↔ ♭7 + 13)',
    shortName: 'Guide Tones & 6ths',
    subtitle: 'Isolates [R, 3, ♭7, 13] for horn-like double-stop phrasing',
  },
];

export function mod12(n: number): PitchClass {
  return (((n % 12) + 12) % 12) as PitchClass;
}

export function shouldUseFlats(keyRoot: PitchClass): boolean {
  const found = KEY_OPTIONS.find((k) => k.pitchClass === keyRoot);
  return found ? found.preferFlats : false;
}

export function getNoteName(pitch: PitchClass, preferFlats: boolean): string {
  return preferFlats ? FLAT_NAMES[pitch] : SHARP_NAMES[pitch];
}

export function formatChordSymbol(
  root: PitchClass,
  quality: ChordQuality,
  preferFlats = shouldUseFlats(root)
): string {
  const rootName = getNoteName(root, preferFlats);
  switch (quality) {
    case '7':
      return `${rootName}7`;
    case 'maj':
      return `${rootName}`;
    case 'm':
      return `${rootName}m`;
    case 'm7':
      return `${rootName}m7`;
    case 'm7b5':
      return `${rootName}m7♭5`;
    case 'dim7':
      return `${rootName}°7`;
  }
}

export function buildProgression(keyRoot: PitchClass, mode: ProgressionMode): TimelineChord[] {
  const I = keyRoot;
  const ii = mod12(keyRoot + 2);
  const IV = mod12(keyRoot + 5);
  const V = mod12(keyRoot + 7);
  const vi = mod12(keyRoot + 9);

  if (mode === 'quick-change') {
    const pattern: Array<{ roman: string; root: PitchClass; quality: ChordQuality; isTurnaround?: boolean }> = [
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'IV7', root: IV, quality: '7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'I7', root: I, quality: '7', isTurnaround: true },
      { roman: 'IV7', root: IV, quality: '7' },
      { roman: 'IV7', root: IV, quality: '7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'V7', root: V, quality: '7' },
      { roman: 'IV7', root: IV, quality: '7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'V7', root: V, quality: '7', isTurnaround: true },
    ];
    return pattern.map((c, idx) => ({ id: `bar-${idx + 1}`, barNumber: idx + 1, ...c }));
  }

  if (mode === 'jazz-blues') {
    const pattern: Array<{ roman: string; root: PitchClass; quality: ChordQuality; isTurnaround?: boolean }> = [
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'IV7', root: IV, quality: '7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'I7', root: I, quality: '7', isTurnaround: true },
      { roman: 'IV7', root: IV, quality: '7' },
      { roman: '#IV°7', root: mod12(IV + 1), quality: 'dim7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'VI7', root: vi, quality: '7' },
      { roman: 'iim7', root: ii, quality: 'm7' },
      { roman: 'V7', root: V, quality: '7' },
      { roman: 'I7', root: I, quality: '7' },
      { roman: 'V7', root: V, quality: '7', isTurnaround: true },
    ];
    return pattern.map((c, idx) => ({ id: `bar-${idx + 1}`, barNumber: idx + 1, ...c }));
  }

  // Standard 12-Bar Blues (default)
  const pattern: Array<{ roman: string; root: PitchClass; quality: ChordQuality; isTurnaround?: boolean }> = [
    { roman: 'I7', root: I, quality: '7' },
    { roman: 'I7', root: I, quality: '7' },
    { roman: 'I7', root: I, quality: '7' },
    { roman: 'I7', root: I, quality: '7', isTurnaround: true },
    { roman: 'IV7', root: IV, quality: '7' },
    { roman: 'IV7', root: IV, quality: '7' },
    { roman: 'I7', root: I, quality: '7' },
    { roman: 'I7', root: I, quality: '7' },
    { roman: 'V7', root: V, quality: '7' },
    { roman: 'IV7', root: IV, quality: '7' },
    { roman: 'I7', root: I, quality: '7' },
    { roman: 'V7', root: V, quality: '7', isTurnaround: true },
  ];
  return pattern.map((c, idx) => ({ id: `bar-${idx + 1}`, barNumber: idx + 1, ...c }));
}

const DEGREE_NAMES = ['R', '♭9', '9', '♭3', '3', '11', '♭5', '5', '♯5', '13', '♭7', '7'];

export function getDegreeLabel(pitch: PitchClass, root: PitchClass): string {
  const interval = mod12(pitch - root);
  return DEGREE_NAMES[interval];
}

export function computeSoloFretboardMap(
  keyRoot: PitchClass,
  activeChord: TimelineChord,
  conceptId: SoloConceptId
): Map<PitchClass, FretNoteInfo> {
  const preferFlats = shouldUseFlats(keyRoot);
  const R = activeChord.root;
  const K = keyRoot;
  const isMinorChord = activeChord.quality === 'm' || activeChord.quality === 'm7' || activeChord.quality === 'm7b5';
  const isDimChord = activeChord.quality === 'dim7';
  const map = new Map<PitchClass, FretNoteInfo>();

  const addTone = (
    offsetFromRef: number,
    refRoot: PitchClass,
    role: ToneRole,
    degreeOverride?: string,
    groupLabel?: string,
    overwrite = false,
    triadGroup?: 'primary' | 'secondary' | 'shared',
    isSecondaryRoot = false
  ) => {
    const pitch = mod12(refRoot + offsetFromRef);
    if (map.has(pitch) && !overwrite) return;
    map.set(pitch, {
      pitchClass: pitch,
      noteName: getNoteName(pitch, preferFlats),
      degreeLabel: degreeOverride ?? getDegreeLabel(pitch, R),
      role,
      groupLabel,
      triadGroup,
      isSecondaryRoot,
    });
  };

  switch (conceptId) {
    case 'basic_triads': {
      addTone(0, R, 'root', 'R', 'Active Triad', false, 'primary');
      if (isMinorChord || isDimChord) {
        addTone(3, R, 'core', '♭3', 'Active Triad', false, 'primary');
        addTone(
          isDimChord || activeChord.quality === 'm7b5' ? 6 : 7,
          R,
          'core',
          isDimChord || activeChord.quality === 'm7b5' ? '♭5' : '5',
          'Active Triad',
          false,
          'primary'
        );
      } else {
        addTone(4, R, 'core', '3', 'Active Triad', false, 'primary');
        addTone(7, R, 'core', '5', 'Active Triad', false, 'primary');
      }
      break;
    }

    case 'mixolydian_triad_pairs': {
      // Triad 1: Active Major Triad [R, M3, P5] -> Circles (Crimson + Amber)
      addTone(0, R, 'root', 'R', 'Triad 1', false, 'primary');
      addTone(4, R, 'core', '3', 'Triad 1', false, 'primary');
      addTone(7, R, 'core', '5', 'Triad 1', false, 'primary');

      // Triad 2: Whole-step below Major Triad [b7, 9, 11] -> Rounded Squares (Teal)
      const wholeStepBelow = mod12(R - 2);
      addTone(0, wholeStepBelow, 'extension', '♭7', 'Triad 2', false, 'secondary', true);
      addTone(4, wholeStepBelow, 'extension', '9', 'Triad 2', false, 'secondary');
      addTone(7, wholeStepBelow, 'extension', '11', 'Triad 2', false, 'secondary');
      break;
    }

    case 'dom9_triad_pairs': {
      // Triad 1: Active Major Triad [R, M3, P5] + Triad 2: Minor Triad on the 5th [5, b7, 9]
      addTone(0, R, 'root', 'R', 'Triad 1', false, 'primary');
      addTone(4, R, 'core', '3', 'Triad 1', false, 'primary');
      // 5th is shared bridge tone between Triad 1 and Triad 2
      addTone(7, R, 'core', '5', 'Shared Bridge', false, 'shared', true);

      const fifth = mod12(R + 7);
      addTone(3, fifth, 'extension', '♭7', 'Triad 2', false, 'secondary');
      addTone(7, fifth, 'extension', '9', 'Triad 2', false, 'secondary');
      break;
    }

    case 'chromatic_approach_triads': {
      // Triad 1: Target Major Triad [R, M3, P5] -> Circles
      // Triad 2: Chromatic Major Triad one half-step below [7/b9, b3, b5] -> Violet Rounded Squares
      const halfBelow = mod12(R - 1);
      addTone(0, R, 'root', 'R', 'Target Triad', false, 'primary');
      addTone(4, R, 'core', '3', 'Target Triad', false, 'primary');
      addTone(7, R, 'core', '5', 'Target Triad', false, 'primary');

      addTone(0, halfBelow, 'chromatic', '7/♭9', 'Approach Triad', false, 'secondary', true);
      addTone(4, halfBelow, 'chromatic', '♭3', 'Approach Triad', false, 'secondary');
      addTone(7, halfBelow, 'chromatic', '♭5', 'Approach Triad', false, 'secondary');
      break;
    }

    case 'minor_major_pentatonic': {
      const isTonicI = R === K;
      if (isTonicI && !isMinorChord) {
        // Major Pentatonic [R, 9, M3, P5, 13] + b3 blue note
        addTone(0, R, 'root', 'R', 'Major Pent');
        addTone(2, R, 'extension', '9', 'Major Pent');
        addTone(3, R, 'chromatic', '♭3', 'Blue Note');
        addTone(4, R, 'core', '3', 'Major Pent');
        addTone(7, R, 'core', '5', 'Major Pent');
        addTone(9, R, 'extension', '13', 'Major Pent');
      } else {
        // Key Minor Pentatonic + Blues Scale [K, b3, 4, b5, 5, b7]
        addTone(0, R, 'root', 'R', 'Chord Root');
        addTone(0, K, K === R ? 'root' : 'core', getDegreeLabel(K, R), 'Key Blues');
        addTone(3, K, 'chromatic', getDegreeLabel(mod12(K + 3), R), 'Blue Note');
        addTone(5, K, 'extension', getDegreeLabel(mod12(K + 5), R), 'Key Blues');
        addTone(6, K, 'chromatic', getDegreeLabel(mod12(K + 6), R), 'Blue Note');
        addTone(7, K, 'core', getDegreeLabel(mod12(K + 7), R), 'Key Blues');
        addTone(10, K, 'core', getDegreeLabel(mod12(K + 10), R), 'Key Blues');
      }
      break;
    }

    case 'chord_mixolydian': {
      // Exact Mixolydian [R, 9, M3, 4, P5, 13, b7] or Minor/Dorian if minor chord
      addTone(0, R, 'root', 'R', 'Mixolydian');
      addTone(2, R, 'extension', '9', 'Mixolydian');
      if (isMinorChord) {
        addTone(3, R, 'core', '♭3', 'Dorian');
      } else {
        addTone(4, R, 'core', '3', 'Mixolydian');
      }
      addTone(5, R, 'extension', '11', 'Mixolydian');
      addTone(7, R, 'core', '5', 'Mixolydian');
      addTone(9, R, 'extension', '13', 'Mixolydian');
      addTone(10, R, 'core', '♭7', 'Mixolydian');
      break;
    }

    case 'dorian_funk_blues': {
      // Key Dorian [K, 9, b3, 4, 5, 13, b7] across I7 & IV7, highlighting natural 6th (M3 of IV7)
      addTone(0, R, 'root', 'R', 'Chord Root');
      addTone(0, K, K === R ? 'root' : 'core', getDegreeLabel(K, R), 'Dorian');
      addTone(2, K, 'extension', getDegreeLabel(mod12(K + 2), R), 'Dorian');
      addTone(3, K, 'chromatic', getDegreeLabel(mod12(K + 3), R), 'Dorian ♭3');
      addTone(5, K, 'extension', getDegreeLabel(mod12(K + 5), R), 'Dorian');
      addTone(7, K, 'core', getDegreeLabel(mod12(K + 7), R), 'Dorian');
      addTone(9, K, 'extension', getDegreeLabel(mod12(K + 9), R), 'Dorian 13');
      addTone(10, K, 'core', getDegreeLabel(mod12(K + 10), R), 'Dorian ♭7');
      break;
    }

    case 'dom7_arpeggio': {
      addTone(0, R, 'root', 'R', 'Dom 7');
      if (isMinorChord || isDimChord) {
        addTone(3, R, 'core', '♭3', 'Arpeggio');
      } else {
        addTone(4, R, 'core', '3', 'Dom 7');
      }
      addTone(activeChord.quality === 'm7b5' || isDimChord ? 6 : 7, R, 'core', activeChord.quality === 'm7b5' || isDimChord ? '♭5' : '5', 'Arpeggio');
      addTone(isDimChord ? 9 : activeChord.quality === 'maj' ? 11 : 10, R, 'core', isDimChord ? '♭♭7' : activeChord.quality === 'maj' ? '7' : '♭7', 'Arpeggio');
      break;
    }

    case 'rootless_dom9_m7b5': {
      // m7b5 built on the 3rd: [M3, P5, b7, 9]
      addTone(4, R, 'core', '3', 'm7♭5 Sub');
      addTone(7, R, 'core', '5', 'm7♭5 Sub');
      addTone(10, R, 'core', '♭7', 'm7♭5 Sub');
      addTone(2, R, 'extension', '9', 'm7♭5 Sub');
      break;
    }

    case 'dim7_turnaround': {
      // Symmetrical Dim7 built on M3 (R+4): [M3, P5, b7, b9]
      const dimRoot = mod12(R + 4);
      addTone(0, dimRoot, 'core', '3', 'Dim7');
      addTone(3, dimRoot, 'core', '5', 'Dim7');
      addTone(6, dimRoot, 'core', '♭7', 'Dim7');
      addTone(9, dimRoot, 'chromatic', '♭9', 'Dim7 Tension');
      break;
    }

    case 'bebop_dominant': {
      // Mixolydian + chromatic passing major 7th
      addTone(0, R, 'root', 'R', 'Bebop');
      addTone(2, R, 'extension', '9', 'Bebop');
      addTone(4, R, 'core', '3', 'Bebop');
      addTone(5, R, 'extension', '11', 'Bebop');
      addTone(7, R, 'core', '5', 'Bebop');
      addTone(9, R, 'extension', '13', 'Bebop');
      addTone(10, R, 'core', '♭7', 'Bebop');
      addTone(11, R, 'chromatic', '7', 'Passing 7');
      break;
    }

    case 'lydian_dominant': {
      // 4th mode of Melodic Minor: [R, 9, 3, #11, 5, 13, b7]
      addTone(0, R, 'root', 'R', 'Lydian Dom');
      addTone(2, R, 'extension', '9', 'Lydian Dom');
      addTone(4, R, 'core', '3', 'Lydian Dom');
      addTone(6, R, 'chromatic', '♯11', 'Lydian ♯11');
      addTone(7, R, 'core', '5', 'Lydian Dom');
      addTone(9, R, 'extension', '13', 'Lydian Dom');
      addTone(10, R, 'core', '♭7', 'Lydian Dom');
      break;
    }

    case 'altered_dominant': {
      // 7th mode of Melodic Minor: [R, b9, #9, 3, b5/#11, b13, b7]
      addTone(0, R, 'root', 'R', 'Altered');
      addTone(1, R, 'chromatic', '♭9', 'Altered');
      addTone(3, R, 'chromatic', '♯9', 'Altered');
      addTone(4, R, 'core', '3', 'Guide Tone');
      addTone(6, R, 'chromatic', '♯11', 'Altered');
      addTone(8, R, 'chromatic', '♭13', 'Altered');
      addTone(10, R, 'core', '♭7', 'Guide Tone');
      break;
    }

    case 'guide_tones_3_b7': {
      // Focused voice-leading target tones [R, 3, b7, 13]
      addTone(0, R, 'root', 'R', 'Shell');
      addTone(isMinorChord ? 3 : 4, R, 'core', isMinorChord ? '♭3' : '3', 'Guide Tone');
      addTone(10, R, 'core', '♭7', 'Guide Tone');
      addTone(9, R, 'extension', '13', '6th Color');
      break;
    }
  }

  return map;
}

// Compute fret window [minFret, maxFret] for CAGED Position Box 1..5 relative to active chord root
export function getCagedFretWindow(root: PitchClass, box: CagedPosition): [number, number] {
  // Low E string root fret for PitchClass (E = 4)
  const eRootFret = ((root - 4 + 12) % 12) || 12; // 1..12
  // Standard CAGED order anchored around E-shape (Box 1):
  // Box 1 (E-shape): [eRoot - 1, eRoot + 3]
  // Box 2 (D-shape): [eRoot + 2, eRoot + 6]
  // Box 3 (C-shape): [eRoot + 4, eRoot + 8]
  // Box 4 (A-shape): [eRoot + 7, eRoot + 11]
  // Box 5 (G-shape): [eRoot + 9, eRoot + 13]
  const offsets: Record<CagedPosition, [number, number]> = {
    1: [-1, 3],
    2: [2, 6],
    3: [4, 8],
    4: [7, 11],
    5: [9, 13],
  };
  let [start, end] = offsets[box];
  let minF = eRootFret + start;
  let maxF = eRootFret + end;
  // Keep within fretboard comfortably
  while (minF < 0) {
    minF += 12;
    maxF += 12;
  }
  while (minF > 12) {
    minF -= 12;
    maxF -= 12;
  }
  return [Math.max(0, minF), maxF];
}

export function getCagedBoxName(box: CagedPosition): string {
  const shapes: Record<CagedPosition, string> = {
    1: 'Box 1 (E-Shape)',
    2: 'Box 2 (D-Shape)',
    3: 'Box 3 (C-Shape)',
    4: 'Box 4 (A-Shape)',
    5: 'Box 5 (G-Shape)',
  };
  return shapes[box];
}

// Find optimal fret on a given string (0=e .. 5=E) near targetAnchorFret within visible 0..15 neck
function findNearestFret(stringIdx: number, targetPitch: PitchClass, anchorFret: number): number {
  const openPitch = mod12(STRING_OPEN_MIDI[stringIdx]);
  const baseFret = mod12(targetPitch - openPitch);
  const candidates = [baseFret, baseFret + 12].filter((f) => f <= 15);
  let best = candidates[0] ?? baseFret;
  let bestDist = Math.abs(best - anchorFret);
  for (const c of candidates) {
    const d = Math.abs(c - anchorFret);
    if (d < bestDist) {
      best = c;
      bestDist = d;
    }
  }
  return best;
}

// Keep every pattern's notes in a single cohesive guitar hand position (eliminates 10-fret octave jumps)
function optimizePatternFrets(notes: TabNote[], targetAnchor: number): TabNote[] {
  if (notes.length <= 1) return notes;
  const candidateSets = notes.map((n) => {
    const pitch = mod12(n.midi);
    const openPitch = mod12(STRING_OPEN_MIDI[n.stringIndex]);
    const baseFret = mod12(pitch - openPitch);
    const opts = [baseFret, baseFret + 12].filter((f) => f >= 0 && f <= 15);
    return opts.length > 0 ? opts : [Math.min(15, baseFret)];
  });

  let bestCombo: number[] = notes.map((n) => n.fret);
  let bestScore = Number.POSITIVE_INFINITY;

  const current: number[] = new Array(notes.length);
  const search = (idx: number) => {
    if (idx === notes.length) {
      let minF = 99;
      let maxF = -1;
      let sumF = 0;
      let jumpPenalty = 0;
      for (let i = 0; i < current.length; i++) {
        const f = current[i];
        if (f < minF) minF = f;
        if (f > maxF) maxF = f;
        sumF += f;
        if (i > 0) {
          const jump = Math.abs(f - current[i - 1]);
          jumpPenalty += jump > 4 ? jump * 4 : jump * 0.4;
        }
      }
      const span = maxF - minF;
      const spanPenalty = span > 5 ? span * 6 : span * 1.1;
      const avgF = sumF / current.length;
      const anchorPenalty = Math.abs(avgF - targetAnchor) * 0.65;
      const score = spanPenalty + jumpPenalty + anchorPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestCombo = [...current];
      }
      return;
    }

    for (const fret of candidateSets[idx]) {
      current[idx] = fret;
      search(idx + 1);
    }
  };

  search(0);

  return notes.map((n, idx) => ({
    ...n,
    fret: bestCombo[idx],
    midi: STRING_OPEN_MIDI[n.stringIndex] + bestCombo[idx],
  }));
}

interface ClosedTriadGrip {
  strings: [number, number, number]; // [s0 (high), s1 (mid), s2 (low)]
  frets: [number, number, number];
  pitches: [PitchClass, PitchClass, PitchClass];
  center: number;
}

// Find all true closed-position 3-string triad grips (span <= 3 frets) on a 3-string set within frets 0..15
function findClosedTriadGrips(
  s0: number,
  s1: number,
  s2: number,
  triadPitches: [PitchClass, PitchClass, PitchClass]
): ClosedTriadGrip[] {
  const pitchSet = new Set(triadPitches);
  const onString = (sIdx: number) => {
    const out: Array<{ fret: number; pc: PitchClass }> = [];
    for (let f = 0; f <= 15; f++) {
      const pc = mod12(STRING_OPEN_MIDI[sIdx] + f);
      if (pitchSet.has(pc)) out.push({ fret: f, pc });
    }
    return out;
  };

  const m0 = onString(s0);
  const m1 = onString(s1);
  const m2 = onString(s2);
  const grips: ClosedTriadGrip[] = [];

  for (const n0 of m0) {
    for (const n1 of m1) {
      if (n1.pc === n0.pc) continue;
      for (const n2 of m2) {
        if (n2.pc === n0.pc || n2.pc === n1.pc) continue;
        const minF = Math.min(n0.fret, n1.fret, n2.fret);
        const maxF = Math.max(n0.fret, n1.fret, n2.fret);
        if (maxF - minF <= 3) {
          grips.push({
            strings: [s0, s1, s2],
            frets: [n0.fret, n1.fret, n2.fret],
            pitches: [n0.pc, n1.pc, n2.pc],
            center: (n0.fret + n1.fret + n2.fret) / 3,
          });
        }
      }
    }
  }

  return grips.sort((a, b) => a.center - b.center);
}

function toGripTabNote(
  grip: ClosedTriadGrip,
  posIdx: 0 | 1 | 2,
  step: number,
  role: ToneRole,
  technique?: 's' | 'h' | 'b'
): TabNote {
  const sIdx = grip.strings[posIdx];
  const fret = grip.frets[posIdx];
  return {
    stringIndex: sIdx,
    fret,
    step,
    midi: STRING_OPEN_MIDI[sIdx] + fret,
    role,
    technique,
  };
}

export function generateTheoryAndTabLick(
  keyRoot: PitchClass,
  activeChord: TimelineChord,
  conceptId: SoloConceptId,
  variation = 0,
  stringSet: StringSetFilter = 'all'
): TheoryLickCard {
  const preferFlats = shouldUseFlats(keyRoot);
  const chordSymbol = formatChordSymbol(activeChord.root, activeChord.quality, preferFlats);
  const R = activeChord.root;
  const K = keyRoot;
  const rName = getNoteName(R, preferFlats);
  const kName = getNoteName(K, preferFlats);
  const b7TriadName = getNoteName(mod12(R - 2), preferFlats);
  const vMinorName = `${getNoteName(mod12(R + 7), preferFlats)}m`;
  const halfStepBelowName = getNoteName(mod12(R - 1), preferFlats);
  const m7b5Name = `${getNoteName(mod12(R + 4), preferFlats)}m7♭5`;
  const dimName = `${getNoteName(mod12(R + 4), preferFlats)}°7`;

  const v = ((variation % 4) + 4) % 4;
  const variationNum = variation + 1;

  // Determine string shift based on active numbered stringSet (keeps licks inside selected strings when filtered)
  const stringShift =
    stringSet === '2-4' ? 1 : stringSet === '3-5' ? 2 : stringSet === '4-6' ? 2 : 0;

  const activeTriplet: [number, number, number] =
    stringSet === '2-4'
      ? [1, 2, 3]
      : stringSet === '3-5'
        ? [2, 3, 4]
        : stringSet === '4-6'
          ? [3, 4, 5]
          : [0, 1, 2];

  // Alternate anchor fret windows across variations for fresh neck positions
  const eRootFret = (R - 4 + 12) % 12;
  const baseAnchor = Math.min(11, Math.max(3, eRootFret < 3 ? eRootFret + 7 : eRootFret + 2));
  const anchorOptions = [
    baseAnchor,
    Math.min(12, baseAnchor + 3),
    Math.max(3, baseAnchor - 3),
    Math.min(13, baseAnchor + 5),
  ];
  const anchor = anchorOptions[v];

  const clampStr = (s: number) => Math.max(0, Math.min(5, s + stringShift));

  const makeNote = (
    stringIndex: number,
    pitch: PitchClass,
    step: number,
    role: ToneRole,
    technique?: 's' | 'h' | 'b',
    preferWindow = anchor
  ): TabNote => {
    const sIdx = clampStr(stringIndex);
    const fret = findNearestFret(sIdx, pitch, preferWindow);
    return {
      stringIndex: sIdx,
      fret,
      step,
      midi: STRING_OPEN_MIDI[sIdx] + fret,
      role,
      technique,
    };
  };

  // Helper to select cohesive hand-position frets for every variation
  const buildCard = (
    headline: string,
    calloutBadge: string,
    phrasingTip: string,
    patterns: TabNote[][],
    skipOptimizer = false
  ): TheoryLickCard => {
    const chosen = patterns[v % patterns.length];
    return {
      chordSymbol,
      headline,
      calloutBadge,
      phrasingTip,
      tabNotes: skipOptimizer ? chosen : optimizePatternFrets(chosen, anchor),
      variationNumber: variationNum,
    };
  };

  // Helper for Triad & Triad Pair concepts: always pairs closed-position grips 0-2 frets apart
  const buildAdjacentTriadPairs = (
    t1Pitches: [PitchClass, PitchClass, PitchClass],
    t2Pitches: [PitchClass, PitchClass, PitchClass] | null,
    roleForT1: (pc: PitchClass) => ToneRole,
    roleForT2: (pc: PitchClass) => ToneRole,
    chromaticSlide = false
  ): TabNote[][] => {
    const [s0, s1, s2] = activeTriplet;
    const g1List = findClosedTriadGrips(s0, s1, s2, t1Pitches);
    if (g1List.length === 0) return [[]];

    // Spread the 4 variations evenly across distinct fretboard inversions (low, mid-low, mid-high, high)
    const pickGrip1 = (varIdx: number) => {
      if (g1List.length <= 1) return g1List[0];
      const mappedIdx = Math.min(
        g1List.length - 1,
        Math.round((varIdx * (g1List.length - 1)) / 3)
      );
      return g1List[mappedIdx];
    };

    const g2List = t2Pitches ? findClosedTriadGrips(s0, s1, s2, t2Pitches) : [];

    const findClosestGrip2 = (g1: ClosedTriadGrip) => {
      if (g2List.length === 0) return g1;
      let best = g2List[0];
      let bestDist = Number.POSITIVE_INFINITY;
      for (const candidate of g2List) {
        // Measure average string-by-string fret distance so shapes sit directly adjacent
        const stringDist =
          Math.abs(candidate.frets[0] - g1.frets[0]) +
          Math.abs(candidate.frets[1] - g1.frets[1]) +
          Math.abs(candidate.frets[2] - g1.frets[2]);
        if (stringDist < bestDist) {
          bestDist = stringDist;
          best = candidate;
        }
      }
      return best;
    };

    return [0, 1, 2, 3].map((varIdx) => {
      const g1 = pickGrip1(varIdx);
      const g2 = findClosestGrip2(g1);

      if (!t2Pitches) {
        // Basic Triads: tight closed-position voice-leading contours
        if (varIdx === 0) {
          return [
            toGripTabNote(g1, 2, 0, roleForT1(g1.pitches[2])),
            toGripTabNote(g1, 1, 1, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 0, 2, roleForT1(g1.pitches[0])),
            toGripTabNote(g1, 1, 4, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 2, 5, roleForT1(g1.pitches[2])),
            toGripTabNote(g1, 1, 6, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 0, 7, roleForT1(g1.pitches[0])),
          ];
        }
        if (varIdx === 1) {
          return [
            toGripTabNote(g1, 0, 0, roleForT1(g1.pitches[0])),
            toGripTabNote(g1, 1, 1, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 2, 2, roleForT1(g1.pitches[2])),
            toGripTabNote(g1, 1, 4, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 0, 5, roleForT1(g1.pitches[0])),
            toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
          ];
        }
        if (varIdx === 2) {
          return [
            toGripTabNote(g1, 1, 0, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 0, 1, roleForT1(g1.pitches[0])),
            toGripTabNote(g1, 2, 2, roleForT1(g1.pitches[2])),
            toGripTabNote(g1, 1, 4, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 0, 5, roleForT1(g1.pitches[0])),
            toGripTabNote(g1, 1, 6, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
          ];
        }
        return [
          toGripTabNote(g1, 2, 0, roleForT1(g1.pitches[2])),
          toGripTabNote(g1, 0, 1, roleForT1(g1.pitches[0])),
          toGripTabNote(g1, 1, 2, roleForT1(g1.pitches[1])),
          toGripTabNote(g1, 0, 4, roleForT1(g1.pitches[0])),
          toGripTabNote(g1, 1, 5, roleForT1(g1.pitches[1])),
          toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
        ];
      }

      if (chromaticSlide) {
        // Chromatic half-step approach: slide each string pair 1 fret into target triad
        if (varIdx === 0) {
          return [
            toGripTabNote(g2, 2, 0, roleForT2(g2.pitches[2]), 's'),
            toGripTabNote(g1, 2, 1, roleForT1(g1.pitches[2])),
            toGripTabNote(g2, 1, 2, roleForT2(g2.pitches[1]), 's'),
            toGripTabNote(g1, 1, 3, roleForT1(g1.pitches[1])),
            toGripTabNote(g2, 0, 4, roleForT2(g2.pitches[0]), 's'),
            toGripTabNote(g1, 0, 5, roleForT1(g1.pitches[0])),
            toGripTabNote(g1, 1, 6, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
          ];
        }
        if (varIdx === 1) {
          return [
            toGripTabNote(g2, 0, 0, roleForT2(g2.pitches[0]), 's'),
            toGripTabNote(g1, 0, 1, roleForT1(g1.pitches[0])),
            toGripTabNote(g2, 1, 2, roleForT2(g2.pitches[1]), 's'),
            toGripTabNote(g1, 1, 3, roleForT1(g1.pitches[1])),
            toGripTabNote(g2, 2, 4, roleForT2(g2.pitches[2]), 's'),
            toGripTabNote(g1, 2, 5, roleForT1(g1.pitches[2])),
            toGripTabNote(g1, 1, 7, roleForT1(g1.pitches[1])),
          ];
        }
        if (varIdx === 2) {
          return [
            toGripTabNote(g2, 2, 0, roleForT2(g2.pitches[2]), 's'),
            toGripTabNote(g2, 1, 1, roleForT2(g2.pitches[1])),
            toGripTabNote(g2, 0, 2, roleForT2(g2.pitches[0])),
            toGripTabNote(g1, 0, 3, roleForT1(g1.pitches[0]), 's'),
            toGripTabNote(g1, 1, 5, roleForT1(g1.pitches[1])),
            toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
          ];
        }
        return [
          toGripTabNote(g1, 0, 0, roleForT1(g1.pitches[0])),
          toGripTabNote(g2, 0, 1, roleForT2(g2.pitches[0])),
          toGripTabNote(g1, 0, 2, roleForT1(g1.pitches[0]), 's'),
          toGripTabNote(g2, 1, 4, roleForT2(g2.pitches[1]), 's'),
          toGripTabNote(g1, 1, 5, roleForT1(g1.pitches[1])),
          toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
        ];
      }

      // Triad Pairs (Mixolydian & Dom 9th): alternate cleanly between adjacent grips g1 and g2
      if (varIdx === 0) {
        return [
          toGripTabNote(g1, 2, 0, roleForT1(g1.pitches[2])),
          toGripTabNote(g1, 1, 1, roleForT1(g1.pitches[1])),
          toGripTabNote(g1, 0, 2, roleForT1(g1.pitches[0])),
          toGripTabNote(g2, 0, 3, roleForT2(g2.pitches[0])),
          toGripTabNote(g2, 1, 4, roleForT2(g2.pitches[1])),
          toGripTabNote(g2, 2, 5, roleForT2(g2.pitches[2])),
          toGripTabNote(g1, 1, 6, roleForT1(g1.pitches[1]), 'h'),
          toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
        ];
      }
      if (varIdx === 1) {
        return [
          toGripTabNote(g2, 2, 0, roleForT2(g2.pitches[2])),
          toGripTabNote(g2, 1, 1, roleForT2(g2.pitches[1])),
          toGripTabNote(g2, 0, 2, roleForT2(g2.pitches[0])),
          toGripTabNote(g1, 0, 3, roleForT1(g1.pitches[0])),
          toGripTabNote(g1, 1, 4, roleForT1(g1.pitches[1])),
          toGripTabNote(g1, 2, 5, roleForT1(g1.pitches[2])),
          toGripTabNote(g2, 1, 6, roleForT2(g2.pitches[1])),
          toGripTabNote(g1, 1, 7, roleForT1(g1.pitches[1]), 'h'),
        ];
      }
      if (varIdx === 2) {
        // String-by-string horizontal voice-leading across the pair
        return [
          toGripTabNote(g1, 0, 0, roleForT1(g1.pitches[0])),
          toGripTabNote(g2, 0, 1, roleForT2(g2.pitches[0])),
          toGripTabNote(g2, 1, 2, roleForT2(g2.pitches[1])),
          toGripTabNote(g1, 1, 3, roleForT1(g1.pitches[1])),
          toGripTabNote(g2, 2, 4, roleForT2(g2.pitches[2])),
          toGripTabNote(g1, 2, 5, roleForT1(g1.pitches[2])),
          toGripTabNote(g1, 1, 7, roleForT1(g1.pitches[1])),
        ];
      }
      return [
        toGripTabNote(g2, 2, 0, roleForT2(g2.pitches[2])),
        toGripTabNote(g1, 2, 1, roleForT1(g1.pitches[2]), 'h'),
        toGripTabNote(g2, 1, 2, roleForT2(g2.pitches[1])),
        toGripTabNote(g1, 1, 4, roleForT1(g1.pitches[1])),
        toGripTabNote(g2, 0, 5, roleForT2(g2.pitches[0])),
        toGripTabNote(g1, 0, 6, roleForT1(g1.pitches[0])),
        toGripTabNote(g1, 2, 7, roleForT1(g1.pitches[2])),
      ];
    });
  };

  switch (conceptId) {
    case 'basic_triads': {
      const isMinorOrDim =
        activeChord.quality === 'm' ||
        activeChord.quality === 'm7' ||
        activeChord.quality === 'm7b5' ||
        activeChord.quality === 'dim7';
      const thirdOffset = isMinorOrDim ? 3 : 4;
      const fifthOffset =
        activeChord.quality === 'dim7' || activeChord.quality === 'm7b5' ? 6 : 7;
      const patterns = buildAdjacentTriadPairs(
        [R, mod12(R + thirdOffset), mod12(R + fifthOffset)],
        null,
        (pc) => (pc === R ? 'root' : 'core'),
        () => 'core'
      );
      return buildCard(
        `${rName} ${isMinorOrDim ? 'Minor/Dim' : 'Major'} Triad Voice-Leading`,
        `Closed Position · Strings ${activeTriplet[0] + 1}–${activeTriplet[2] + 1}`,
        `Anchor inside a single 3-fret closed grip. Target the ${isMinorOrDim ? '♭3rd' : '3rd'} (${getNoteName(mod12(R + thirdOffset), preferFlats)}) on strong beats, then resolve cleanly back to ${rName} so your lines outline the harmony without needing a backing chord.`,
        patterns,
        true
      );
    }

    case 'mixolydian_triad_pairs': {
      const bVII = mod12(R - 2);
      const patterns = buildAdjacentTriadPairs(
        [R, mod12(R + 4), mod12(R + 7)],
        [bVII, mod12(bVII + 4), mod12(bVII + 7)],
        (pc) => (pc === R ? 'root' : 'core'),
        () => 'extension'
      );
      return buildCard(
        `${rName} + ${b7TriadName} Mixolydian Pair`,
        `${rName} Maj ↔ ${b7TriadName} Maj (2 Frets Apart)`,
        `Alternate between ${rName} Major [R, 3, 5] and ${b7TriadName} Major [♭7, 9, 11] right next door—just 2 frets lower in the exact same inversion. Stepping into ${b7TriadName} injects crisp 9th and 11th color before snapping back to ${rName}.`,
        patterns,
        true
      );
    }

    case 'dom9_triad_pairs': {
      const fifth = mod12(R + 7);
      const patterns = buildAdjacentTriadPairs(
        [R, mod12(R + 4), mod12(R + 7)],
        [fifth, mod12(fifth + 3), mod12(fifth + 7)],
        (pc) => (pc === R ? 'root' : 'core'),
        (pc) => (pc === mod12(fifth + 7) ? 'extension' : 'core')
      );
      return buildCard(
        `${rName} Major + ${vMinorName} Dominant 9th`,
        `${rName} Maj ↔ ${vMinorName} (Shared 5th Pivot)`,
        `Superimpose ${vMinorName} right on top of ${rName} Major—both shapes share the 5th (${getNoteName(fifth, preferFlats)}) inside the same 3-fret box! Using ${vMinorName} brings out the lush ♭7 and 9 extensions of ${chordSymbol} before resolving to the 3rd.`,
        patterns,
        true
      );
    }

    case 'chromatic_approach_triads': {
      const below = mod12(R - 1);
      const patterns = buildAdjacentTriadPairs(
        [R, mod12(R + 4), mod12(R + 7)],
        [below, mod12(below + 4), mod12(below + 7)],
        (pc) => (pc === R ? 'root' : 'core'),
        () => 'chromatic',
        true
      );
      return buildCard(
        `${halfStepBelowName} → ${rName} Slide-In Triads`,
        '1-Fret Half-Step Enclosure',
        `Slide each closed shape up just 1 fret from ${halfStepBelowName} into ${rName} on strong beats. Keep the chromatic triad short as a rhythmic pickup so the resolution sounds punchy and intentional.`,
        patterns,
        true
      );
    }

    case 'minor_major_pentatonic': {
      const isTonic = R === K;
      if (isTonic) {
        return buildCard(
          `${kName} Major Pentatonic + ♭3 Blue Note`,
          'Tonic I7 Sweet-Spot Blend',
          `Over ${chordSymbol}, glide from the ♭3 blue note up into the major 3rd (${getNoteName(mod12(R + 4), preferFlats)}), then linger on the 13th and Root for classic B.B. King / Texas blues phrasing.`,
          [
            [
              makeNote(2, R, 0, 'root'),
              makeNote(2, mod12(R + 2), 1, 'extension'),
              makeNote(1, mod12(R + 3), 2, 'chromatic', 'h'),
              makeNote(1, mod12(R + 4), 3, 'core'),
              makeNote(0, mod12(R + 7), 4, 'core'),
              makeNote(0, mod12(R + 9), 5, 'extension'),
              makeNote(1, mod12(R + 7), 6, 'core'),
              makeNote(2, R, 7, 'root'),
            ],
            [
              makeNote(0, mod12(R + 9), 0, 'extension'),
              makeNote(0, mod12(R + 7), 1, 'core'),
              makeNote(1, mod12(R + 4), 2, 'core'),
              makeNote(1, mod12(R + 3), 3, 'chromatic'),
              makeNote(2, mod12(R + 2), 4, 'extension'),
              makeNote(2, R, 5, 'root'),
              makeNote(1, mod12(R + 4), 7, 'core'),
            ],
            [
              makeNote(3, R, 0, 'root'),
              makeNote(2, mod12(R + 2), 1, 'extension'),
              makeNote(2, mod12(R + 4), 2, 'core'),
              makeNote(1, mod12(R + 7), 4, 'core'),
              makeNote(0, mod12(R + 9), 5, 'extension', 'b'),
              makeNote(0, R, 6, 'root'),
              makeNote(1, mod12(R + 7), 7, 'core'),
            ],
            [
              makeNote(1, mod12(R + 3), 0, 'chromatic', 'h'),
              makeNote(1, mod12(R + 4), 1, 'core'),
              makeNote(0, mod12(R + 7), 2, 'core'),
              makeNote(0, R, 3, 'root'),
              makeNote(0, mod12(R + 9), 5, 'extension'),
              makeNote(1, mod12(R + 7), 6, 'core'),
              makeNote(2, R, 7, 'root'),
            ],
          ]
        );
      }
      return buildCard(
        `${kName} Blues Scale Over ${chordSymbol}`,
        'IV7 / V7 Minor Blues Shift',
        `When the progression moves to ${chordSymbol}, shift into the ${kName} Minor Pentatonic + ♭5 blues scale. Lean on the ♭3 and ♭5 passing tones while resolving onto ${rName} or ${kName}.`,
        [
          [
            makeNote(2, K, 0, 'core'),
            makeNote(2, mod12(K + 3), 1, 'chromatic'),
            makeNote(1, mod12(K + 5), 2, 'extension'),
            makeNote(1, mod12(K + 6), 3, 'chromatic', 'b'),
            makeNote(1, mod12(K + 7), 4, 'core'),
            makeNote(0, mod12(K + 10), 5, 'core'),
            makeNote(0, K, 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(0, K, 0, 'core'),
            makeNote(0, mod12(K + 10), 1, 'core'),
            makeNote(1, mod12(K + 7), 2, 'core'),
            makeNote(1, mod12(K + 6), 3, 'chromatic'),
            makeNote(1, mod12(K + 5), 4, 'extension'),
            makeNote(2, mod12(K + 3), 5, 'chromatic'),
            makeNote(2, K, 6, 'core'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(2, mod12(K + 3), 0, 'chromatic'),
            makeNote(1, mod12(K + 5), 1, 'extension'),
            makeNote(1, mod12(K + 6), 2, 'chromatic', 's'),
            makeNote(1, mod12(K + 7), 3, 'core'),
            makeNote(0, mod12(K + 10), 5, 'core'),
            makeNote(1, mod12(K + 7), 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(3, R, 0, 'root'),
            makeNote(2, K, 1, 'core'),
            makeNote(2, mod12(K + 3), 2, 'chromatic'),
            makeNote(1, mod12(K + 7), 4, 'core'),
            makeNote(0, mod12(K + 10), 5, 'core'),
            makeNote(0, mod12(K + 3), 6, 'chromatic'),
            makeNote(0, K, 7, 'core'),
          ],
        ]
      );
    }

    case 'chord_mixolydian': {
      return buildCard(
        `${rName} Mixolydian Chord-Scale Run`,
        `${chordSymbol} Exact Mode`,
        `Spell out ${rName} Mixolydian by placing chord tones (R, 3, 5, ♭7) on downbeats and using the 9th, 11th, and 13th as lyrical passing steps between guide tones.`,
        [
          [
            makeNote(3, R, 0, 'root'),
            makeNote(2, mod12(R + 2), 1, 'extension'),
            makeNote(2, mod12(R + 4), 2, 'core'),
            makeNote(1, mod12(R + 5), 3, 'extension'),
            makeNote(1, mod12(R + 7), 4, 'core'),
            makeNote(0, mod12(R + 9), 5, 'extension'),
            makeNote(0, mod12(R + 10), 6, 'core'),
            makeNote(0, R, 7, 'root'),
          ],
          [
            makeNote(0, R, 0, 'root'),
            makeNote(0, mod12(R + 10), 1, 'core'),
            makeNote(0, mod12(R + 9), 2, 'extension'),
            makeNote(1, mod12(R + 7), 3, 'core'),
            makeNote(1, mod12(R + 5), 4, 'extension'),
            makeNote(2, mod12(R + 4), 5, 'core'),
            makeNote(2, mod12(R + 2), 6, 'extension'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(2, mod12(R + 4), 0, 'core'),
            makeNote(1, mod12(R + 7), 1, 'core'),
            makeNote(0, mod12(R + 9), 2, 'extension'),
            makeNote(0, mod12(R + 10), 3, 'core'),
            makeNote(1, mod12(R + 7), 5, 'core'),
            makeNote(2, mod12(R + 2), 6, 'extension'),
            makeNote(2, mod12(R + 4), 7, 'core'),
          ],
          [
            makeNote(2, R, 0, 'root'),
            makeNote(1, mod12(R + 5), 1, 'extension'),
            makeNote(2, mod12(R + 4), 2, 'core'),
            makeNote(1, mod12(R + 10), 4, 'core'),
            makeNote(0, mod12(R + 9), 5, 'extension'),
            makeNote(1, mod12(R + 7), 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
        ]
      );
    }

    case 'dorian_funk_blues': {
      return buildCard(
        `${kName} Dorian Funk-Blues Groove`,
        'Natural 6th / 13th Pivot',
        `Use ${kName} Dorian across the I7 and IV7 changes. Emphasize the natural 13th (${getNoteName(mod12(K + 9), preferFlats)}), which magically doubles as the Major 3rd of the IV7 chord!`,
        [
          [
            makeNote(2, K, 0, 'core'),
            makeNote(2, mod12(K + 3), 1, 'chromatic'),
            makeNote(1, mod12(K + 5), 2, 'extension'),
            makeNote(1, mod12(K + 7), 3, 'core'),
            makeNote(0, mod12(K + 9), 4, 'extension'),
            makeNote(0, mod12(K + 10), 5, 'core'),
            makeNote(1, mod12(K + 9), 6, 'extension'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(0, mod12(K + 9), 0, 'extension'),
            makeNote(0, mod12(K + 10), 1, 'core'),
            makeNote(1, mod12(K + 7), 2, 'core'),
            makeNote(1, mod12(K + 5), 3, 'extension'),
            makeNote(2, mod12(K + 3), 4, 'chromatic', 'h'),
            makeNote(2, mod12(K + 2), 5, 'extension'),
            makeNote(3, K, 7, 'core'),
          ],
          [
            makeNote(1, mod12(K + 9), 0, 'extension'),
            makeNote(0, K, 1, 'core'),
            makeNote(0, mod12(K + 3), 2, 'chromatic'),
            makeNote(0, mod12(K + 2), 3, 'extension'),
            makeNote(1, mod12(K + 10), 4, 'core'),
            makeNote(1, mod12(K + 9), 5, 'extension'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(3, K, 0, 'core'),
            makeNote(2, mod12(K + 3), 1, 'chromatic'),
            makeNote(1, mod12(K + 7), 2, 'core'),
            makeNote(1, mod12(K + 9), 4, 'extension'),
            makeNote(0, mod12(K + 10), 5, 'core'),
            makeNote(1, mod12(K + 7), 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
        ]
      );
    }

    case 'dom7_arpeggio': {
      return buildCard(
        `${chordSymbol} Dominant 7th Arpeggio`,
        'Guide-Tone Outline [3 ↔ ♭7]',
        `Outline ${chordSymbol} directly with [R, 3, 5, ♭7]. The tritone interval between the 3rd (${getNoteName(mod12(R + 4), preferFlats)}) and ♭7 (${getNoteName(mod12(R + 10), preferFlats)}) gives listeners the entire harmonic story in two notes.`,
        [
          [
            makeNote(3, R, 0, 'root'),
            makeNote(2, mod12(R + 4), 1, 'core'),
            makeNote(1, mod12(R + 7), 2, 'core'),
            makeNote(1, mod12(R + 10), 3, 'core'),
            makeNote(0, R, 4, 'root'),
            makeNote(1, mod12(R + 10), 5, 'core'),
            makeNote(2, mod12(R + 7), 6, 'core'),
            makeNote(2, mod12(R + 4), 7, 'core'),
          ],
          [
            makeNote(0, mod12(R + 10), 0, 'core'),
            makeNote(1, mod12(R + 7), 1, 'core'),
            makeNote(2, mod12(R + 4), 2, 'core'),
            makeNote(3, R, 3, 'root'),
            makeNote(2, mod12(R + 4), 5, 'core'),
            makeNote(1, mod12(R + 10), 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(2, mod12(R + 4), 0, 'core'),
            makeNote(1, mod12(R + 7), 1, 'core'),
            makeNote(1, mod12(R + 10), 2, 'core'),
            makeNote(0, R, 3, 'root'),
            makeNote(0, mod12(R + 4), 4, 'core'),
            makeNote(1, mod12(R + 10), 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(3, mod12(R + 7), 0, 'core'),
            makeNote(3, mod12(R + 10), 1, 'core'),
            makeNote(2, R, 2, 'root'),
            makeNote(1, mod12(R + 4), 3, 'core'),
            makeNote(0, mod12(R + 7), 5, 'core'),
            makeNote(1, mod12(R + 10), 6, 'core'),
            makeNote(2, mod12(R + 4), 7, 'core'),
          ],
        ]
      );
    }

    case 'rootless_dom9_m7b5': {
      return buildCard(
        `${m7b5Name} Rootless 9th Substitution`,
        `Play ${m7b5Name} over ${chordSymbol}`,
        `Skip the root and play ${m7b5Name} starting on the 3rd (${getNoteName(mod12(R + 4), preferFlats)}). This automatically delivers [3, 5, ♭7, 9] for an instant Robben Ford / Larry Carlton jazz-blues sound.`,
        [
          [
            makeNote(3, mod12(R + 4), 0, 'core'),
            makeNote(2, mod12(R + 7), 1, 'core'),
            makeNote(2, mod12(R + 10), 2, 'core'),
            makeNote(1, mod12(R + 2), 3, 'extension'),
            makeNote(0, mod12(R + 4), 4, 'core'),
            makeNote(1, mod12(R + 2), 5, 'extension'),
            makeNote(2, mod12(R + 10), 6, 'core'),
            makeNote(2, mod12(R + 7), 7, 'core'),
          ],
          [
            makeNote(0, mod12(R + 2), 0, 'extension'),
            makeNote(0, mod12(R + 10), 1, 'core'),
            makeNote(1, mod12(R + 7), 2, 'core'),
            makeNote(2, mod12(R + 4), 3, 'core'),
            makeNote(1, mod12(R + 7), 5, 'core'),
            makeNote(0, mod12(R + 2), 6, 'extension'),
            makeNote(1, mod12(R + 4), 7, 'core'),
          ],
          [
            makeNote(2, mod12(R + 4), 0, 'core'),
            makeNote(1, mod12(R + 10), 1, 'core'),
            makeNote(1, mod12(R + 7), 2, 'core'),
            makeNote(0, mod12(R + 2), 4, 'extension'),
            makeNote(0, mod12(R + 4), 5, 'core'),
            makeNote(1, mod12(R + 10), 6, 'core'),
            makeNote(2, mod12(R + 7), 7, 'core'),
          ],
          [
            makeNote(1, mod12(R + 2), 0, 'extension'),
            makeNote(0, mod12(R + 4), 1, 'core'),
            makeNote(0, mod12(R + 7), 2, 'core'),
            makeNote(1, mod12(R + 10), 4, 'core'),
            makeNote(2, mod12(R + 7), 5, 'core'),
            makeNote(2, mod12(R + 4), 6, 'core'),
            makeNote(3, mod12(R + 10), 7, 'core'),
          ],
        ]
      );
    }

    case 'dim7_turnaround': {
      const dimRoot = mod12(R + 4);
      return buildCard(
        `${dimName} Symmetrical Turnaround`,
        activeChord.isTurnaround ? 'Active Turnaround Bar!' : 'Turnaround Tension (Bars 4 & 12)',
        `Build urgent forward motion on turnaround bars by stacking minor 3rds from the 3rd (${dimName}). Notice how the ♭9 (${getNoteName(mod12(R + 1), preferFlats)}) resolves smoothly by half-step into the next chord's 5th or Root.`,
        [
          [
            makeNote(3, dimRoot, 0, 'core'),
            makeNote(2, mod12(dimRoot + 3), 1, 'core'),
            makeNote(1, mod12(dimRoot + 6), 2, 'core'),
            makeNote(1, mod12(dimRoot + 9), 3, 'chromatic'),
            makeNote(0, dimRoot, 4, 'core'),
            makeNote(1, mod12(dimRoot + 9), 5, 'chromatic'),
            makeNote(2, mod12(dimRoot + 6), 6, 'core'),
            makeNote(2, mod12(dimRoot + 3), 7, 'core'),
          ],
          [
            makeNote(0, mod12(dimRoot + 9), 0, 'chromatic'),
            makeNote(0, mod12(dimRoot + 6), 1, 'core'),
            makeNote(1, mod12(dimRoot + 3), 2, 'core'),
            makeNote(2, dimRoot, 3, 'core'),
            makeNote(1, mod12(dimRoot + 6), 5, 'core'),
            makeNote(0, mod12(dimRoot + 9), 6, 'chromatic'),
            makeNote(0, dimRoot, 7, 'core'),
          ],
          [
            makeNote(2, dimRoot, 0, 'core'),
            makeNote(1, mod12(dimRoot + 3), 1, 'core'),
            makeNote(1, mod12(dimRoot + 6), 2, 'core'),
            makeNote(0, mod12(dimRoot + 9), 3, 'chromatic', 's'),
            makeNote(0, R, 5, 'root'),
            makeNote(1, mod12(dimRoot + 6), 6, 'core'),
            makeNote(2, dimRoot, 7, 'core'),
          ],
          [
            makeNote(3, mod12(dimRoot + 9), 0, 'chromatic'),
            makeNote(2, dimRoot, 1, 'core'),
            makeNote(2, mod12(dimRoot + 3), 2, 'core'),
            makeNote(1, mod12(dimRoot + 6), 3, 'core'),
            makeNote(0, mod12(dimRoot + 9), 4, 'chromatic'),
            makeNote(1, mod12(dimRoot + 6), 6, 'core'),
            makeNote(2, R, 7, 'root'),
          ],
        ]
      );
    }

    case 'bebop_dominant': {
      return buildCard(
        `${rName} Dominant Bebop Line`,
        'Downbeat Chord-Tone Alignment',
        `Play descending from ${rName} through the passing Major 7th (${getNoteName(mod12(R + 11), preferFlats)}) into the ♭7th. That extra chromatic step keeps R, 3, 5, and ♭7 landing squarely on strong beats.`,
        [
          [
            makeNote(0, R, 0, 'root'),
            makeNote(0, mod12(R + 11), 1, 'chromatic'),
            makeNote(1, mod12(R + 10), 2, 'core'),
            makeNote(1, mod12(R + 9), 3, 'extension'),
            makeNote(1, mod12(R + 7), 4, 'core'),
            makeNote(2, mod12(R + 5), 5, 'extension'),
            makeNote(2, mod12(R + 4), 6, 'core'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(3, R, 0, 'root'),
            makeNote(2, mod12(R + 4), 1, 'core'),
            makeNote(1, mod12(R + 7), 2, 'core'),
            makeNote(1, mod12(R + 10), 3, 'core'),
            makeNote(0, mod12(R + 11), 4, 'chromatic'),
            makeNote(0, R, 5, 'root'),
            makeNote(1, mod12(R + 9), 6, 'extension'),
            makeNote(2, mod12(R + 7), 7, 'core'),
          ],
          [
            makeNote(1, mod12(R + 7), 0, 'core'),
            makeNote(0, mod12(R + 9), 1, 'extension'),
            makeNote(0, mod12(R + 10), 2, 'core'),
            makeNote(0, mod12(R + 11), 3, 'chromatic'),
            makeNote(0, R, 4, 'root'),
            makeNote(1, mod12(R + 10), 5, 'core'),
            makeNote(2, mod12(R + 4), 6, 'core'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(2, mod12(R + 4), 0, 'core'),
            makeNote(2, mod12(R + 5), 1, 'extension'),
            makeNote(1, mod12(R + 7), 2, 'core'),
            makeNote(1, mod12(R + 9), 3, 'extension'),
            makeNote(1, mod12(R + 10), 4, 'core'),
            makeNote(0, mod12(R + 11), 5, 'chromatic'),
            makeNote(0, R, 6, 'root'),
            makeNote(1, mod12(R + 7), 7, 'core'),
          ],
        ]
      );
    }

    case 'lydian_dominant': {
      return buildCard(
        `${rName} Lydian Dominant (♯11)`,
        'IV7 & Modern Jazz-Blues Color',
        `Replace the natural 4th with ♯11 (${getNoteName(mod12(R + 6), preferFlats)}) over ${chordSymbol}. This removes avoid-note clash against the Major 3rd and unlocks bright fusion phrasing.`,
        [
          [
            makeNote(3, R, 0, 'root'),
            makeNote(2, mod12(R + 4), 1, 'core'),
            makeNote(1, mod12(R + 6), 2, 'chromatic'),
            makeNote(1, mod12(R + 7), 3, 'core'),
            makeNote(0, mod12(R + 9), 4, 'extension'),
            makeNote(0, mod12(R + 10), 5, 'core'),
            makeNote(1, mod12(R + 6), 6, 'chromatic'),
            makeNote(2, mod12(R + 4), 7, 'core'),
          ],
          [
            makeNote(0, mod12(R + 10), 0, 'core'),
            makeNote(0, mod12(R + 9), 1, 'extension'),
            makeNote(1, mod12(R + 7), 2, 'core'),
            makeNote(1, mod12(R + 6), 3, 'chromatic'),
            makeNote(2, mod12(R + 4), 4, 'core'),
            makeNote(2, mod12(R + 2), 5, 'extension'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(2, mod12(R + 2), 0, 'extension'),
            makeNote(2, mod12(R + 4), 1, 'core'),
            makeNote(1, mod12(R + 6), 2, 'chromatic', 'h'),
            makeNote(1, mod12(R + 9), 4, 'extension'),
            makeNote(0, mod12(R + 10), 5, 'core'),
            makeNote(1, mod12(R + 6), 6, 'chromatic'),
            makeNote(2, R, 7, 'root'),
          ],
          [
            makeNote(1, mod12(R + 6), 0, 'chromatic', 's'),
            makeNote(1, mod12(R + 7), 1, 'core'),
            makeNote(0, mod12(R + 9), 2, 'extension'),
            makeNote(0, R, 3, 'root'),
            makeNote(0, mod12(R + 10), 5, 'core'),
            makeNote(1, mod12(R + 6), 6, 'chromatic'),
            makeNote(2, mod12(R + 4), 7, 'core'),
          ],
        ]
      );
    }

    case 'altered_dominant': {
      return buildCard(
        `${rName}7alt Outside Tension Line`,
        'V7 & Turnaround Tension',
        `Use ♭9, ♯9, ♯11, and ♭13 over ${chordSymbol} right before resolving to the next chord. Anchor your ear on the 3rd and ♭7th guide tones so the altered notes snap back inside cleanly.`,
        [
          [
            makeNote(2, mod12(R + 4), 0, 'core'),
            makeNote(1, mod12(R + 8), 1, 'chromatic'),
            makeNote(1, mod12(R + 10), 2, 'core'),
            makeNote(0, mod12(R + 1), 3, 'chromatic'),
            makeNote(0, mod12(R + 3), 4, 'chromatic'),
            makeNote(1, mod12(R + 6), 5, 'chromatic'),
            makeNote(2, mod12(R + 4), 6, 'core'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(0, mod12(R + 3), 0, 'chromatic'),
            makeNote(0, mod12(R + 1), 1, 'chromatic'),
            makeNote(1, mod12(R + 10), 2, 'core'),
            makeNote(1, mod12(R + 8), 3, 'chromatic'),
            makeNote(1, mod12(R + 6), 4, 'chromatic'),
            makeNote(2, mod12(R + 4), 5, 'core'),
            makeNote(2, mod12(R + 1), 6, 'chromatic'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(3, mod12(R + 10), 0, 'core'),
            makeNote(2, mod12(R + 1), 1, 'chromatic'),
            makeNote(2, mod12(R + 3), 2, 'chromatic'),
            makeNote(1, mod12(R + 6), 3, 'chromatic'),
            makeNote(1, mod12(R + 8), 4, 'chromatic'),
            makeNote(0, mod12(R + 10), 5, 'core'),
            makeNote(1, mod12(R + 4), 7, 'core'),
          ],
          [
            makeNote(1, mod12(R + 6), 0, 'chromatic'),
            makeNote(0, mod12(R + 8), 1, 'chromatic'),
            makeNote(0, mod12(R + 10), 2, 'core'),
            makeNote(1, mod12(R + 4), 4, 'core'),
            makeNote(2, mod12(R + 3), 5, 'chromatic'),
            makeNote(2, mod12(R + 1), 6, 'chromatic'),
            makeNote(3, R, 7, 'root'),
          ],
        ]
      );
    }

    case 'guide_tones_3_b7': {
      return buildCard(
        `${chordSymbol} Guide-Tone Shells & 6ths`,
        '3rd ↔ ♭7th Voice-Leading',
        `Strip everything down to [3, ♭7, 13]. When chords change, notice how the 3rd of one chord moves down just one fret to become the ♭7th of the next chord—pure minimalist melody.`,
        [
          [
            makeNote(2, mod12(R + 4), 0, 'core'),
            makeNote(1, mod12(R + 10), 1, 'core'),
            makeNote(0, mod12(R + 9), 2, 'extension'),
            makeNote(1, mod12(R + 10), 4, 'core'),
            makeNote(2, mod12(R + 4), 5, 'core'),
            makeNote(3, R, 7, 'root'),
          ],
          [
            makeNote(0, mod12(R + 9), 0, 'extension'),
            makeNote(1, mod12(R + 10), 1, 'core'),
            makeNote(2, mod12(R + 4), 2, 'core'),
            makeNote(1, mod12(R + 9), 4, 'extension'),
            makeNote(0, mod12(R + 4), 5, 'core'),
            makeNote(1, R, 7, 'root'),
          ],
          [
            makeNote(3, R, 0, 'root'),
            makeNote(2, mod12(R + 4), 1, 'core'),
            makeNote(1, mod12(R + 9), 3, 'extension'),
            makeNote(1, mod12(R + 10), 4, 'core'),
            makeNote(0, mod12(R + 4), 6, 'core'),
            makeNote(1, mod12(R + 10), 7, 'core'),
          ],
          [
            makeNote(1, mod12(R + 10), 0, 'core'),
            makeNote(0, mod12(R + 4), 1, 'core'),
            makeNote(0, mod12(R + 9), 3, 'extension'),
            makeNote(1, mod12(R + 4), 4, 'core'),
            makeNote(2, mod12(R + 10), 5, 'core'),
            makeNote(3, R, 7, 'root'),
          ],
        ]
      );
    }
  }
}

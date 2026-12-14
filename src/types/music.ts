export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type ChordQuality = '7' | 'maj' | 'm' | 'm7' | 'm7b5' | 'dim7';

export type ProgressionMode = '12-bar' | 'quick-change' | 'jazz-blues' | 'detected';

export type SoloCategory = 'triads' | 'scales' | 'arpeggios' | 'altered' | 'intervals';

export type SoloConceptId =
  | 'basic_triads'
  | 'mixolydian_triad_pairs'
  | 'dom9_triad_pairs'
  | 'chromatic_approach_triads'
  | 'minor_major_pentatonic'
  | 'chord_mixolydian'
  | 'dorian_funk_blues'
  | 'dom7_arpeggio'
  | 'rootless_dom9_m7b5'
  | 'dim7_turnaround'
  | 'bebop_dominant'
  | 'lydian_dominant'
  | 'altered_dominant'
  | 'guide_tones_3_b7';

export type LabelMode = 'notes' | 'degrees';

export type StringSetFilter = 'all' | '1-3' | '2-4' | '3-5' | '4-6' | 'caged';

export type CagedPosition = 1 | 2 | 3 | 4 | 5;

export type FretRangeMax = 15 | 22;

export type ToneRole = 'root' | 'core' | 'extension' | 'chromatic';

export interface KeyOption {
  pitchClass: PitchClass;
  label: string;
  shortName: string;
  preferFlats: boolean;
}

export interface TimelineChord {
  id: string;
  barNumber: number;
  roman: string;
  root: PitchClass;
  quality: ChordQuality;
  startTime?: number;
  endTime?: number;
  isTurnaround?: boolean;
  confidence?: number;
}

export interface SoloConceptOption {
  id: SoloConceptId;
  category: SoloCategory;
  name: string;
  shortName: string;
  subtitle: string;
}

export interface FretNoteInfo {
  pitchClass: PitchClass;
  noteName: string;
  degreeLabel: string;
  role: ToneRole;
  groupLabel?: string;
  triadGroup?: 'primary' | 'secondary' | 'shared';
  isSecondaryRoot?: boolean;
}

export interface TabNote {
  stringIndex: number; // 0 = high e (String 1), 5 = low E (String 6)
  fret: number;
  step: number; // 0..7 eighth-note slots in 1 bar
  midi: number;
  role: ToneRole;
  technique?: 's' | 'h' | 'b'; // slide, hammer, bend
}

export interface TheoryLickCard {
  headline: string;
  phrasingTip: string;
  calloutBadge: string;
  tabNotes: TabNote[];
  chordSymbol: string;
  variationNumber?: number;
}

export type AudioSourceTab = 'synth' | 'mp3' | 'youtube';

export type BarFormCount = 8 | 12 | 16 | 24;


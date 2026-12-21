import {
  PitchClass,
  SoloConceptId,
  TheoryLickCard,
  TimelineChord,
} from '../types/music';
import {
  FretPathBox,
  FretPathNote,
  FretPathSection,
  FretPathSheet,
  FretPathTechnique,
} from '../types/fretPath';
import {
  STRING_OPEN_MIDI,
  formatChordSymbol,
  getNoteName,
  mod12,
  shouldUseFlats,
} from './musicTheory';

export const CHEATSHEET_TRANSFER_STORAGE_KEY = 'fc_active_cheatsheet_v1';

/**
 * Maps Studio's TabNote technique ('s' | 'h' | 'b') to FretPathTechnique ('/' | 'h' | 'b').
 */
function mapTechnique(t?: 's' | 'h' | 'b'): FretPathTechnique | undefined {
  if (t === 's') return '/';
  if (t === 'h') return 'h';
  if (t === 'b') return 'b';
  return undefined;
}

/**
 * Computes a clean compact open/moveable dominant 7th or minor chord diagram
 * guaranteed to fit inside [startFret, startFret + 4].
 */
function buildChordBox(
  root: PitchClass,
  quality: TimelineChord['quality'],
  label: string
): FretPathBox {
  const eRootFret = ((root - 4 + 12) % 12) || 12; // 1..12
  // Use open shapes when root is E (4) or A (9) or D (2) or G (7)
  if (root === 4 && quality !== 'm' && quality !== 'm7') {
    return {
      label,
      startFret: 0,
      fretCount: 4,
      type: 'chord',
      openStrings: [6, 4, 2, 1],
      notes: [
        { finger: 2, string: 5, fret: 2, role: 'tone' },
        { finger: 1, string: 3, fret: 1, role: 'tone' },
      ],
    };
  }
  if (root === 9 && quality !== 'm' && quality !== 'm7') {
    return {
      label,
      startFret: 0,
      fretCount: 4,
      type: 'chord',
      mutedStrings: [6],
      openStrings: [5, 3, 1],
      notes: [
        { finger: 1, string: 4, fret: 2, role: 'tone' },
        { finger: 2, string: 2, fret: 2, role: 'tone' },
      ],
    };
  }
  if (root === 2 && quality !== 'm' && quality !== 'm7') {
    return {
      label,
      startFret: 0,
      fretCount: 4,
      type: 'chord',
      mutedStrings: [6, 5],
      openStrings: [4],
      notes: [
        { finger: 2, string: 3, fret: 2, role: 'tone' },
        { finger: 1, string: 2, fret: 1, role: 'tone' },
        { finger: 3, string: 1, fret: 2, role: 'tone' },
      ],
    };
  }

  // Moveable E-shape dom7 / minor / major chord centered cleanly around eRootFret
  const baseFret = Math.min(12, Math.max(1, eRootFret));
  const isMinor = quality === 'm' || quality === 'm7' || quality === 'm7b5';
  const notes: FretPathNote[] = isMinor
    ? [
        { finger: 1, string: 6, fret: baseFret, role: 'root' },
        { finger: 3, string: 5, fret: baseFret + 2, role: 'tone' },
        { finger: 1, string: 4, fret: baseFret, role: 'tone' },
        { finger: 1, string: 3, fret: baseFret, role: 'tone' },
        { finger: 1, string: 2, fret: baseFret, role: 'tone' },
        { finger: 1, string: 1, fret: baseFret, role: 'root' },
      ]
    : [
        { finger: 1, string: 6, fret: baseFret, role: 'root' },
        { finger: 3, string: 5, fret: baseFret + 2, role: 'tone' },
        { finger: 1, string: 4, fret: baseFret, role: 'tone' },
        { finger: 2, string: 3, fret: baseFret + 1, role: 'tone' },
        { finger: 1, string: 2, fret: baseFret, role: 'tone' },
        { finger: 1, string: 1, fret: baseFret, role: 'root' },
      ];

  return {
    label,
    startFret: baseFret,
    fretCount: 4,
    type: 'chord',
    notes,
  };
}

/**
 * Splits a sequence of studio lick notes into 1 or 2 compact fret boxes where
 * EVERY note falls strictly inside [startFret, startFret + fretCount] (or fret === 0).
 */
function buildPathBoxesFromTabNotes(
  card: TheoryLickCard,
  keyRoot: PitchClass
): FretPathBox[] {
  const ordered = [...card.tabNotes].sort((a, b) => a.step - b.step);
  if (ordered.length === 0) {
    return [
      {
        label: `${card.chordSymbol} Neck Path`,
        startFret: 0,
        fretCount: 4,
        type: 'path',
        notes: [],
      },
    ];
  }

  // Group into cohesive fret windows (max span 4 frets per box)
  const chunks: Array<typeof ordered> = [];
  let current: typeof ordered = [];
  let curMin = Infinity;
  let curMax = -Infinity;

  for (const n of ordered) {
    const f = n.fret;
    const isOpen = f === 0;
    const nextMin = isOpen ? curMin : Math.min(curMin, f);
    const nextMax = isOpen ? curMax : Math.max(curMax, f);
    const span = nextMin === Infinity ? 0 : nextMax - nextMin;

    if (current.length > 0 && span > 4) {
      chunks.push(current);
      current = [n];
      curMin = isOpen ? Infinity : f;
      curMax = isOpen ? -Infinity : f;
    } else {
      current.push(n);
      curMin = nextMin;
      curMax = nextMax;
    }
  }
  if (current.length > 0) chunks.push(current);

  // Cap at 3 boxes side-by-side so poster layout stays razor-clean
  const finalChunks = chunks.slice(0, 3);
  let stepCounter = 1;

  return finalChunks.map((chunk, boxIdx) => {
    const fretted = chunk.map((n) => n.fret).filter((f) => f > 0);
    const minF = fretted.length > 0 ? Math.min(...fretted) : 0;
    const maxF = fretted.length > 0 ? Math.max(...fretted) : 4;
    const startFret = minF <= 1 ? 0 : Math.max(0, minF);
    const neededSpan = Math.max(4, maxF - startFret);
    const fretCount = Math.min(6, neededSpan);

    const openSet = new Set<number>();
    const notes: FretPathNote[] = chunk.map((n, i) => {
      const strNum = (n.stringIndex + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      if (n.fret === 0) openSet.add(strNum);
      const pc = mod12(STRING_OPEN_MIDI[n.stringIndex] + n.fret);
      const isRoot = n.role === 'root' || pc === keyRoot;
      const tech = mapTechnique(n.technique);
      const prev = i > 0 ? chunk[i - 1] : null;
      let techLabel: string | undefined;
      if (tech === 'h' && prev && prev.stringIndex === n.stringIndex && prev.fret < n.fret) {
        techLabel = `${prev.fret}h${n.fret}`;
      } else if (tech === '/' && prev && prev.stringIndex === n.stringIndex) {
        techLabel = `${prev.fret}/${n.fret}`;
      } else if (tech === 'b') {
        techLabel = `${n.fret}b${n.fret + 2}`;
      } else if (tech) {
        techLabel = tech;
      }

      const note: FretPathNote = {
        step: stepCounter++,
        string: strNum,
        fret: n.fret,
        role: isRoot ? 'root' : 'tone',
        ...(tech ? { technique: tech } : {}),
        ...(techLabel ? { techLabel } : {}),
      };
      return note;
    });

    return {
      label:
        finalChunks.length === 1
          ? `${card.chordSymbol} Lick Path`
          : `${card.chordSymbol} Pos. ${boxIdx + 1}`,
      startFret,
      fretCount,
      type: 'path',
      ...(openSet.size > 0 ? { openStrings: Array.from(openSet) } : {}),
      notes,
    };
  });
}

export interface StudioExportInput {
  keyRoot: PitchClass;
  activeChord: TimelineChord;
  soloConcept: SoloConceptId;
  conceptTitle: string;
  bpm: number;
  card: TheoryLickCard;
}

/**
 * Converts the active Studio Lick Generator / Neck Path + Key + BPM into a
 * validated, publication-ready FretPathSheet poster.
 */
export function buildSheetFromStudio(input: StudioExportInput): FretPathSheet {
  const { keyRoot, activeChord, soloConcept, conceptTitle, bpm, card } = input;
  const preferFlats = shouldUseFlats(keyRoot);
  const keyName = getNoteName(keyRoot, preferFlats);
  const slugKey = keyName.toLowerCase().replace(/[^a-z0-9]+/g, '');
  const slugConcept = soloConcept.replace(/[^a-z0-9]+/g, '-');
  const IV = mod12(keyRoot + 5);
  const V = mod12(keyRoot + 7);

  const lickBoxes = buildPathBoxesFromTabNotes(card, keyRoot);
  const totalSteps = lickBoxes.reduce((sum, b) => sum + b.notes.length, 0);

  const studioUrl = `https://www.fretcheat.app/studio?key=${encodeURIComponent(
    keyName.replace('♯', '#').replace('♭', 'b')
  )}&concept=${encodeURIComponent(soloConcept)}&bpm=${Math.round(bpm)}`;

  const sections: FretPathSection[] = [
    {
      number: 1,
      title: `${card.chordSymbol.toUpperCase()} — ${card.headline.toUpperCase()}`.slice(0, 46),
      caption: `${card.calloutBadge} • Follow steps 1 to ${totalSteps} at ${Math.round(bpm)} BPM:`,
      boxes: lickBoxes,
    },
    {
      number: 2,
      title: 'ESSENTIAL CHORDS',
      caption: `Anchor I–IV–V shapes in the key of ${keyName}:`,
      boxes: [
        buildChordBox(keyRoot, activeChord.quality, `${formatChordSymbol(keyRoot, activeChord.quality, preferFlats)} (I)`),
        buildChordBox(IV, '7', `${formatChordSymbol(IV, '7', preferFlats)} (IV)`),
        buildChordBox(V, '7', `${formatChordSymbol(V, '7', preferFlats)} (V)`),
      ],
    },
  ];

  // Add a compact scale/neck anchor section showing root-centered Box 1 octave positions
  const rootOnLowE = ((keyRoot - 4 + 12) % 12) || 12;
  const pentStart = rootOnLowE <= 1 ? 0 : Math.min(12, rootOnLowE);
  const pentEnd = pentStart + 3;
  if (pentEnd <= 16) {
    sections.push({
      number: 3,
      title: `${keyName.toUpperCase()} TARGET ROOT MAP`,
      caption: `Quick anchor line across ${conceptTitle} (${Math.round(bpm)} BPM):`,
      boxes: [
        {
          label: `${keyName} Anchor Run`,
          startFret: pentStart,
          fretCount: 4,
          type: 'path',
          notes: [
            { step: 1, string: 6, fret: rootOnLowE, role: 'root' },
            { step: 2, string: 5, fret: Math.min(pentStart + 2, rootOnLowE + 2), role: 'tone' },
            { step: 3, string: 4, fret: rootOnLowE, role: 'tone' },
            { step: 4, string: 4, fret: rootOnLowE + 2, role: 'root' },
          ].filter((n) => n.fret >= pentStart && n.fret <= pentStart + 4) as FretPathNote[],
        },
      ],
    });
    // Re-ensure sequential steps in Section 3 just in case filtering ran
    sections[2].boxes[0].notes = sections[2].boxes[0].notes.map((n, idx) => ({
      ...n,
      step: idx + 1,
    }));
  }

  return {
    id: `${slugKey}-${slugConcept}-${Math.round(bpm)}bpm`,
    title: `${keyName.toUpperCase()} ${card.calloutBadge.toUpperCase()}`,
    subtitle: `Visual Finger-Path Guide • Key of ${keyName} | ${Math.round(bpm)} BPM | Standard Tuning (E A D G B e)`,
    tuning: ['E', 'A', 'D', 'G', 'B', 'e'],
    theme: 'editorial-cream',
    studioUrl,
    sections,
  };
}

export function saveTransferredSheet(sheet: FretPathSheet): void {
  try {
    window.sessionStorage.setItem(CHEATSHEET_TRANSFER_STORAGE_KEY, JSON.stringify(sheet));
  } catch {
    // Ignore storage quota / private mode
  }
}

export function consumeTransferredSheet(): FretPathSheet | null {
  try {
    const raw = window.sessionStorage.getItem(CHEATSHEET_TRANSFER_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(CHEATSHEET_TRANSFER_STORAGE_KEY);
    return JSON.parse(raw) as FretPathSheet;
  } catch {
    return null;
  }
}

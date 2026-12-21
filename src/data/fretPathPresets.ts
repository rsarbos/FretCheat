import { FretPathSheet } from '../types/fretPath';

/**
 * Default verified playable preset loaded on /cheatsheet.
 * Every pitch is mathematically verified in standard tuning (E A D G B e).
 */
export const E_BLUES_BOOGIE_PRESET: FretPathSheet = {
  id: 'e-blues-boogie-vamp-01',
  title: 'E BLUES BOOGIE & PENTATONIC FILL',
  subtitle: 'Visual Finger-Path Guide • Key of E | Standard Tuning (E A D G B e)',
  tuning: ['E', 'A', 'D', 'G', 'B', 'e'],
  theme: 'editorial-cream',
  studioUrl: 'https://www.fretcheat.app/studio?key=E&concept=minor-pentatonic&bpm=92',
  sections: [
    {
      number: 1,
      title: 'INTRO BOOGIE WALK-UP (E5 VAMP)',
      caption: 'Classic open-position blues entry — follow steps 1 to 5:',
      boxes: [
        {
          label: 'E5 Boogie Walk-Up',
          startFret: 0,
          fretCount: 4,
          type: 'path',
          openStrings: [6],
          notes: [
            { step: 1, string: 6, fret: 0, role: 'root' },
            { step: 2, string: 5, fret: 2, role: 'tone' },
            { step: 3, string: 5, fret: 4, role: 'tone', technique: 'h', techLabel: '2h4' },
            { step: 4, string: 5, fret: 2, role: 'tone', technique: 'p', techLabel: '4p2' },
            { step: 5, string: 4, fret: 2, role: 'root' },
          ],
        },
      ],
    },
    {
      number: 2,
      title: 'ESSENTIAL CHORDS',
      caption: 'Anchor shapes for the I–V turnaround:',
      boxes: [
        {
          label: 'E7 (I Chord)',
          startFret: 0,
          fretCount: 4,
          type: 'chord',
          openStrings: [6, 4, 2, 1],
          notes: [
            { finger: 2, string: 5, fret: 2, role: 'tone' },
            { finger: 1, string: 3, fret: 1, role: 'tone' },
          ],
        },
        {
          label: 'A7 (IV Chord)',
          startFret: 0,
          fretCount: 4,
          type: 'chord',
          mutedStrings: [6],
          openStrings: [5, 3, 1],
          notes: [
            { finger: 1, string: 4, fret: 2, role: 'tone' },
            { finger: 2, string: 2, fret: 2, role: 'tone' },
          ],
        },
        {
          label: 'B7 (V Chord)',
          startFret: 0,
          fretCount: 4,
          type: 'chord',
          mutedStrings: [6],
          openStrings: [2],
          notes: [
            { finger: 2, string: 5, fret: 2, role: 'root' },
            { finger: 1, string: 4, fret: 1, role: 'tone' },
            { finger: 3, string: 3, fret: 2, role: 'tone' },
            { finger: 4, string: 1, fret: 2, role: 'tone' },
          ],
        },
      ],
    },
    {
      number: 3,
      title: 'PENTATONIC SLIDE (BOX 1 → BOX 2)',
      caption: 'Follow the dashed arrow across boxes — steps 1 to 8:',
      boxes: [
        {
          label: 'Open Box 1 Entry',
          startFret: 0,
          fretCount: 4,
          type: 'path',
          openStrings: [6],
          notes: [
            { step: 1, string: 6, fret: 0, role: 'root' },
            { step: 2, string: 6, fret: 3, role: 'tone', technique: 'h', techLabel: '0h3' },
            { step: 3, string: 5, fret: 2, role: 'tone' },
            { step: 4, string: 4, fret: 2, role: 'root', technique: '/', techLabel: '2/5' },
          ],
        },
        {
          label: 'Box 2 Connect',
          startFret: 4,
          fretCount: 4,
          type: 'path',
          notes: [
            { step: 5, string: 4, fret: 5, role: 'tone' },
            { step: 6, string: 3, fret: 4, role: 'tone' },
            { step: 7, string: 3, fret: 7, role: 'tone', technique: 'b', techLabel: '7b9' },
            { step: 8, string: 2, fret: 5, role: 'root' },
          ],
        },
      ],
    },
    {
      number: 4,
      title: '12TH-FRET OCTAVE RESOLVE',
      caption: 'High-register blues bend landing squarely on the E root:',
      boxes: [
        {
          label: 'E Minor Pent. (12th Pos.)',
          startFret: 12,
          fretCount: 4,
          type: 'path',
          notes: [
            { step: 1, string: 3, fret: 14, role: 'tone', technique: 'b', techLabel: '14b16' },
            { step: 2, string: 2, fret: 12, role: 'tone' },
            { step: 3, string: 2, fret: 15, role: 'tone', technique: 'b', techLabel: '15b17' },
            { step: 4, string: 1, fret: 12, role: 'root' },
          ],
        },
      ],
    },
  ],
};

export const A_MINOR_PENTATONIC_PRESET: FretPathSheet = {
  id: 'a-minor-pentatonic-box1-01',
  title: 'A MINOR PENTATONIC CALL & RESPONSE',
  subtitle: 'Visual Finger-Path Guide • Key of A | Standard Tuning (E A D G B e)',
  tuning: ['E', 'A', 'D', 'G', 'B', 'e'],
  theme: 'studio-dark',
  studioUrl: 'https://www.fretcheat.app/studio?key=A&concept=minor_major_pentatonic&bpm=96',
  sections: [
    {
      number: 1,
      title: 'BOX 1 ASCENDING PHRASE',
      caption: 'Anchor your index finger at fret 5 and follow steps 1 to 6:',
      boxes: [
        {
          label: 'Pos. 1 Ascent',
          startFret: 5,
          fretCount: 4,
          type: 'path',
          notes: [
            { step: 1, string: 6, fret: 5, role: 'root' },
            { step: 2, string: 6, fret: 8, role: 'tone', technique: 'h', techLabel: '5h8' },
            { step: 3, string: 5, fret: 5, role: 'tone' },
            { step: 4, string: 5, fret: 7, role: 'tone', technique: 'h', techLabel: '5h7' },
            { step: 5, string: 4, fret: 5, role: 'tone' },
            { step: 6, string: 4, fret: 7, role: 'root' },
          ],
        },
      ],
    },
    {
      number: 2,
      title: 'TOP-STRING BEND & PULL-OFF',
      caption: 'Classic vocal release resolving back to A on the G string:',
      boxes: [
        {
          label: 'Blues Bend Lick',
          startFret: 5,
          fretCount: 4,
          type: 'path',
          notes: [
            { step: 1, string: 3, fret: 7, role: 'tone', technique: 'b', techLabel: '7b9' },
            { step: 2, string: 2, fret: 5, role: 'tone' },
            { step: 3, string: 2, fret: 8, role: 'tone', technique: 'p', techLabel: '8p5' },
            { step: 4, string: 3, fret: 7, role: 'tone' },
            { step: 5, string: 3, fret: 5, role: 'tone', technique: 'p', techLabel: '7p5' },
            { step: 6, string: 4, fret: 7, role: 'root' },
          ],
        },
      ],
    },
    {
      number: 3,
      title: 'ESSENTIAL CHORDS',
      caption: 'Moveable grip shapes for an A7–D7–E7 blues:',
      boxes: [
        {
          label: 'A7 (Barre)',
          startFret: 5,
          fretCount: 4,
          type: 'chord',
          notes: [
            { finger: 1, string: 6, fret: 5, role: 'root' },
            { finger: 3, string: 5, fret: 7, role: 'tone' },
            { finger: 1, string: 4, fret: 5, role: 'tone' },
            { finger: 2, string: 3, fret: 6, role: 'tone' },
            { finger: 1, string: 2, fret: 5, role: 'tone' },
            { finger: 1, string: 1, fret: 5, role: 'root' },
          ],
        },
        {
          label: 'D7 (IV Grip)',
          startFret: 4,
          fretCount: 4,
          type: 'chord',
          mutedStrings: [6],
          notes: [
            { finger: 2, string: 5, fret: 5, role: 'root' },
            { finger: 1, string: 4, fret: 4, role: 'tone' },
            { finger: 3, string: 3, fret: 5, role: 'tone' },
            { finger: 2, string: 1, fret: 5, role: 'tone' },
          ],
        },
        {
          label: 'E7 (V Grip)',
          startFret: 5,
          fretCount: 4,
          type: 'chord',
          mutedStrings: [6],
          notes: [
            { finger: 2, string: 5, fret: 7, role: 'root' },
            { finger: 1, string: 4, fret: 6, role: 'tone' },
            { finger: 3, string: 3, fret: 7, role: 'tone' },
            { finger: 1, string: 2, fret: 5, role: 'tone' },
          ],
        },
      ],
    },
  ],
};

export const FRET_PATH_PRESETS: FretPathSheet[] = [
  E_BLUES_BOOGIE_PRESET,
  A_MINOR_PENTATONIC_PRESET,
];

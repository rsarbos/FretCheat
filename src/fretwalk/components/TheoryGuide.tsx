import React from 'react';
import { AudioPerformanceOptions, PLAY_PATTERN_LABELS } from '../engine/audio';
import {
  CHORD_FORMULAS,
  CagedSubMode,
  ChordQuality,
  ChordWalk,
  FLAT_KEYS,
  PROGRESSION_PRESETS,
  ProgressionPresetId,
  SCALE_DEFINITIONS,
  ScaleType,
  pcToName,
} from '../engine/music';

interface TheoryGuideProps {
  walk: ChordWalk;
  audioOptions: AudioPerformanceOptions;
}

interface ProgressionRecipe {
  label: string;
  romans: string;
  chords: string;
  tip: string;
}

function noteAt(rootPc: number, semitones: number, preferFlats: boolean): string {
  return pcToName((rootPc + semitones + 120) % 12, preferFlats);
}

function getScaleInsight(scaleType: ScaleType, rootPc: number, preferFlats: boolean): {
  headline: string;
  character: string;
  recipes: ProgressionRecipe[];
} {
  const n = (semi: number) => noteAt(rootPc, semi, preferFlats);

  switch (scaleType) {
    case 'major':
      return {
        headline: 'Bright, resolved, and foundational across pop, folk, and jazz',
        character:
          'Major (Ionian) centers around a strong pull from the V7 dominant and vii° leading tone back to the I tonic. Walking diatonically up one string set lets you hear how major and minor shapes alternate across whole and half steps.',
        recipes: [
          {
            label: 'Classic Jazz ii–V–I',
            romans: 'ii – V – I',
            chords: `${n(2)}m7 → ${n(7)}7 → ${n(0)}maj7`,
            tip: 'Use neighboring inversions so only one or two fingers shift between chords.',
          },
          {
            label: 'Pop & Folk Anthem',
            romans: 'I – V – vi – IV',
            chords: `${n(0)} → ${n(7)} → ${n(9)}m → ${n(5)}`,
            tip: 'Keep all four chords on one 3-string triad set for tight, studio-style comping.',
          },
          {
            label: 'Neo-Soul Ascending Walk',
            romans: 'IV – iii – ii – I',
            chords: `${n(5)}maj7 → ${n(4)}m7 → ${n(2)}m7 → ${n(0)}maj7`,
            tip: 'Slide smoothly down the same string set to create a cascading top-note melody.',
          },
        ],
      };

    case 'natural-minor':
      return {
        headline: 'Reflective, grounded, and expressive for indie, rock, and ballads',
        character:
          'Natural Minor (Aeolian) replaces the sharp leading tone with a warm bVII chord, giving progressions a smooth, cinematic flow rather than a stark classical resolution. The bVI and bVII chords create effortless lift into the i tonic.',
        recipes: [
          {
            label: 'Cinematic Minor Lift',
            romans: 'i – bVI – bIII – bVII',
            chords: `${n(0)}m → ${n(8)} → ${n(3)} → ${n(10)}`,
            tip: 'Spread triads make these four chords sound huge and atmospheric.',
          },
          {
            label: 'Lo-Fi Minor Loop',
            romans: 'i – iv – bVII – bIII',
            chords: `${n(0)}m7 → ${n(5)}m7 → ${n(10)}7 → ${n(3)}maj7`,
            tip: 'Try Fingerpicked Arpeggio at 76–88 BPM to let the minor 7th extensions breathe.',
          },
          {
            label: 'Andalusian / Rock Walkdown',
            romans: 'i – bVII – bVI – v',
            chords: `${n(0)}m → ${n(10)} → ${n(8)} → ${n(7)}m`,
            tip: 'Walk straight down the fretboard using parallel shapes on the D–G–B strings.',
          },
        ],
      };

    case 'dorian':
      return {
        headline: 'Cool, soulful minor with a bright raised 6th — a staple of funk, jazz, and R&B',
        character:
          'Dorian is a minor mode lifted by a natural 6th, which turns the iv chord into a bright major/dominant IV7. That single bright interval prevents minor grooves from feeling heavy and gives neo-soul and fusion vamps their signature bounce.',
        recipes: [
          {
            label: 'Classic Dorian Vamp',
            romans: 'i – IV',
            chords: `${n(0)}m7 → ${n(5)}7`,
            tip: 'Switch to Rhythmic Groove and alternate between these two adjacent neck positions.',
          },
          {
            label: 'So What / Soul Climb',
            romans: 'i – ii – bIII – IV',
            chords: `${n(0)}m7 → ${n(2)}m7 → ${n(3)}maj7 → ${n(5)}7`,
            tip: 'Glide straight up the first four chords of the walk, then drop back to the i.',
          },
          {
            label: 'Modal Turnaround',
            romans: 'i – bVII – IV – i',
            chords: `${n(0)}m7 → ${n(10)}maj7 → ${n(5)}7 → ${n(0)}m7`,
            tip: 'Highlight the natural 6th on top of the IV chord to lock in the Dorian color.',
          },
        ],
      };

    case 'mixolydian':
      return {
        headline: 'Warm, blues-inflected major with a relaxed bVII pull',
        character:
          'Mixolydian takes a bright major scale and lowers the 7th, making the tonic a dominant 7th chord (I7) and introducing a rock-solid bVII major chord a whole step below the root. It powers classic rock, funk, gospel, and jam-band grooves.',
        recipes: [
          {
            label: 'Classic Rock / Funk Jam',
            romans: 'I – bVII – IV – I',
            chords: `${n(0)} → ${n(10)} → ${n(5)} → ${n(0)}`,
            tip: 'Play close triads on the G–B–E strings with crisp rhythmic upstrokes.',
          },
          {
            label: 'Soulful Dominant Groove',
            romans: 'I7 – v7 – IVmaj7 – I7',
            chords: `${n(0)}7 → ${n(7)}m7 → ${n(5)}maj7 → ${n(0)}7`,
            tip: 'Drop-2 voicings on A–D–G–B keep the groove warm without muddying the bass.',
          },
          {
            label: 'Two-Chord Pedal Vamp',
            romans: 'I7 – ii7',
            chords: `${n(0)}7 → ${n(2)}m7`,
            tip: 'Slide up two frets from I7 to ii7 and back to create instant harmonic motion.',
          },
        ],
      };

    case 'lydian':
      return {
        headline: 'Floating, sunlit, and cinematic thanks to its raised #4 interval',
        character:
          'Lydian raises the 4th scale degree by a half step, creating a bright major II chord right next to the I tonic. Because there is no harsh avoid-note against the tonic major 7th, Lydian progressions feel weightless and expansive.',
        recipes: [
          {
            label: 'Widescreen Film Cadence',
            romans: 'I – II – I',
            chords: `${n(0)}maj7 → ${n(2)}7 → ${n(0)}maj7`,
            tip: 'Move smoothly between I and II with Slow Strum or Arpeggio to hear the #4 shimmer.',
          },
          {
            label: 'Dreamy Indie / Post-Rock',
            romans: 'I – V – II – iii',
            chords: `${n(0)} → ${n(7)} → ${n(2)} → ${n(4)}m`,
            tip: 'Spread triads open up the register and emphasize the airy top melody.',
          },
          {
            label: 'Modern Jazz Float',
            romans: 'Imaj7 – viim7 – Vmaj7 – Imaj7',
            chords: `${n(0)}maj7 → ${n(11)}m7 → ${n(7)}maj7 → ${n(0)}maj7`,
            tip: 'Keep the top voice ringing across changes for cohesive voice leading.',
          },
        ],
      };

    case 'harmonic-minor':
      return {
        headline: 'Dramatic, tense, and urgent with a strong V7 → i resolution',
        character:
          'Harmonic Minor raises the 7th degree of natural minor by a half step. That creates an unmistakable exotic augmented-2nd leap between b6 and 7, giving you a fiery V7 dominant and symmetrical vii°7 diminished chord that resolve powerfully to i.',
        recipes: [
          {
            label: 'Minor Jazz ii–V–i',
            romans: 'ii° – V7 – i',
            chords: `${n(2)}m7b5 → ${n(7)}7 → ${n(0)}m(maj7)`,
            tip: 'Notice how the guide tones step by a single fret into the tonic minor chord.',
          },
          {
            label: 'Flamenco / Dramatic Cycle',
            romans: 'i – bVI – iv – V',
            chords: `${n(0)}m → ${n(8)} → ${n(5)}m → ${n(7)}`,
            tip: 'Accent the V major chord with a crisp strum to build maximum tension before returning home.',
          },
          {
            label: 'Diminished Passing Walk',
            romans: 'i – vii°7 – i',
            chords: `${n(0)}m → ${n(11)}dim7 → ${n(0)}m`,
            tip: 'Every dim7 shape repeats every 3 frets — slide it up in minor thirds for instant drama.',
          },
        ],
      };
  }
}

function getChordInsight(quality: ChordQuality, rootPc: number, preferFlats: boolean): {
  headline: string;
  character: string;
  recipes: ProgressionRecipe[];
} {
  const n = (semi: number) => noteAt(rootPc, semi, preferFlats);

  switch (quality) {
    case 'maj7':
      return {
        headline: 'Lush, calm, and sunlit — the home sound of jazz, lo-fi, and neo-soul',
        character:
          'Adding the major 7th softens a plain major triad into a glowing, nostalgic color. Walking through its inversions lets you harmonize a melody while staying effortlessly on a single tonic or IV chord.',
        recipes: [
          {
            label: 'Jazz ii–V–I Resolution',
            romans: 'ii7 – V7 – Imaj7',
            chords: `${n(2)}m7 → ${n(7)}7 → ${n(0)}maj7`,
            tip: 'Land on any inversion of this walk as your lush final tonic chord.',
          },
          {
            label: 'Lo-Fi Two-Chord Drift',
            romans: 'Imaj7 – IVmaj7',
            chords: `${n(0)}maj7 → ${n(5)}maj7`,
            tip: 'Climb one inversion higher on each repeat to keep a simple loop evolving.',
          },
          {
            label: 'Bossa Nova Turnaround',
            romans: 'Imaj7 – vi7 – ii7 – V7',
            chords: `${n(0)}maj7 → ${n(9)}m7 → ${n(2)}m7 → ${n(7)}7`,
            tip: 'Use Rhythmic Groove at 96–112 BPM for a crisp syncopated comping feel.',
          },
        ],
      };

    case 'm7':
      return {
        headline: 'Smooth, warm, and versatile — the backbone of soul, R&B, and jazz',
        character:
          'A minor 7th blends a minor triad with its relative major triad inside the upper three notes. That built-in warmth makes it ideal for vamp grooves, ii chords in major keys, and relaxed minor tonics.',
        recipes: [
          {
            label: 'Neo-Soul Vamp',
            romans: 'i7 – IV7',
            chords: `${n(0)}m7 → ${n(5)}7`,
            tip: 'Walk between two neighboring inversions of this m7 before resolving to IV7.',
          },
          {
            label: 'Minor Key ii–V–i Setup',
            romans: 'ii7 – V7 – Imaj7',
            chords: `${n(0)}m7 → ${n(5)}7 → ${n(10)}maj7`,
            tip: 'Treat this m7 as the ii chord launching into a major key a whole step below.',
          },
          {
            label: 'Soulful Parallel Slide',
            romans: 'i7 – bVII7 – bVImaj7',
            chords: `${n(0)}m7 → ${n(10)}7 → ${n(8)}maj7`,
            tip: 'Use inversions to connect the highest string into a singable top line.',
          },
        ],
      };

    case '7':
      return {
        headline: 'Energetic, bluesy tension that loves to groove or resolve down a fifth',
        character:
          'The dominant 7th contains an internal tritone between the 3rd and b7th. That tension creates forward momentum — either pulling strongly toward a tonic chord a fifth below, or driving a gritty blues/funk vamp on its own.',
        recipes: [
          {
            label: 'Authentic V7 → I Resolution',
            romans: 'V7 – Imaj7',
            chords: `${n(0)}7 → ${n(5)}maj7`,
            tip: 'Climb up two inversions of this V7 chord to build anticipation right before resolving.',
          },
          {
            label: '12-Bar Blues Core',
            romans: 'I7 – IV7 – V7',
            chords: `${n(0)}7 → ${n(5)}7 → ${n(7)}7`,
            tip: 'Keep all three dominant chords on the middle A–D–G–B strings for punchy comping.',
          },
          {
            label: 'Backdoor Jazz Cadence',
            romans: 'bVII7 – Imaj7',
            chords: `${n(0)}7 → ${n(2)}maj7`,
            tip: 'Resolve this dominant up a whole step for a warm, unexpected neo-soul lift.',
          },
        ],
      };

    case 'm7b5':
      return {
        headline: 'Bittersweet, tense pivot chord — the signature gateway into minor keys',
        character:
          'Half-diminished (m7b5) combines a diminished triad with a minor 7th. Its dark, yearning pull is the textbook ii chord in a minor ii–V–i and works beautifully as a passing chord between major and minor chords.',
        recipes: [
          {
            label: 'Minor ii–V–i Cadence',
            romans: 'iiø7 – V7 – im7',
            chords: `${n(0)}m7b5 → ${n(5)}7 → ${n(10)}m7`,
            tip: 'This is the single most common home for m7b5 in jazz standards and ballads.',
          },
          {
            label: 'Chromatic Walk-Up',
            romans: 'IVmaj7 – #ivø7 – V7',
            chords: `${n(11)}maj7 → ${n(0)}m7b5 → ${n(1)}7`,
            tip: 'Slip this voicing between IV and V to add instant gospel/soul sophistication.',
          },
          {
            label: 'Rootless 9th Trick',
            romans: 'Upper structure of V9',
            chords: `${n(0)}m7b5 over ${n(8)} bass`,
            tip: 'Play any of these inversions over a bass note a major 3rd lower to sound an instant 9th chord.',
          },
        ],
      };

    case 'dim7':
      return {
        headline: 'Symmetrical, suspenseful connector that repeats every 3 frets',
        character:
          'Because a diminished 7th stacks pure minor thirds (3 semitones each), every single inversion has the exact same finger shape shifted up 3 frets. That makes it the fastest way to climb the fretboard with dramatic tension.',
        recipes: [
          {
            label: 'Chromatic Passing Lift',
            romans: 'I – #i°7 – ii7',
            chords: `${n(11)}maj7 → ${n(0)}dim7 → ${n(1)}m7`,
            tip: 'Drop this shape half a step below any minor chord to create effortless motion.',
          },
          {
            label: 'Dominant b9 Substitute',
            romans: 'vii°7 → i',
            chords: `${n(0)}dim7 → ${n(1)}m7`,
            tip: 'Slide up 3 frets on beats 1 and 2 before resolving up one fret to the minor tonic.',
          },
          {
            label: 'Gospel Walk-Up',
            romans: 'IV – #iv°7 – I/5',
            chords: `${n(11)} → ${n(0)}dim7 → ${n(1)}`,
            tip: 'Use Slow Strum or Arpeggio to highlight the crisp voice movement.',
          },
        ],
      };

    case '6':
    case 'm6':
      return {
        headline: 'Vintage, warm, and stable — classic swing, gypsy jazz, and bossa tonic',
        character:
          'Replacing the 7th with a natural 6th removes sharp dissonance against melody roots, creating an ultra-warm, grounded ending chord that still feels richer and more colorful than a plain triad.',
        recipes: [
          {
            label: 'Classic Swing Tonic',
            romans: 'ii7 – V7 – I6',
            chords:
              quality === '6'
                ? `${n(2)}m7 → ${n(7)}7 → ${n(0)}6`
                : `${n(2)}m7b5 → ${n(7)}7 → ${n(0)}m6`,
            tip: 'End progressions on a 6th chord when the melody sits on the root note.',
          },
          {
            label: '6th-to-Maj7 Movement',
            romans: 'I6 – Imaj7',
            chords:
              quality === '6'
                ? `${n(0)}6 → ${n(0)}maj7`
                : `${n(0)}m6 → ${n(0)}m7`,
            tip: 'Moving just one note from the 6th to the 7th creates gentle inner-voice motion.',
          },
          {
            label: 'Gypsy / Acoustic Vamp',
            romans: 'i6 – iv6 – V7',
            chords: `${n(0)}${quality} → ${n(5)}${quality} → ${n(7)}7`,
            tip: 'Try Rhythmic Groove for a crisp, percussive acoustic comping pulse.',
          },
        ],
      };

    case 'maj7#5':
      return {
        headline: 'Dreamy, mysterious, and modern — floating film-score and fusion color',
        character:
          'Raising the 5th inside a major 7th chord introduces an augmented triad over the root, blending lush stability with shimmering upward pull. It shines in Lydian Augmented melodies and dramatic transitions.',
        recipes: [
          {
            label: 'Line Cliché Lift',
            romans: 'Imaj7 – Imaj7#5 – I6',
            chords: `${n(0)}maj7 → ${n(0)}maj7#5 → ${n(0)}6`,
            tip: 'Keep the other three fingers steady while one voice climbs chromatically (5 → #5 → 6).',
          },
          {
            label: 'Modern Fusion Color',
            romans: 'bIIImaj7#5 – ii7 – Imaj7',
            chords: `${n(0)}maj7#5 → ${n(11)}m7 → ${n(9)}m(maj7)`,
            tip: 'Let the arpeggio ring slowly so the #5 and major 7th overtones bloom.',
          },
          {
            label: 'Floating Tonic Ending',
            romans: 'IVmaj7 – Imaj7#5',
            chords: `${n(5)}maj7 → ${n(0)}maj7#5`,
            tip: 'Use as an unexpected final chord to leave a song suspended in mid-air.',
          },
        ],
      };

    case 'maj':
      return {
        headline: 'Clear, punchy, and direct — the essential building block of guitar rhythm',
        character:
          'Just three notes (Root, Major 3rd, Perfect 5th) cut straight through a band mix without clutter. Walking through Root, 1st, and 2nd inversions lets you play rhythm parts anywhere on the neck without jumping back to open chords.',
        recipes: [
          {
            label: 'Three-Chord Classic',
            romans: 'I – IV – V',
            chords: `${n(0)} → ${n(5)} → ${n(7)}`,
            tip: 'Stay near the 5th–9th fret and connect each chord using its closest triad inversion.',
          },
          {
            label: 'Anthemic Four-Chord Loop',
            romans: 'I – V – vi – IV',
            chords: `${n(0)} → ${n(7)} → ${n(9)}m → ${n(5)}`,
            tip: 'Play the top 3 strings (G–B–E) in Close Triads for bright indie/pop sparkle.',
          },
          {
            label: 'Single-Chord Neck Melody',
            romans: 'Root → 1st Inv → 2nd Inv',
            chords: `${n(0)} (3 positions)`,
            tip: 'Walk up the inversions on a single chord bar to turn static rhythm into a hook.',
          },
        ],
      };

    case 'min':
      return {
        headline: 'Focused, emotional, and uncluttered — immediate minor clarity across the neck',
        character:
          'Lowering the 3rd by one fret shifts the triad from bright to expressive and grounded. Learning all three inversions on one string set unlocks effortless rhythm fills and melodic arpeggios in rock, folk, and R&B.',
        recipes: [
          {
            label: 'Modern Minor Progression',
            romans: 'i – bVI – bIII – bVII',
            chords: `${n(0)}m → ${n(8)} → ${n(3)} → ${n(10)}`,
            tip: 'Arpeggiate each triad slowly to hear the shifting top voice.',
          },
          {
            label: 'Emotional Acoustic Loop',
            romans: 'i – iv – v – i',
            chords: `${n(0)}m → ${n(5)}m → ${n(7)}m → ${n(0)}m`,
            tip: 'Switch to Spread Triads on A–D–B for wide, piano-like openness.',
          },
          {
            label: 'Relative Major Bridge',
            romans: 'i – bIII – IV – i',
            chords: `${n(0)}m → ${n(3)} → ${n(5)} → ${n(0)}m`,
            tip: 'Notice that this minor triad shares two identical notes with its relative major.',
          },
        ],
      };

    case 'dim':
      return {
        headline: 'Compact, edgy tension that resolves smoothly by a single half step',
        character:
          'With both a b3 and b5, the diminished triad creates tight instability. Rather than sitting on it for a full bar, guitarists slip it in for one or two beats to pull the ear irresistibly into the next chord.',
        recipes: [
          {
            label: 'Leading-Tone Pull',
            romans: 'vii° → I',
            chords: `${n(0)}dim → ${n(1)}`,
            tip: 'Move the bass up one fret to hear instant, clean resolution.',
          },
          {
            label: 'Minor Key Setup',
            romans: 'ii° – V – i',
            chords: `${n(0)}dim → ${n(5)} → ${n(10)}m`,
            tip: 'Use on beat 2 as a concise passing shape before landing on V.',
          },
          {
            label: 'Dominant Top-Half Trick',
            romans: '3–5–b7 of V7',
            chords: `${n(0)}dim over ${n(8)} bass`,
            tip: 'Playing this triad over a bass note a major 3rd lower gives a crisp rootless 7th chord.',
          },
        ],
      };

    case 'aug':
      return {
        headline: 'Symmetrical, rising lift — repeats identically every 4 frets up the neck',
        character:
          'Built from two stacked major thirds, the augmented triad has no fixed gravity — every inversion is the exact same shape 4 frets higher. It acts like a harmonic springboard pushing smoothly into the IV or vi chord.',
        recipes: [
          {
            label: 'Beatles / Soul Rising Cliché',
            romans: 'I – I+ – IV',
            chords: `${n(0)} → ${n(0)}aug → ${n(5)}`,
            tip: 'Raise just the 5th by one fret to launch seamlessly into the IV chord.',
          },
          {
            label: 'Turnaround Tension',
            romans: 'V – V+ – I',
            chords: `${n(0)} → ${n(0)}aug → ${n(5)}`,
            tip: 'Hit the augmented shape on the final beat of the bar for vintage pop drama.',
          },
          {
            label: 'Whole-Tone Glide',
            romans: 'Aug → Aug (+4fr)',
            chords: `${n(0)}aug → ${n(4)}aug → ${n(8)}aug`,
            tip: 'Walk up the inversions with Arpeggio mode for a classic dreamy film transition.',
          },
        ],
      };

    case 'sus2':
    case 'sus4':
      return {
        headline: 'Open, shimmering, and modern — neither major nor minor until it resolves',
        character:
          quality === 'sus2'
            ? 'Replacing the 3rd with a 2nd creates a bright, ringing chime favored in indie, ambient, and modern acoustic music. Because there is no 3rd, sus2 chords blend seamlessly over both major and minor contexts.'
            : 'Replacing the 3rd with a 4th creates gentle forward suspension that loves to settle down a half step to a major 3rd (or stay suspended for a spacious, modern pedal-tone sound).',
        recipes: [
          {
            label: 'Classic Suspension Resolution',
            romans: quality === 'sus4' ? 'Isus4 → I' : 'Isus2 → I',
            chords: `${n(0)}${quality} → ${n(0)}`,
            tip: 'Let the suspended shape ring on beat 1, then settle the moving note into the 3rd.',
          },
          {
            label: 'Ambient Acoustic Loop',
            romans: 'Isus – IV – Vsus – I',
            chords: `${n(0)}${quality} → ${n(5)} → ${n(7)}${quality} → ${n(0)}`,
            tip: 'Fingerpicked Arpeggio brings out the glassy ringing intervals between adjacent strings.',
          },
          {
            label: 'Open Folk / Rock Lift',
            romans: 'I – Isus4 – Isus2 – I',
            chords: `${n(0)} → ${n(0)}sus4 → ${n(0)}sus2 → ${n(0)}`,
            tip: 'Alternate sus4 and sus2 embellishments to add motion without changing chords.',
          },
        ],
      };

    default:
      return {
        headline: 'Rich minor-major tension with noir, film-score sophistication',
        character:
          'Combining a minor triad with a bright major 7th yields a dramatic, bittersweet sound heard in spy themes, jazz ballads, and chromatic minor line clichés.',
        recipes: [
          {
            label: 'Noir Line Cliché',
            romans: 'im – im(maj7) – im7 – im6',
            chords: `${n(0)}m → ${n(0)}m(maj7) → ${n(0)}m7 → ${n(0)}m6`,
            tip: 'Walk the 7th down one fret per chord while keeping the minor triad anchored.',
          },
          {
            label: 'Harmonic Minor Resolution',
            romans: 'iiø7 – V7 – im(maj7)',
            chords: `${n(2)}m7b5 → ${n(7)}7 → ${n(0)}m(maj7)`,
            tip: 'Arpeggiate slowly at the end of a minor tune for an unforgettable final chord.',
          },
          {
            label: 'Dramatic Vamp',
            romans: 'im(maj7) – bVImaj7',
            chords: `${n(0)}m(maj7) → ${n(8)}maj7`,
            tip: 'Let the shared top notes ring across the chord change.',
          },
        ],
      };
  }
}

function getProgressionInsight(
  progressionId: ProgressionPresetId,
  rootPc: number,
  preferFlats: boolean,
): {
  headline: string;
  character: string;
  recipes: ProgressionRecipe[];
} {
  const n = (semi: number) => noteAt(rootPc, semi, preferFlats);

  switch (progressionId) {
    case 'ii-V-I':
      return {
        headline: 'Effortless guide-tone resolution — common tones stay anchored while 3rds and 7ths glide by a fret',
        character:
          'In a voice-led ii7 → V7 → Imaj7, the 7th of ii7 drops one fret into the 3rd of V7, and the 7th of V7 drops one fret into the 3rd of Imaj7 while shared tones stay pinned. Watch the dashed anchor rings on the fretboard to see how little your hand actually needs to move.',
        recipes: [
          {
            label: 'Standard ii–V–I Loop',
            romans: 'ii7 – V7 – Imaj7',
            chords: `${n(2)}m7 → ${n(7)}7 → ${n(0)}maj7`,
            tip: 'Leave Voice-Leading Trails on and watch which fingers stay completely still between chords.',
          },
          {
            label: 'Extended Turnaround Ending',
            romans: 'ii7 – V7 – Imaj7 – VI7',
            chords: `${n(2)}m7 → ${n(7)}7 → ${n(0)}maj7 → ${n(9)}7`,
            tip: 'Use VI7 on the last beat to pull smoothly right back into the ii7 chord.',
          },
          {
            label: 'Tritone Substitute Variation',
            romans: 'ii7 – bII7 – Imaj7',
            chords: `${n(2)}m7 → ${n(1)}7 → ${n(0)}maj7`,
            tip: 'Swap V7 for a dominant a half-step above I to turn every voice into a smooth chromatic slide.',
          },
        ],
      };

    case 'minor-ii-V-i':
      return {
        headline: 'Dark, expressive minor tension resolving cleanly into a grounded minor tonic',
        character:
          'The half-diminished iiø7 shares its b5 and b7 directly with V7b9, creating a magnetic half-step pull into im7. Closest-voice movement keeps your hand locked in one 4-fret zone so ballads and bossa tunes sound connected instead of jumpy.',
        recipes: [
          {
            label: 'Minor Jazz Cadence',
            romans: 'iiø7 – V7 – im7',
            chords: `${n(2)}m7b5 → ${n(7)}7 → ${n(0)}m7`,
            tip: 'Switch to Fingerpicked Arpeggio to hear the b5 of iiø7 melt directly into the 3rd of V7.',
          },
          {
            label: 'Autumn Leaves Full Cycle',
            romans: 'iv7 – bVII7 – bIIImaj7 – bVImaj7 – iiø7 – V7 – im7',
            chords: `${n(5)}m7 → ${n(10)}7 → ${n(3)}maj7 → ${n(8)}maj7 → ${n(2)}m7b5 → ${n(7)}7 → ${n(0)}m7`,
            tip: 'Pair this minor ii–V–i directly after a major ii–V–I in the relative major key.',
          },
          {
            label: 'Harmonic Minor Finale',
            romans: 'iiø7 – V7 – im6',
            chords: `${n(2)}m7b5 → ${n(7)}7 → ${n(0)}m6`,
            tip: 'Resolve to a minor 6th voicing when you want a vintage acoustic or gypsy-jazz finish.',
          },
        ],
      };

    case 'turnaround':
      return {
        headline: 'The circular engine of jazz, soul, and pop — endless forward motion in one neck zone',
        character:
          'A I–vi–ii–V turnaround cycles through four chords sharing two or three tones per change. Because Imaj7 and vi7 share three identical notes, only a single finger needs to move on the first change, setting up a silky chain into ii7 and V7.',
        recipes: [
          {
            label: 'Classic Rhythm Changes',
            romans: 'Imaj7 – vi7 – ii7 – V7',
            chords: `${n(0)}maj7 → ${n(9)}m7 → ${n(2)}m7 → ${n(7)}7`,
            tip: 'Turn on Rhythmic Groove at 104–120 BPM to turn this cycle into an instant comping vamp.',
          },
          {
            label: 'Dominant Chain Variation',
            romans: 'Imaj7 – VI7 – II7 – V7',
            chords: `${n(0)}maj7 → ${n(9)}7 → ${n(2)}7 → ${n(7)}7`,
            tip: 'Raise the 3rd on vi and ii by one fret to add bright vintage swing tension.',
          },
          {
            label: 'Two-Zone Neck Climb',
            romans: 'Low Zone → Upper Zone',
            chords: `${n(0)}maj7 → ${n(9)}m7 → ${n(2)}m7 → ${n(7)}7 (×2)`,
            tip: 'Check Add Second Neck Zone to play the turnaround low, then lift into the upper register.',
          },
        ],
      };

    case 'backdoor':
      return {
        headline: 'Warm, neo-soul and gospel resolution from the parallel minor back to a bright major tonic',
        character:
          'Instead of resolving from V7, the Backdoor cadence borrows iv7 and bVII7 from natural minor and glides up a whole step into Imaj7. Keeping the common tones anchored makes that unexpected modal shift sound lush and effortless.',
        recipes: [
          {
            label: 'Neo-Soul Backdoor',
            romans: 'iv7 – bVII7 – Imaj7',
            chords: `${n(5)}m7 → ${n(10)}7 → ${n(0)}maj7`,
            tip: 'Notice how the 7th of iv7 steps smoothly into the 3rd of bVII7 before lifting into Imaj7.',
          },
          {
            label: 'Beatles / Pop Borrowed IV',
            romans: 'IVmaj7 – iv7 – Imaj7',
            chords: `${n(5)}maj7 → ${n(5)}m7 → ${n(0)}maj7`,
            tip: 'Drop the 3rd of IV by one fret to create a classic bittersweet major-to-minor sigh.',
          },
          {
            label: 'Soul Ballad Loop',
            romans: 'Imaj7 – IVmaj7 – iv7 – bVII7',
            chords: `${n(0)}maj7 → ${n(5)}maj7 → ${n(5)}m7 → ${n(10)}7`,
            tip: 'Play with Slow Strum at 74–86 BPM to let the modal color bloom.',
          },
        ],
      };

    case 'modal-shift':
      return {
        headline: 'Cinematic modal interchange — borrowing dark bVI and iv colors without losing smoothness',
        character:
          'Blending the bright Imaj7 home chord with borrowed parallel-minor chords (iv7, bVImaj7, bVII7) unlocks widescreen indie, film-score, and modern R&B harmony. Voice-leading locks shared notes so bold key-color shifts feel completely seamless.',
        recipes: [
          {
            label: 'Widescreen Modal Shift',
            romans: 'Imaj7 – iv7 – bVImaj7 – bVII7',
            chords: `${n(0)}maj7 → ${n(5)}m7 → ${n(8)}maj7 → ${n(10)}7`,
            tip: 'Track the single-fret semitone glides marked on the trails as major shifts to borrowed minor.',
          },
          {
            label: 'Dream-Pop Lift',
            romans: 'I – bVI – bVII – I',
            chords: `${n(0)} → ${n(8)} → ${n(10)} → ${n(0)}`,
            tip: 'Switch Voice-Leading Spread to Spread Triads for wide, shimmering ambient chords.',
          },
          {
            label: 'Modern R&B Pivot',
            romans: 'Imaj7 – bVImaj7 – ii7 – V7',
            chords: `${n(0)}maj7 → ${n(8)}maj7 → ${n(2)}m7 → ${n(7)}7`,
            tip: 'Keep the top voice singing smoothly across the bVImaj7 shift.',
          },
        ],
      };

    case 'andalusian':
      return {
        headline: 'Timeless descending minor cycle — strong step-down motion powering rock, flamenco, and soul',
        character:
          'Walking down im7 → bVII7 → bVImaj7 → V7 pairs a smooth bass descent with tight upper voice leading. Even on a fixed 3- or 4-string set, closest-voice pairing reveals how cleanly each guide tone steps downward into the V7 turnaround.',
        recipes: [
          {
            label: 'Classic Minor Walkdown',
            romans: 'im7 – bVII7 – bVImaj7 – V7',
            chords: `${n(0)}m7 → ${n(10)}7 → ${n(8)}maj7 → ${n(7)}7`,
            tip: 'Use Rhythmic Groove with Beat Pulse on to feel the syncopated push into V7.',
          },
          {
            label: 'Acoustic / Rock Triads',
            romans: 'i – bVII – bVI – V',
            chords: `${n(0)}m → ${n(10)} → ${n(8)} → ${n(7)}`,
            tip: 'Switch to Close Triads on D–G–B for crisp, punchy rhythm guitar parts.',
          },
          {
            label: 'Flamenco Phrygian Tension',
            romans: 'im7 – bVII7 – bVImaj7 – V7(b9)',
            chords: `${n(0)}m7 → ${n(10)}7 → ${n(8)}maj7 → ${n(7)}7`,
            tip: 'Pause slightly on the V7 chord before looping back to im7 for dramatic lift.',
          },
        ],
      };
  }
}

function getCagedInsight(
  subMode: CagedSubMode,
  rootPc: number,
  preferFlats: boolean,
  scaleType?: ScaleType,
): {
  headline: string;
  character: string;
  recipes: ProgressionRecipe[];
} {
  const n = (semi: number) => noteAt(rootPc, semi, preferFlats);

  switch (subMode) {
    case 'caged-major':
      return {
        headline: 'Five interlocking movable chord shapes mapping the entire neck from nut to fret 15+',
        character:
          'Every major chord repeats across the guitar in the exact cyclic order C → A → G → E → D. Each adjacent pair shares root notes on the exact same fret — so once you see how the C shape links into the A shape, you can play any major chord anywhere on the fretboard.',
        recipes: [
          {
            label: 'CAGED Root-Link Drill',
            romans: 'C → A → G → E → D',
            chords: `${n(0)} across all 5 forms`,
            tip: 'Watch the solid Root dots stay anchored between C→A (A string), G→E (low E), and E→D.',
          },
          {
            label: 'Single-Position I–IV–V',
            romans: 'I (E Form) – IV (A Form) – V (A Form +2fr)',
            chords: `${n(0)} → ${n(5)} → ${n(7)}`,
            tip: 'Combine an E-shape tonic with an A-shape IV chord at the exact same fret to play without jumping.',
          },
          {
            label: 'Double-Stop Rhythm Fills',
            romans: 'Top 3 strings of each CAGED shape',
            chords: `${n(0)} (G–B–E triad fragments)`,
            tip: 'Extract the top three strings of any CAGED shape for Hendrix- or Soul-style chord fills.',
          },
        ],
      };

    case 'caged-minor':
      return {
        headline: 'Five connected minor forms unlocking full-neck rhythm and melodic minor fills',
        character:
          'Lowering the 3rd by one fret inside each CAGED shape gives you Cm → Am → Gm → Em → Dm across the entire fretboard. Notice how the solid Root landmarks stay in the exact same frets as CAGED Major — only the b3 color tone shifts down.',
        recipes: [
          {
            label: 'Minor CAGED Full-Neck Sweep',
            romans: 'Cm → Am → Gm → Em → Dm',
            chords: `${n(0)}m across all 5 forms`,
            tip: 'Use Fingerpicked Arpeggio to hear every string ring clearly across the 5- and 6-string forms.',
          },
          {
            label: 'Locked-Zone i–iv–v',
            romans: 'i (Em Form) – iv (Am Form) – v (Am +2fr)',
            chords: `${n(0)}m → ${n(5)}m → ${n(7)}m`,
            tip: 'Stack the Em and Am forms at the same fret for effortless minor songwriting.',
          },
          {
            label: 'Relative Major Pairing',
            romans: 'i (Em Form) ↔ bIII (G Form)',
            chords: `${n(0)}m ↔ ${n(3)}`,
            tip: 'The Em minor shape shares almost the entire fingerprint of its relative major G shape.',
          },
        ],
      };

    case 'pentatonic-minor':
      return {
        headline: 'Five interlocking 2-note-per-string boxes connecting every soloing zone from nut to fret 15+',
        character:
          'Minor Pentatonic (R–b3–4–5–b7) splits cleanly into five connected boxes where the top fret of Box N becomes the bottom fret of Box N+1 on every single string. Watching the boxes glide upward trains your eye to slide horizontally between positions instead of getting trapped in Box 1.',
        recipes: [
          {
            label: 'Horizontal Slide Connector',
            romans: 'Box 1 → Box 2 → Box 3',
            chords: `${n(0)}m Pentatonic (${n(0)}–${n(3)}–${n(5)}–${n(7)}–${n(10)})`,
            tip: 'Slide up on the G string from Box 1 into Box 2, then resolve onto the solid Root dot on the B string.',
          },
          {
            label: 'Blues & Rock Backing Vamp',
            romans: 'i7 – IV7 – V7',
            chords: `${n(0)}m7 → ${n(5)}7 → ${n(7)}7`,
            tip: 'Target the solid Root dots on beat 1 of each bar while weaving through boxes 1, 2, and 4.',
          },
          {
            label: 'CAGED Chord-Under-Box Anchor',
            romans: 'Em / Dm / Cm / Am / Gm Forms',
            chords: `${n(0)}m chord inside each box`,
            tip: 'Toggle Intervals mode to spot the R, b3, and 5 triad tones hiding inside every pentatonic box.',
          },
        ],
      };

    case 'pentatonic-major':
      return {
        headline: 'Warm, vocal, and melodic — five connected boxes for country, soul, pop, and classic rock leads',
        character:
          'Major Pentatonic (R–2–3–5–6) removes half-step tension notes so every single tone sounds lyrical over major progressions. Its five 2-note-per-string boxes interlock identically to minor pentatonic, anchored directly over your CAGED major chord shapes.',
        recipes: [
          {
            label: 'Soulful Major Lead Connection',
            romans: 'E Form → D Form → C Form → A Form → G Form',
            chords: `${n(0)} Pentatonic (${n(0)}–${n(2)}–${n(4)}–${n(7)}–${n(9)})`,
            tip: 'Let the 6th and 2nd slide smoothly into the Root and Major 3rd for instant vocal phrasing.',
          },
          {
            label: 'Classic Major Vamp',
            romans: 'I – IV – V – I',
            chords: `${n(0)} → ${n(5)} → ${n(7)} → ${n(0)}`,
            tip: 'Play each box sequentially at 80–96 BPM to internalize the sound of the 3rd and 6th in every zone.',
          },
          {
            label: 'Relative Minor Crossover',
            romans: 'I Maj Pent. = vi Min Pent.',
            chords: `${n(0)} Major Pent. = ${n(9)}m Pent.`,
            tip: 'Notice that every box shares the exact same 5 notes as the relative minor key three frets lower.',
          },
        ],
      };

    case 'caged-modes': {
      const sDef = SCALE_DEFINITIONS[scaleType ?? 'major'];
      return {
        headline: `All five CAGED fretboard positions for ${sDef.name} — seamless modal navigation up the neck`,
        character: `Mapping ${sDef.name} (${sDef.degreeRoles.join('–')}) directly onto the 5 CAGED forms (C, A, G, E, D) gives you zero-stretch, four-fret hand windows from open position past the 12th fret. Switch the label toggle to Intervals to see where the defining modal color tones sit in each form.`,
        recipes: [
          {
            label: 'Modal Color-Tone Targeting',
            romans: sDef.degreeRoles.join(' · '),
            chords: `${n(0)} ${sDef.shortName} across C–A–G–E–D`,
            tip: 'Listen for each box’s ascending melodic run and emphasize the Root plus the mode’s signature degree.',
          },
          {
            label: 'Two-Chord Modal Drone',
            romans: `${sDef.romans[0]} – ${sDef.romans[1]} – ${sDef.romans[3]}`,
            chords: `${n(0)} modal vamp`,
            tip: 'Practice connecting adjacent forms (e.g. G Form → E Form) without breaking your eighth-note phrasing.',
          },
          {
            label: 'Full-Neck Octave Cycle',
            romans: 'Pos 1 → Pos 5 → Pos 1 (8va)',
            chords: `Nut to 15th+ fret`,
            tip: 'Keep Include Octave Up enabled so you visually bridge the 12th-fret double-inlay landmark.',
          },
        ],
      };
    }

    case 'caged-arpeggio':
      return {
        headline: 'Five connected 6-string chord-tone arpeggio maps — outline any harmony cleanly across the neck',
        character:
          'Unlike full 7-note scales, CAGED Arpeggio Boxes isolate strictly the chord tones inside every C–A–G–E–D position. Practicing these five connected shapes trains your solos to land dead-center on the 3rd and 7th guide tones no matter where your hand is on the neck.',
        recipes: [
          {
            label: 'Guide-Tone Soloing Drill',
            romans: 'C → A → G → E → D Arpeggio Forms',
            chords: `Chord tones across all 6 strings`,
            tip: 'Watch each note light up one by one during playback and sing the intervals (R, 3, 5, 7) aloud.',
          },
          {
            label: 'Arpeggio-to-Scale Blend',
            romans: 'Arpeggio Core + Pentatonic Passing',
            chords: `${n(0)} arpeggio skeleton`,
            tip: 'Start phrases on an arpeggio chord tone from this box, then connect between notes using scale steps.',
          },
          {
            label: 'Chord-Change Targeting',
            romans: 'Stay in one CAGED zone across changes',
            chords: `${n(0)} → ${n(5)} → ${n(7)}`,
            tip: 'Pick one fret zone (e.g. frets 5–9) and switch roots to see how every chord’s arpeggio overlaps.',
          },
        ],
      };
  }
}

function getVoicingCraftTip(walk: ChordWalk): string {
  if (walk.category === 'caged') {
    if (walk.isBoxWalk) {
      return `Each box spans a compact 4-to-5-fret hand zone across all 6 strings so you can stay relaxed with one finger per fret. Watch the solid Root dots anchor each CAGED form as the box glides up past the 12th fret.`;
    }
    return `Each CAGED chord shape links directly into the next along shared root frets (C→A→G→E→D). Watch the dashed anchor rings during glides to spot which fingers stay stationary while the rest of the shape shifts.`;
  }
  if (walk.category === 'progression') {
    return `Closest-voice leading locks every shared common tone in place on ${walk.groupDisplay} while moving only the changing guide tones by 1–2 frets. Keep Voice-Leading Trails enabled to see the exact ±1 and ±2 fret slides.`;
  }

  switch (walk.voicingType) {
    case 'drop2':
      return `Drop-2 puts all four notes on adjacent strings (${walk.groupDisplay}), making it easy to strum cleanly with a pick or fingers. Track the solid Root dot as your landmark and listen to the top string as a built-in melody line.`;
    case 'drop3':
      return `Drop-3 skips one string between the bass and upper triad (${walk.groupDisplay}), creating deep, piano-like separation. Use hybrid picking (pick on bass + fingers on top three) or gently mute the skipped string with your bass finger.`;
    case 'triad-close':
      return `Close Triads sit tightly across three adjacent strings (${walk.groupDisplay}) with minimal finger stretch. Mute the unused outer strings lightly with your fretting hand so you can strum confidently in a band mix.`;
    case 'triad-spread':
      return `Spread Triads raise the middle note an octave across a skipped string (${walk.groupDisplay}), producing wide, harp-like resonance. Pluck the three active strings directly with thumb, index, and middle fingers for crystal-clear separation.`;
  }
}

function getPatternCraftTip(walk: ChordWalk, audioOptions: AudioPerformanceOptions): string {
  const pulseNote = audioOptions.clickEnabled
    ? ' With the beat pulse on, lock your downstrokes onto Beat 1 and feel the softer click anchor Beat 2.'
    : ' Toggle Beat Pulse on whenever you want a subtle 2-beat reference while practicing.';

  if (walk.isBoxWalk) {
    return `Scale and Arpeggio boxes automatically play melodically from the lowest note to the highest note so every pitch lights up and rings cleanly before gliding to the next fretboard position. Switch to Groove to add a subtle beat-2 rhythmic pulse underneath the run.${pulseNote}`;
  }

  if (audioOptions.pattern === 'slow-strum') {
    return `Slow Strum rolls gently across the strings so you can hear every interval blend. Practice letting each shape ring cleanly until the very moment you glide to the next position.${pulseNote}`;
  }
  if (audioOptions.pattern === 'arpeggio') {
    return `Fingerpicked Arpeggio separates each chord tone one by one — watch the halo, string shimmer, and chord-box highlight to connect each finger with its exact pitch. Great for ballads, intros, and ear training.${pulseNote}`;
  }
  return `Rhythmic Groove pairs a confident Beat 1 down-strum with a light syncopated brush, a Beat 2 palm tap, and an upbeat upstroke on the "&" of 2 — ideal for turning any walk into an instant funk, soul, or indie loop.${pulseNote}`;
}

export const TheoryGuide: React.FC<TheoryGuideProps> = ({ walk, audioOptions }) => {
  const preferFlats = FLAT_KEYS.has(walk.rootPc) || walk.root.includes('b') || walk.root === 'F';
  const isDiatonic = walk.category === 'diatonic' && walk.scaleType;
  const isProgression = walk.category === 'progression' && walk.progressionId;
  const isCaged = walk.category === 'caged' && walk.cagedSubMode;

  const insight = isProgression
    ? getProgressionInsight(walk.progressionId!, walk.rootPc, preferFlats)
    : isCaged
      ? getCagedInsight(walk.cagedSubMode!, walk.rootPc, preferFlats, walk.scaleType)
      : isDiatonic
        ? getScaleInsight(walk.scaleType!, walk.rootPc, preferFlats)
        : getChordInsight(walk.quality, walk.rootPc, preferFlats);

  const formula = CHORD_FORMULAS[walk.quality];
  const scaleDef = isDiatonic || (isCaged && walk.scaleType) ? SCALE_DEFINITIONS[walk.scaleType!] : null;
  const progDef = isProgression ? PROGRESSION_PRESETS[walk.progressionId!] : null;

  return (
    <section id="theory" className="py-16 border-t border-zinc-200 scroll-mt-20">
      {/* Dynamic Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-8 border-b border-zinc-200">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-zinc-500">
            <span>Dynamic Playing Guide</span>
            <span aria-hidden="true">·</span>
            <span>{walk.chordName}</span>
            <span aria-hidden="true">·</span>
            <span>{walk.voicingLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{walk.isBoxWalk ? 'Melodic Run' : PLAY_PATTERN_LABELS[audioOptions.pattern]}</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 text-balance">
            How to Use {walk.chordName} ({walk.voicingLabel}) in Real Music
          </h2>
          <p className="text-sm text-zinc-500 leading-relaxed">{insight.headline}.</p>
        </div>

        <div className="text-xs font-mono text-zinc-600 shrink-0">
          {progDef ? (
            <span>Cycle: {progDef.romansSummary}</span>
          ) : scaleDef ? (
            <span>Degrees: {scaleDef.romans.join(' · ')}</span>
          ) : isCaged ? (
            <span>Forms: C · A · G · E · D</span>
          ) : (
            <span>
              Formula: {formula.roles.join('–')} ({formula.intervals.join('–')})
            </span>
          )}
        </div>
      </div>

      {/* Three-Column Practical Guide */}
      <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Column 1: Harmonic Sound & Fretboard Mechanics */}
        <div className="lg:col-span-4 space-y-6">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-zinc-950">01. Musical Character</h3>
            <p className="text-sm text-zinc-600 leading-relaxed">{insight.character}</p>
          </div>

          <div className="pt-5 border-t border-zinc-200 space-y-2">
            <h3 className="text-sm font-semibold text-zinc-950">
              02. Fretboard Craft ({walk.voicingLabel})
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              {getVoicingCraftTip(walk)}
            </p>
          </div>

          <div className="pt-5 border-t border-zinc-200 space-y-2">
            <h3 className="text-sm font-semibold text-zinc-950">
              03. Right-Hand Feel ({walk.isBoxWalk ? 'Melodic Run' : PLAY_PATTERN_LABELS[audioOptions.pattern]})
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed">
              {getPatternCraftTip(walk, audioOptions)}
            </p>
          </div>
        </div>

        {/* Column 2 & 3: Ready-to-Play Real-Song Progressions / Drills transposed to the active key */}
        <div className="lg:col-span-8 lg:border-l lg:border-zinc-200 lg:pl-10 space-y-5">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="text-sm font-semibold text-zinc-950">
              04. {isCaged ? `Practice & Musical Applications (Key of ${walk.root})` : `Try It in Real Progressions (Key of ${walk.root})`}
            </h3>
            <span className="text-xs text-zinc-500">
              Auto-transposed to your active root
            </span>
          </div>

          <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
            {insight.recipes.map((recipe) => (
              <div
                key={recipe.label}
                className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
              >
                <div className="sm:col-span-4 space-y-1">
                  <div className="text-sm font-semibold text-zinc-950">{recipe.label}</div>
                  <div className="text-xs font-mono text-zinc-500">{recipe.romans}</div>
                </div>
                <div className="sm:col-span-8 space-y-1.5">
                  <div className="text-sm font-mono font-semibold text-zinc-950 tracking-tight">
                    {recipe.chords}
                  </div>
                  <p className="text-xs text-zinc-500 leading-relaxed">{recipe.tip}</p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-zinc-500 leading-relaxed">
            Practice tip: Keep solid dots (Roots) in sight as visual anchors and switch the canvas
            label mode to <span className="font-medium text-zinc-900">Intervals</span> to memorize
            how the 3rd and 7th guide tones move across shapes and positions.
          </p>
        </div>
      </div>
    </section>
  );
};

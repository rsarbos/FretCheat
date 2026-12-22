import { HarmonicFamily, YouTubeSongAnalysis } from '../engine/youtubeSongSheet';

export interface SimilarSong {
  id: string;
  title: string;
  artist: string;
  key: string;
  bpm: number;
  groove: string;
  family: HarmonicFamily;
  progression: string[];
  sharedElement: string;
}

export const STRUCTURAL_SONG_CATALOG: SimilarSong[] = [
  {
    id: 'pride-and-joy',
    title: 'Pride and Joy',
    artist: 'Stevie Ray Vaughan',
    key: 'E',
    bpm: 114,
    groove: 'Texas shuffle',
    family: '12-bar-blues',
    progression: ['E7', 'A7', 'E7', 'B7', 'A7', 'E7', 'B7'],
    sharedElement: '12-bar I–IV–V blues with shuffle feel and a dominant turnaround.',
  },
  {
    id: 'sweet-home-chicago',
    title: 'Sweet Home Chicago',
    artist: 'Robert Johnson',
    key: 'E',
    bpm: 104,
    groove: 'Shuffle blues',
    family: '12-bar-blues',
    progression: ['E7', 'E7', 'A7', 'E7', 'B7', 'A7', 'E7', 'B7'],
    sharedElement: 'Classic I–IV–V 12-bar form; compare the IV and V chord-tone targets.',
  },
  {
    id: 'before-you-accuse-me',
    title: 'Before You Accuse Me',
    artist: 'Bo Diddley',
    key: 'E',
    bpm: 112,
    groove: 'Shuffle blues',
    family: '12-bar-blues',
    progression: ['E7', 'A7', 'E7', 'B7', 'A7', 'E7'],
    sharedElement: 'The same 12-bar I–IV–V cycle, with dominant-seventh triad color.',
  },
  {
    id: 'rock-me-baby',
    title: 'Rock Me Baby',
    artist: 'B.B. King',
    key: 'A',
    bpm: 82,
    groove: 'Slow blues shuffle',
    family: '12-bar-blues',
    progression: ['A7', 'D7', 'A7', 'E7', 'D7', 'A7'],
    sharedElement: '12-bar I–IV–V blues in a slower shuffle pocket; same movable inversions.',
  },
  {
    id: 'mary-had-a-little-lamb',
    title: 'Mary Had a Little Lamb',
    artist: 'Stevie Ray Vaughan',
    key: 'E',
    bpm: 124,
    groove: 'Texas shuffle',
    family: '12-bar-blues',
    progression: ['E7', 'A7', 'E7', 'B7', 'A7', 'E7'],
    sharedElement: 'Up-tempo 12-bar shuffle; practice the same I–IV–V triads at higher energy.',
  },
  {
    id: 'with-or-without-you',
    title: 'With or Without You',
    artist: 'U2',
    key: 'D',
    bpm: 110,
    groove: 'Steady eighth-note pulse',
    family: 'pop-1-5-6-4',
    progression: ['D', 'A', 'Bm', 'G'],
    sharedElement: 'Repeating I–V–vi–IV loop; the same four chord functions cycle throughout.',
  },
  {
    id: 'let-it-be',
    title: 'Let It Be',
    artist: 'The Beatles',
    key: 'C',
    bpm: 72,
    groove: 'Ballad',
    family: 'pop-1-5-6-4',
    progression: ['C', 'G', 'Am', 'F'],
    sharedElement: 'I–V–vi–IV family; follow the shared voice-leading between adjacent triads.',
  },
  {
    id: 'no-woman-no-cry',
    title: 'No Woman, No Cry',
    artist: 'Bob Marley & The Wailers',
    key: 'C',
    bpm: 78,
    groove: 'One-drop reggae',
    family: 'pop-1-5-6-4',
    progression: ['C', 'G', 'Am', 'F'],
    sharedElement: 'Same I–V–vi–IV harmonic loop over a different rhythmic subdivision.',
  },
  {
    id: 'autumn-leaves',
    title: 'Autumn Leaves',
    artist: 'Joseph Kosma',
    key: 'G',
    bpm: 112,
    groove: 'Swing',
    family: 'jazz-turnaround',
    progression: ['Am7', 'D7', 'Gmaj7', 'Cmaj7', 'F#m7b5', 'B7', 'Em'],
    sharedElement: 'Alternating ii–V–I resolutions; compare guide-tone movement and triad inversions.',
  },
  {
    id: 'blue-bossa',
    title: 'Blue Bossa',
    artist: 'Kenny Dorham',
    key: 'C',
    bpm: 126,
    groove: 'Bossa nova',
    family: 'jazz-turnaround',
    progression: ['Cm7', 'Fm7', 'Dm7b5', 'G7'],
    sharedElement: 'Minor ii–V resolution; map each chord’s guide tones in one compact neck zone.',
  },
  {
    id: 'all-the-things-you-are',
    title: 'All the Things You Are',
    artist: 'Jerome Kern',
    key: 'Ab',
    bpm: 132,
    groove: 'Swing',
    family: 'jazz-turnaround',
    progression: ['Fm7', 'Bbm7', 'Eb7', 'Abmaj7', 'Dbmaj7', 'Dm7b5', 'G7', 'Cmaj7'],
    sharedElement: 'Long-range ii–V–I motion through related keys; compare compact triad voice-leading.',
  },
  {
    id: 'there-will-never-be-another-you',
    title: 'There Will Never Be Another You',
    artist: 'Harry Warren',
    key: 'Eb',
    bpm: 140,
    groove: 'Swing',
    family: 'jazz-turnaround',
    progression: ['Ebmaj7', 'Cm7', 'Fm7', 'Bb7', 'Gm7', 'C7', 'Fm7', 'Bb7'],
    sharedElement: 'Major-key ii–V links and turnaround cadence, ideal for practicing guide-tone shifts.',
  },
  {
    id: 'zombie',
    title: 'Zombie',
    artist: 'The Cranberries',
    key: 'Em',
    bpm: 84,
    groove: 'Driving rock',
    family: 'minor-1-6-3-7',
    progression: ['Em', 'C', 'G', 'D'],
    sharedElement: 'Repeating minor i–VI–III–VII loop with a four-chord pedal-like cycle.',
  },
  {
    id: 'californication',
    title: 'Californication',
    artist: 'Red Hot Chili Peppers',
    key: 'Am',
    bpm: 96,
    groove: 'Laid-back rock',
    family: 'minor-1-6-3-7',
    progression: ['Am', 'F', 'C', 'G'],
    sharedElement: 'Same minor i–VI–III–VII chord-function loop; compare string-set triad shapes.',
  },
  {
    id: 'house-of-the-rising-sun',
    title: 'The House of the Rising Sun',
    artist: 'The Animals',
    key: 'Am',
    bpm: 80,
    groove: 'Arpeggiated folk rock',
    family: 'minor-1-6-3-7',
    progression: ['Am', 'C', 'D', 'F', 'Am', 'E'],
    sharedElement: 'Minor tonic with descending/ascending triad movement and a strong V7 return.',
  },
];

function grooveMatches(a: string, b: string): boolean {
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const left = normalize(a);
  const right = normalize(b);
  if (!left || !right) return false;
  return left.split(' ').some((word) => word.length > 3 && right.includes(word));
}

export function getSimilarSongs(analysis: YouTubeSongAnalysis, limit = 4): SimilarSong[] {
  const targetFamily =
    analysis.family === 'other'
      ? /blues|shuffle/i.test(`${analysis.feel} ${analysis.progression}`)
        ? '12-bar-blues'
        : /swing|jazz|ii.?v/i.test(`${analysis.feel} ${analysis.progression}`)
          ? 'jazz-turnaround'
          : null
      : analysis.family;

  const scored = STRUCTURAL_SONG_CATALOG.map((song) => {
    const sameFamily = targetFamily !== null && song.family === targetFamily;
    const similarGroove = grooveMatches(analysis.feel, song.groove);
    const sameKey = analysis.key.toLowerCase() === song.key.toLowerCase();
    return { song, score: Number(sameFamily) * 5 + Number(similarGroove) * 2 + Number(sameKey) };
  })
    .sort((a, b) => b.score - a.score || a.song.title.localeCompare(b.song.title));

  const selected = scored.slice(0, Math.max(3, Math.min(5, limit))).map(({ song }) => song);
  if (targetFamily === null || analysis.family === 'other') {
    return selected.map((song) => ({
      ...song,
      sharedElement: `${song.sharedElement} Estructura comparativa; la coincidencia exacta no pudo confirmarse.`,
    }));
  }
  return selected;
}

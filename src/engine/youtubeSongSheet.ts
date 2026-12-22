import { FretPathBox, FretPathNote, FretPathSection, FretPathSheet } from '../types/fretPath';

export type HarmonicFamily =
  | '12-bar-blues'
  | 'pop-1-5-6-4'
  | 'minor-1-6-3-7'
  | 'jazz-turnaround'
  | 'other';

export interface AnalyzedSongSection {
  name: string;
  progression: string;
  chords: string[];
  focus: string;
  zoneFret: number;
}

export interface YouTubeSongAnalysis {
  title: string;
  artist: string;
  key: string;
  bpm: number;
  feel: string;
  family: HarmonicFamily;
  progression: string;
  confidence: number;
  sections: AnalyzedSongSection[];
}

export interface YouTubeSongResponse {
  video: {
    id: string;
    title: string;
    artist: string;
    thumbnailUrl: string;
  };
  analysis: YouTubeSongAnalysis;
}

export function normalizeYouTubeSongResponse(value: unknown): YouTubeSongResponse {
  if (!value || typeof value !== 'object') throw new Error('El servicio devolvió datos de canción inválidos.');
  const record = value as Record<string, unknown>;
  const video = record.video as Record<string, unknown> | undefined;
  const analysis = record.analysis as Record<string, unknown> | undefined;
  if (!video || !analysis || typeof analysis !== 'object') {
    throw new Error('No se pudo interpretar el análisis de la canción.');
  }
  const stringValue = (source: Record<string, unknown>, key: string, fallback = '') =>
    typeof source[key] === 'string' ? (source[key] as string).trim() : fallback;
  const bpm = Number(analysis.bpm);
  const confidence = Number(analysis.confidence);
  const familyValue = stringValue(analysis, 'family');
  const allowedFamilies: HarmonicFamily[] = [
    '12-bar-blues',
    'pop-1-5-6-4',
    'minor-1-6-3-7',
    'jazz-turnaround',
    'other',
  ];
  const rawSections = Array.isArray(analysis.sections) ? analysis.sections : [];
  const sections = rawSections.slice(0, 8).flatMap((rawSection) => {
    if (!rawSection || typeof rawSection !== 'object') return [];
    const section = rawSection as Record<string, unknown>;
    const chords = Array.isArray(section.chords)
      ? section.chords.filter((chord): chord is string => typeof chord === 'string').slice(0, 8)
      : [];
    const zoneFret = Number(section.zoneFret);
    if (!chords.length) return [];
    return [{
      name: stringValue(section, 'name', 'Song section'),
      progression: stringValue(section, 'progression', chords.join(' – ')),
      chords,
      focus: stringValue(section, 'focus', 'Triad inversions and scale tones in one neck zone'),
      zoneFret: Number.isFinite(zoneFret) ? Math.max(0, Math.min(20, Math.round(zoneFret))) : 5,
    }];
  });
  if (!Number.isFinite(bpm) || bpm < 40 || bpm > 220 || sections.length === 0) {
    throw new Error('No se encontró una estructura armónica suficiente para generar la hoja.');
  }

  const parsedVideoId = stringValue(video, 'id');
  if (!YOUTUBE_ID.test(parsedVideoId)) throw new Error('El identificador del video no es válido.');
  const key = stringValue(analysis, 'key', 'C');
  if (pitchClass(key) === null) throw new Error('La tonalidad recibida no es válida.');
  return {
    video: {
      id: parsedVideoId,
      title: stringValue(video, 'title', 'YouTube song'),
      artist: stringValue(video, 'artist', 'Unknown artist'),
      thumbnailUrl: stringValue(video, 'thumbnailUrl'),
    },
    analysis: {
      title: stringValue(analysis, 'title', stringValue(video, 'title', 'YouTube song')),
      artist: stringValue(analysis, 'artist', stringValue(video, 'artist', 'Unknown artist')),
      key,
      bpm: Math.round(bpm),
      feel: stringValue(analysis, 'feel', 'Not confidently identified'),
      family: allowedFamilies.includes(familyValue as HarmonicFamily)
        ? (familyValue as HarmonicFamily)
        : 'other',
      progression: stringValue(analysis, 'progression'),
      confidence: Number.isFinite(confidence) ? Math.max(0, Math.min(1, confidence)) : 0.4,
      sections,
    },
  };
}

export async function analyzeYouTubeLink(rawUrl: string): Promise<YouTubeSongResponse> {
  const parsed = parseYouTubeUrl(rawUrl);
  if (!parsed) {
    throw new Error('URL inválida. Pega un enlace youtube.com/watch?v=… o youtu.be/…');
  }
  const response = await fetch('/api/youtube/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: parsed.canonicalUrl }),
  });
  let payload: unknown;
  try {
    payload = JSON.parse(await response.text());
  } catch {
    if (response.status === 404) {
      throw new Error('Vercel no encontró la función de análisis. Verifica que el despliegue incluya api/youtube/analyze.js.');
    }
    throw new Error(`El servidor devolvió una respuesta inválida (HTTP ${response.status}).`);
  }
  if (!response.ok) {
    const message =
      payload && typeof payload === 'object' && 'error' in payload && typeof payload.error === 'string'
        ? payload.error
        : 'No se pudo analizar el video.';
    throw new Error(message);
  }
  return normalizeYouTubeSongResponse(payload);
}

export interface ParsedYouTubeUrl {
  videoId: string;
  canonicalUrl: string;
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

export function parseYouTubeUrl(rawUrl: string): ParsedYouTubeUrl | null {
  const value = rawUrl.trim();
  if (!value) return null;

  try {
    const url = new URL(value.startsWith('http') ? value : `https://${value}`);
    const host = url.hostname.toLowerCase();
    if (!ALLOWED_HOSTS.has(host) || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
      return null;
    }

    let videoId: string | null = null;
    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
    } else {
      videoId = url.searchParams.get('v');
      if (!videoId) {
        const parts = url.pathname.split('/').filter(Boolean);
        const marker = parts.findIndex((part) => ['embed', 'shorts', 'live'].includes(part));
        if (marker >= 0) videoId = parts[marker + 1] ?? null;
      }
    }

    if (!videoId || !YOUTUBE_ID.test(videoId)) return null;
    return {
      videoId,
      canonicalUrl: `https://www.youtube.com/watch?v=${videoId}`,
    };
  } catch {
    return null;
  }
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const OPEN_MIDI_BY_STRING: Record<number, number> = {
  1: 64,
  2: 59,
  3: 55,
  4: 50,
  5: 45,
  6: 40,
};

function pitchClass(noteName: string): number | null {
  const normalized = noteName.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  const flatMap: Record<string, string> = {
    Db: 'C#',
    Eb: 'D#',
    Gb: 'F#',
    Ab: 'G#',
    Bb: 'A#',
  };
  const name = flatMap[normalized] ?? normalized;
  const value = NOTE_NAMES.indexOf(name);
  return value >= 0 ? value : null;
}

function parseChordSymbol(symbol: string): { root: number; minor: boolean } | null {
  const match = symbol.trim().match(/^([A-G](?:#|b|♯|♭)?)(.*)$/);
  if (!match) return null;
  const root = pitchClass(match[1]);
  return root === null ? null : { root, minor: /^m(?!aj)/i.test(match[2]) };
}

function triadIntervals(minor: boolean): number[] {
  return minor ? [0, 3, 7] : [0, 4, 7];
}

function findTriadPosition(
  root: number,
  minor: boolean,
  preferredFret: number
): { startFret: number; zoneFret: number; notes: FretPathNote[]; inversion: string } {
  const intervals = triadIntervals(minor);
  const stringSets = [
    [6, 5, 4],
    [5, 4, 3],
    [4, 3, 2],
    [3, 2, 1],
  ] as const;
  let best:
    | {
        score: number;
        frets: number[];
        intervals: number[];
        strings: readonly [6 | 5 | 4 | 3 | 2 | 1, 6 | 5 | 4 | 3 | 2 | 1, 6 | 5 | 4 | 3 | 2 | 1];
        min: number;
        max: number;
        zoneFret: number;
      }
    | undefined;

  const permutations = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];

  const zoneStarts = Array.from({ length: 21 }, (_, fret) => fret).sort(
    (a, b) => Math.abs(a - preferredFret) - Math.abs(b - preferredFret) || a - b
  );
  for (const zoneFret of zoneStarts) {
    for (const strings of stringSets) {
      for (const permutation of permutations) {
        const candidateSets = strings.map((string, stringIndex) => {
          const targetPc = (root + intervals[permutation[stringIndex]]) % 12;
          const openPc = OPEN_MIDI_BY_STRING[string] % 12;
          return Array.from({ length: 25 }, (_, fret) => fret).filter(
            (fret) =>
              (openPc + fret) % 12 === targetPc &&
              (fret === 0 ? zoneFret === 0 : fret >= zoneFret && fret <= zoneFret + 4)
          );
        });

        for (const a of candidateSets[0]) {
          for (const b of candidateSets[1]) {
            for (const c of candidateSets[2]) {
              const frets = [a, b, c];
              const min = Math.min(...frets);
              const max = Math.max(...frets);
              const score =
                Math.abs(zoneFret - preferredFret) * 100 +
                (max - min) * 3 +
                Math.abs((min + max) / 2 - (zoneFret + 2)) * 0.2;
              if (!best || score < best.score) {
                best = {
                  score,
                  frets,
                  intervals: permutation.map((toneIndex) => intervals[toneIndex]),
                  strings,
                  min,
                  max,
                  zoneFret,
                };
              }
            }
          }
        }
      }
    }
  }

  if (!best) {
    throw new Error(`No se encontró una inversión de tríada tocable cerca del traste ${preferredFret}.`);
  }

  const startFret = best.zoneFret;
  const notes = best.strings.map((string, index) => ({
    finger: (index + 1) as 1 | 2 | 3,
    string,
    fret: best!.frets[index],
    role: best!.intervals[index] === 0 ? 'root' as const : 'tone' as const,
  }));
  const bassTone = best.intervals[0];
  const inversion =
    bassTone === 0 ? 'Root position' : bassTone === intervals[1] ? '1st inversion' : '2nd inversion';
  return { startFret, zoneFret: best.zoneFret, notes, inversion };
}

function buildScalePath(root: number, minor: boolean, startFret: number): FretPathBox {
  const scale = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  const sequence = [
    { string: 6 as const, degree: 0 },
    { string: 5 as const, degree: 1 },
    { string: 4 as const, degree: 2 },
    { string: 3 as const, degree: 3 },
    { string: 2 as const, degree: 4 },
  ];
  const scaleNotes = sequence.flatMap(({ string, degree }) => {
    const openPc = OPEN_MIDI_BY_STRING[string] % 12;
    const expectedPc = (root + scale[degree]) % 12;
    const candidates = Array.from({ length: 25 }, (_, fret) => fret).filter(
      (fret) =>
        scale.includes(((openPc + fret - root) % 12 + 12) % 12) &&
        (fret === 0 || (fret >= startFret && fret <= startFret + 4))
    );
    const fret = candidates.sort(
      (a, b) =>
        Math.abs(((openPc + a) % 12) - expectedPc) -
        Math.abs(((openPc + b) % 12) - expectedPc) ||
        Math.abs(a - (startFret + 2)) - Math.abs(b - (startFret + 2))
    )[0];
    if (fret === undefined) return [];
    return {
      string,
      fret,
      root: (openPc + fret) % 12 === root,
    };
  });
  const notes: FretPathNote[] = scaleNotes.map((note, index) => ({
      step: index + 1,
      string: note.string,
      fret: note.fret,
      role: note.root ? 'root' : 'tone',
    }));
  return {
    label: `${minor ? 'Minor' : 'Major'} scale tones · same neck zone`,
    startFret,
    fretCount: 4,
    type: 'path',
    ...(notes.some((note) => note.fret === 0)
      ? { openStrings: notes.filter((note) => note.fret === 0).map((note) => note.string) }
      : {}),
    notes,
  };
}

function getSectionZone(analysis: YouTubeSongAnalysis, index: number): number {
  const supplied = analysis.sections[index]?.zoneFret;
  const safeSupplied = Number.isFinite(supplied) ? Math.max(0, Math.min(20, supplied)) : null;
  return safeSupplied ?? [2, 5, 9, 12][index % 4];
}

export function buildSongSheet(
  response: YouTubeSongResponse,
  videoUrl: string
): FretPathSheet {
  const analysis = response.analysis;
  const sections: FretPathSection[] = analysis.sections.slice(0, 8).map((songSection, index) => {
    let zone = getSectionZone(analysis, index);
    const chordSymbols = [...new Set(songSection.chords)].slice(0, 3);
    const chordBoxes: FretPathBox[] = [];
    for (const symbol of chordSymbols) {
      const parsed = parseChordSymbol(symbol);
      if (!parsed) continue;
      const triad = findTriadPosition(parsed.root, parsed.minor, zone);
      if (chordBoxes.length === 0) zone = triad.zoneFret;
      chordBoxes.push({
        label: `${symbol} · ${triad.inversion}`,
        startFret: triad.startFret,
        fretCount: 4,
        type: 'chord',
        notes: triad.notes,
      });
    }
    const root = pitchClass(analysis.key) ?? 0;
    const inferredMinor =
      analysis.family === 'minor-1-6-3-7' ||
      /minor|aeolian|dorian/i.test(analysis.feel) ||
      analysis.sections.some((section) => parseChordSymbol(section.chords[0] ?? '')?.minor);
    const scaleBox = buildScalePath(root, inferredMinor, zone);
    return {
      number: index + 1,
      title: songSection.name.toUpperCase(),
      caption: `${songSection.progression} · ${songSection.focus} · Zone ${zone === 0 ? 'open position' : `around fret ${zone}`}`,
      boxes: [...chordBoxes, scaleBox],
    };
  });

  const safeKey = analysis.key || 'Unknown key';
  const bpm = Math.max(40, Math.min(220, Math.round(analysis.bpm)));
  return {
    id: `youtube-${response.video.id}`,
    title: `${analysis.title || response.video.title} · TAB MAP`.toUpperCase(),
    subtitle: `${analysis.artist || response.video.artist} • Key ${safeKey} | ${bpm} BPM | ${analysis.feel}`,
    tuning: ['E', 'A', 'D', 'G', 'B', 'e'],
    theme: 'editorial-cream',
    studioUrl: `https://www.fretcheat.app/studio?key=${encodeURIComponent(safeKey)}&bpm=${bpm}&source=${encodeURIComponent(videoUrl)}`,
    sections,
  };
}

export function buildSuggestedSongSheet(
  title: string,
  artist: string,
  key: string,
  bpm: number,
  progression: string[],
  groove: string,
  family: HarmonicFamily
): FretPathSheet {
  const chords = progression.length > 0 ? progression : ['E7', 'A7', 'B7'];
  const root = pitchClass(key.replace(/m$/i, '')) ?? 4;
  const sectionName = family === '12-bar-blues' ? '12-bar blues form' : 'Song form comparison';
  const response: YouTubeSongResponse = {
    video: {
      id: `${title}-${artist}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 11).padEnd(11, 'x'),
      title,
      artist,
      thumbnailUrl: '',
    },
    analysis: {
      title,
      artist,
      key: NOTE_NAMES[root],
      bpm,
      feel: groove,
      family,
      progression: chords.join(' – '),
      confidence: 1,
      sections: [
        {
          name: 'REFERENCE PROGRESSION',
          progression: chords.join(' – '),
          chords,
          focus: 'Compare triad inversions and scale tones in one neck zone',
          zoneFret: 5,
        },
        {
          name: sectionName,
          progression: chords.join(' – '),
          chords,
          focus: 'Use the same chord-tone targets over the original',
          zoneFret: 9,
        },
      ],
    },
  };
  return buildSongSheet(response, '');
}

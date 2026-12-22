import { GoogleGenAI } from '@google/genai';

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);
const FAMILIES = [
  '12-bar-blues',
  'pop-1-5-6-4',
  'minor-1-6-3-7',
  'jazz-turnaround',
  'other',
];

export function parseServerYouTubeUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length > 2048) return null;
  try {
    const url = new URL(rawUrl);
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase();
    if (!ALLOWED_HOSTS.has(host)) return null;

    let videoId = null;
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
    return videoId && YOUTUBE_ID.test(videoId)
      ? { videoId, canonicalUrl: `https://www.youtube.com/watch?v=${videoId}` }
      : null;
  } catch {
    return null;
  }
}

const analysisSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    artist: { type: 'string' },
    key: { type: 'string', description: 'Pitch class only, e.g. C, F#, or Bb.' },
    bpm: { type: 'integer', minimum: 40, maximum: 220 },
    feel: { type: 'string' },
    family: { type: 'string', enum: FAMILIES },
    progression: { type: 'string' },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    sections: {
      type: 'array',
      minItems: 1,
      maxItems: 8,
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          progression: { type: 'string' },
          chords: { type: 'array', minItems: 1, maxItems: 8, items: { type: 'string' } },
          focus: { type: 'string' },
          zoneFret: { type: 'integer', minimum: 0, maximum: 20 },
        },
        required: ['name', 'progression', 'chords', 'focus', 'zoneFret'],
      },
    },
  },
  required: [
    'title',
    'artist',
    'key',
    'bpm',
    'feel',
    'family',
    'progression',
    'confidence',
    'sections',
  ],
};

function readModelJson(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned);
}

function normalizeAnalysis(value, metadata) {
  if (!value || typeof value !== 'object') throw new Error('El modelo devolvió un análisis vacío.');
  const key = String(value.key ?? '').trim();
  const bpm = Number(value.bpm);
  const sections = Array.isArray(value.sections) ? value.sections.slice(0, 8) : [];
  if (!/^[A-G](?:#|b)?$/.test(key) || !Number.isInteger(bpm) || bpm < 40 || bpm > 220) {
    throw new Error('No fue posible estimar una tonalidad y un tempo confiables.');
  }
  if (!sections.length) throw new Error('No se pudieron identificar secciones armónicas en el video.');

  const normalizedSections = sections.flatMap((section) => {
    const chords = Array.isArray(section?.chords)
      ? section.chords
          .filter((chord) => typeof chord === 'string')
          .map((chord) => chord.trim().slice(0, 12))
          .filter(Boolean)
          .slice(0, 8)
      : [];
    if (!chords.length) return [];
    return [{
      name: String(section.name || 'Song section').slice(0, 50),
      progression: String(section.progression || chords.join(' – ')).slice(0, 120),
      chords,
      focus: String(section.focus || 'Triad inversions and scale tones in the same neck zone').slice(0, 140),
      zoneFret: Math.max(0, Math.min(20, Math.round(Number(section.zoneFret) || 0))),
    }];
  });
  if (!normalizedSections.length) throw new Error('Las secciones del video no incluyeron acordes válidos.');

  return {
    title: String(value.title || metadata.title).slice(0, 120),
    artist: String(value.artist || metadata.artist).slice(0, 100),
    key,
    bpm,
    feel: String(value.feel || 'Feel not confidently identified').slice(0, 80),
    family: FAMILIES.includes(value.family) ? value.family : 'other',
    progression: String(value.progression || normalizedSections[0].progression).slice(0, 160),
    confidence: Math.max(0, Math.min(1, Number(value.confidence) || 0.3)),
    sections: normalizedSections,
  };
}

export function createYouTubeAnalysisHandler() {
  const requestsByIp = new Map();
  return async (req, res) => {
    if (req.method && req.method !== 'POST') {
      res.setHeader?.('Allow', 'POST');
      res.status(405).json({ error: 'Método no permitido. Usa POST.' });
      return;
    }

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (requestsByIp.get(ip) || []).filter((timestamp) => now - timestamp < 60_000);
    if (recent.length >= 8) {
      res.status(429).json({ error: 'Demasiados análisis seguidos. Inténtalo de nuevo en un minuto.' });
      return;
    }
    recent.push(now);
    requestsByIp.set(ip, recent);

    const parsedUrl = parseServerYouTubeUrl(req.body?.url);
    if (!parsedUrl) {
      res.status(400).json({ error: 'URL inválida. Usa youtube.com/watch?v=… o youtu.be/…' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({ error: 'El análisis de video no está configurado. Falta GEMINI_API_KEY en el servidor.' });
      return;
    }

    try {
      const metadataResponse = await fetch(
        `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(parsedUrl.canonicalUrl)}`,
        { signal: AbortSignal.timeout(10_000) }
      );
      if (!metadataResponse.ok) {
        res.status(422).json({ error: 'No se pudo acceder al video. Comprueba que sea público y que el enlace esté activo.' });
        return;
      }
      const metadataJson = await metadataResponse.json();
      const metadata = {
        title: String(metadataJson.title || 'YouTube song').slice(0, 120),
        artist: String(metadataJson.author_name || 'Unknown artist').slice(0, 100),
        thumbnailUrl: `https://img.youtube.com/vi/${parsedUrl.videoId}/hqdefault.jpg`,
      };

      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Analyze the audio/music in this public YouTube video for a guitar practice chart.
Video title metadata: ${metadata.title}
Uploader/channel metadata (may not be the recording artist): ${metadata.artist}

Return only the requested JSON schema. Estimate key and BPM from the audible music and lower confidence when uncertain. Do not invent lyrics or claim a precise chord when the audio is ambiguous; use the closest likely chord and reduce confidence. Split into real song sections when identifiable (Intro, Verse, Chorus, Bridge, Solo, Outro); otherwise use neutral labels such as Opening, Main section, Ending. For each section return the chord sequence, progression, one practical guitar focus, and a playable fretboard zone starting at 0, 2, 5, 9, or 12. Assign the closest structure family: 12-bar-blues, pop-1-5-6-4, minor-1-6-3-7, jazz-turnaround, or other. Chord symbols must use note names and common suffixes (m, 7, maj7, m7b5). Confidence is a number from 0 to 1.`;
      const interaction = await ai.interactions.create({
        model: process.env.GEMINI_YOUTUBE_MODEL || 'gemini-helium',
        input: [
          { type: 'text', text: prompt },
          { type: 'video', uri: parsedUrl.canonicalUrl },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: analysisSchema,
        },
        store: false,
      });
      if (!interaction.output_text) throw new Error('El servicio de análisis no devolvió resultados.');
      const analysis = normalizeAnalysis(readModelJson(interaction.output_text), metadata);
      res.json({
        video: { id: parsedUrl.videoId, ...metadata },
        analysis,
      });
    } catch (error) {
      console.error('YouTube song analysis failed', error);
      res.status(502).json({
        error: error instanceof Error
          ? `No se pudo analizar el video: ${error.message}`
          : 'No se pudo analizar el video. Prueba con otro enlace público.',
      });
    }
  };
}

export function registerYouTubeAnalysisRoute(app) {
  app.post('/api/youtube/analyze', createYouTubeAnalysisHandler());
}

import React, { FormEvent, useState } from 'react';
import { AlertCircle, LoaderCircle, Youtube } from 'lucide-react';
import {
  analyzeYouTubeLink,
  buildSongSheet,
  parseYouTubeUrl,
  YouTubeSongResponse,
} from '../../engine/youtubeSongSheet';
import { SimilarSong, getSimilarSongs } from '../../data/similarSongs';
import { FretPathSheet } from '../../types/fretPath';

interface YouTubeSongImportProps {
  onSongLoaded: (
    response: YouTubeSongResponse,
    sheet: FretPathSheet,
    similarSongs: SimilarSong[]
  ) => void;
}

export const YouTubeSongImport: React.FC<YouTubeSongImportProps> = ({ onSongLoaded }) => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadedSong, setLoadedSong] = useState<YouTubeSongResponse | null>(null);
  const parsedUrl = parseYouTubeUrl(url);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoadedSong(null);
    const parsed = parseYouTubeUrl(url);
    if (!parsed) {
      setError('Enlace inválido. Usa youtube.com/watch?v=… o youtu.be/…');
      return;
    }

    setLoading(true);
    try {
      const result = await analyzeYouTubeLink(parsed.canonicalUrl);
      const generatedSheet = buildSongSheet(result, parsed.canonicalUrl);
      const similarSongs = getSimilarSongs(result.analysis, 4);
      setLoadedSong(result);
      onSongLoaded(result, generatedSheet, similarSongs);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'No se pudo analizar este video.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-2xl bg-white/90 border border-black/[0.08] p-4 space-y-3 shadow-xs">
      <div className="flex items-center gap-2">
        <Youtube size={15} className="text-[#C85A32]" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-[#646462]">
          Generar desde YouTube
        </h2>
      </div>
      <p className="text-[11px] text-[#646462] leading-relaxed">
        Analiza una grabación pública y crea una guía por secciones con tríadas, inversiones y zonas del mástil.
      </p>
      <form onSubmit={handleSubmit} className="space-y-2">
        <label className="sr-only" htmlFor="song-youtube-url">URL del video de YouTube</label>
        <input
          id="song-youtube-url"
          type="url"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            setError(null);
          }}
          placeholder="https://youtube.com/watch?v=…"
          autoComplete="url"
          className="w-full rounded-xl border border-black/[0.1] bg-[#F5F5F2] px-3 py-2.5 text-xs text-[#181A20] placeholder:text-[#858580] focus:outline-none focus:ring-2 focus:ring-[#C85A32]/40"
        />
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#181A20] px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#2C2F38] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <LoaderCircle size={14} className="animate-spin text-[#2EFF66]" /> : <Youtube size={14} className="text-[#2EFF66]" />}
          {loading ? 'Analizando estructura…' : 'Analizar y generar hoja'}
        </button>
      </form>

      {parsedUrl && (
        <div className="overflow-hidden rounded-xl border border-black/[0.08] bg-[#ECECE8]">
          <div className="aspect-video">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube-nocookie.com/embed/${parsedUrl.videoId}`}
              title="Vista previa del video de YouTube"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-[11px] leading-relaxed text-red-800">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}

      {loadedSong && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2.5 text-[11px] leading-relaxed text-emerald-900">
          Hoja generada: <strong>{loadedSong.analysis.title}</strong> · {loadedSong.analysis.key} · {loadedSong.analysis.bpm} BPM · confianza estimada {Math.round(loadedSong.analysis.confidence * 100)}%.
        </p>
      )}
      <p className="text-[10px] leading-relaxed text-[#777771]">
        La tonalidad, el tempo y los acordes son estimaciones del análisis del audio; revisa la confianza antes de practicar.
      </p>
    </section>
  );
};

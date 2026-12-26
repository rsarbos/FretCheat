import React from 'react';
import { ArrowUpRight, Music2 } from 'lucide-react';
import { SimilarSong } from '../../data/similarSongs';
import { HarmonicFamily, YouTubeSongAnalysis, buildSuggestedSongSheet } from '../../engine/youtubeSongSheet';
import { FretPathSheet } from '../../types/fretPath';

interface SimilarSongsPanelProps {
  songs: SimilarSong[];
  analysis: YouTubeSongAnalysis | null;
  onLoadSong: (sheet: FretPathSheet) => void;
}

export const SimilarSongsPanel: React.FC<SimilarSongsPanelProps> = ({
  songs,
  analysis,
  onLoadSong,
}) => {
  if (!songs.length || !analysis) return null;
  const uncertain = analysis.family === ('other' as HarmonicFamily) || analysis.confidence < 0.55;

  return (
    <section className="print:hidden mt-6 w-full max-w-[780px] rounded-3xl border border-black/[0.08] bg-white/90 p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F7F3EA] text-[#C85A32]">
          <Music2 size={17} />
        </div>
        <div>
          <h2 className="text-base font-bold tracking-tight text-[#181A20]">
            Canciones similares para internalizar esta estructura
          </h2>
          <p className="mt-1 text-[11px] leading-relaxed text-[#686864]">
            {uncertain
              ? 'La coincidencia armónica es aproximada porque el análisis no confirmó una familia concreta. Úsalas como referencias comparativas.'
              : `Referencias seleccionadas por estructura ${analysis.family.replaceAll('-', ' ')}, progresión y sensación rítmica.`}
          </p>
        </div>
      </div>
      <div className="mt-4 grid gap-2.5">
        {songs.map((song) => (
          <article
            key={song.id}
            className="flex flex-col gap-3 rounded-2xl border border-black/[0.07] bg-[#F8F8F5] p-3.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#181A20]">
                {song.title} <span className="font-medium text-[#686864]">— {song.artist}</span>
              </h3>
              <p className="mt-1 text-[11px] font-semibold text-[#3D6E82]">
                {song.sharedElement}
              </p>
              <p className="mt-1 text-[10px] text-[#777771]">
                {song.key} · {song.bpm} BPM · {song.groove} · {song.progression.join(' – ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onLoadSong(
                  buildSuggestedSongSheet(
                    song.title,
                    song.artist,
                    song.key,
                    song.bpm,
                    song.progression,
                    song.groove,
                    song.family
                  )
                )
              }
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#181A20] px-3 py-2 text-[11px] font-bold text-white transition-colors hover:bg-[#2C2F38]"
            >
              Cargar para comparar <ArrowUpRight size={13} className="text-[#2EFF66]" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
};

import { FormEvent, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ClipboardPaste, FileMusic, Link2, LoaderCircle, Youtube } from 'lucide-react';
import { AppTopBar } from '../components/shared/AppTopBar';
import { FretPathPosterSvg } from '../components/fretsheet/FretPathPosterSvg';
import {
  analyzeYouTubeLink,
  buildSongSheet,
  parseYouTubeUrl,
} from '../engine/youtubeSongSheet';
import { FretPathSheet } from '../types/fretPath';

export function FretSheetPage() {
  const [url, setUrl] = useState('');
  const [sheet, setSheet] = useState<FretPathSheet | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePaste = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      if (!clipboardText.trim()) {
        setError('Your clipboard is empty. Copy a YouTube link and try again.');
        return;
      }
      setUrl(clipboardText.trim());
      setError(null);
    } catch {
      setError('Clipboard access is unavailable. Paste the YouTube link into the field.');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsedUrl = parseYouTubeUrl(url);
    if (!parsedUrl) {
      setError('Enter a valid YouTube video link to create a FretSheet.');
      return;
    }

    setLoading(true);
    try {
      const response = await analyzeYouTubeLink(parsedUrl.canonicalUrl);
      setSheet(buildSongSheet(response, parsedUrl.canonicalUrl));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not create a sheet from this video.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#ECECE8] text-[#181A20]">
      <AppTopBar />
      <main className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-14">
        <section className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#4A7654]">
            FretSheet
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-5xl">
            Turn a YouTube song into a fretboard sheet.
          </h1>
          <p className="mt-4 text-[#666660]">
            Paste a link and we’ll map the song’s sections, triads, and neck positions.
          </p>

          <div
            className="relative mx-auto mt-8 flex max-w-lg items-center justify-between rounded-2xl border border-black/[0.08] bg-white/75 px-5 py-4 shadow-[0_12px_40px_rgba(24,26,32,0.06)]"
            aria-hidden="true"
          >
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#FCE8E2] text-[#C85A32]">
                <Youtube size={20} />
              </span>
              <span>YouTube link</span>
            </div>
            <div className="relative mx-3 flex flex-1 items-center justify-center">
              <div className="h-px w-full bg-black/15" />
              <Link2 className="absolute bg-white/75 text-[#72726C]" size={17} />
              <AnimatePresence>
                {loading && (
                  <motion.span
                    className="absolute left-0 h-2.5 w-2.5 rounded-full bg-[#2EFF66] shadow-[0_0_14px_rgba(46,255,102,0.9)]"
                    initial={{ x: 0, opacity: 0 }}
                    animate={{ x: 116, opacity: [0.35, 1, 0.35] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
              </AnimatePresence>
            </div>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#DDF8E4] text-[#24733A]">
                <FileMusic size={20} />
              </span>
              <span>FretSheet</span>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-5 flex max-w-lg flex-col gap-2 sm:flex-row"
          >
            <label className="sr-only" htmlFor="fretsheet-youtube-url">YouTube video link</label>
            <input
              id="fretsheet-youtube-url"
              type="url"
              value={url}
              onChange={(event) => {
                setUrl(event.target.value);
                setError(null);
              }}
              placeholder="Paste a YouTube link"
              autoComplete="url"
              className="min-w-0 flex-1 rounded-xl border border-black/[0.1] bg-white px-4 py-3 text-sm text-[#181A20] placeholder:text-[#858580] focus:outline-none focus:ring-2 focus:ring-[#2EFF66]/60"
            />
            <button
              type="button"
              onClick={handlePaste}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-black/[0.1] bg-white px-4 py-3 text-sm font-semibold text-[#424240] transition-colors hover:bg-[#F5F5F2]"
            >
              <ClipboardPaste size={16} />
              Paste
            </button>
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#181A20] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#2C2F38] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? <LoaderCircle size={16} className="animate-spin text-[#2EFF66]" /> : null}
              {loading ? 'Creating…' : 'Create sheet'}
            </button>
          </form>

          {error && (
            <p role="alert" className="mt-3 text-left text-sm text-red-700">
              {error}
            </p>
          )}
          {loading && (
            <p role="status" className="mt-3 text-sm font-medium text-[#4A7654]">
              Turning the song into a fretboard sheet…
            </p>
          )}
        </section>

        {sheet && (
          <section className="mx-auto mt-10 max-w-[780px]" aria-label="Generated FretSheet">
            <div className="mb-4 text-center">
              <h2 className="text-xl font-bold">{sheet.title}</h2>
              <p className="mt-1 text-sm text-[#666660]">{sheet.subtitle}</p>
            </div>
            <div className="overflow-hidden rounded-[22px] border border-black/[0.08] bg-[#F7F3EA] shadow-[0_28px_80px_rgba(24,26,32,0.18)]">
              <FretPathPosterSvg
                sheet={sheet}
                layoutMode="path-tab"
                showWatermark={false}
                interactive={false}
              />
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

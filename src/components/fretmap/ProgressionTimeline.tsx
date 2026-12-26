import React, { useState } from 'react';
import { Lock, Unlock, Pencil, Trash2, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BarFormCount, ChordQuality, PitchClass, TimelineChord } from '../../types/music';
import { KEY_OPTIONS, formatChordSymbol, shouldUseFlats } from '../../engine/musicTheory';

interface ProgressionTimelineProps {
  keyRoot: PitchClass;
  progression: TimelineChord[];
  activeIndex: number;
  activeBeat: number;
  isPlaying: boolean;
  chordLock: boolean;
  onToggleChordLock: () => void;
  onSelectChord: (index: number) => void;
  isEditable: boolean;
  onUpdateChord?: (id: string, root: PitchClass, quality: ChordQuality) => void;
  onDeleteChord?: (id: string) => void;
  hasSongAnalysis?: boolean;
  compactBarCount?: BarFormCount;
  onChangeCompactBarCount?: (bars: BarFormCount) => void;
}

const BAR_COUNT_CHOICES: BarFormCount[] = [8, 12, 16, 24];

const QUALITIES: Array<{ value: ChordQuality; label: string }> = [
  { value: '7', label: '7 (Dom)' },
  { value: 'maj', label: 'Maj' },
  { value: 'm', label: 'Min' },
  { value: 'm7', label: 'm7' },
  { value: 'm7b5', label: 'm7♭5' },
  { value: 'dim7', label: '°7 (Dim)' },
];

function formatTimeSec(sec?: number): string {
  if (typeof sec !== 'number' || Number.isNaN(sec)) return '';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const ProgressionTimeline: React.FC<ProgressionTimelineProps> = ({
  keyRoot,
  progression,
  activeIndex,
  activeBeat,
  isPlaying,
  chordLock,
  onToggleChordLock,
  onSelectChord,
  isEditable,
  onUpdateChord,
  onDeleteChord,
  hasSongAnalysis = false,
  compactBarCount = 12,
  onChangeCompactBarCount,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRoot, setEditRoot] = useState<PitchClass>(0);
  const [editQuality, setEditQuality] = useState<ChordQuality>('7');

  const preferFlats = shouldUseFlats(keyRoot);
  const activeChord = progression[activeIndex] ?? progression[0];

  const startEditing = (chord: TimelineChord, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(chord.id);
    setEditRoot(chord.root);
    setEditQuality(chord.quality);
  };

  const commitEdit = (id: string) => {
    if (onUpdateChord) {
      onUpdateChord(id, editRoot, editQuality);
    }
    setEditingId(null);
  };

  const gridColsClass =
    progression.length === 8 || progression.length === 16
      ? 'grid-cols-4 sm:grid-cols-8 lg:grid-cols-8'
      : 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-12';

  return (
    <section
      id="progression"
      aria-label="Chord Progression Timeline"
      className="bg-white/70 backdrop-blur-xl text-[#181A20] rounded-2xl px-4 py-3 border border-white/85 shadow-[0_12px_32px_rgba(0,0,0,0.05)]"
    >
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-xs font-bold tracking-tight text-[#181A20]">
            {hasSongAnalysis
              ? `Compacted Song · ${progression.length} Bars`
              : isEditable
                ? 'Detected & Mapped Chords'
                : '12-Bar Progression'}
          </h2>
          <span className="text-[#C8C7C0]" aria-hidden="true">
            ·
          </span>
          <span className="text-[11px] text-[#646462] hidden sm:inline">
            {hasSongAnalysis
              ? 'Harmonic form tuned & quantized — switch bar loop or edit chords'
              : isEditable
                ? 'Click a chord to jump or edit'
                : 'Click any bar to preview or lock'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Real-world Song Bar Form Switcher (8 / 12 / 16 / 24 Bars) */}
          {hasSongAnalysis && onChangeCompactBarCount && (
            <div
              className="flex items-center gap-0.5 p-0.5 bg-[#EDEDEA]/90 rounded-lg border border-black/[0.07]"
              role="group"
              aria-label="Compacted bar count"
            >
              <span className="text-[10px] font-semibold text-[#646462] px-1.5 hidden md:inline">
                Form
              </span>
              {BAR_COUNT_CHOICES.map((bars) => {
                const selected = compactBarCount === bars;
                return (
                  <button
                    key={bars}
                    type="button"
                    onClick={() => onChangeCompactBarCount(bars)}
                    className={`px-2 py-1 text-[11px] font-mono-tabular font-bold rounded-md transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#181A20] text-[#2EFF66] shadow-xs'
                        : 'text-[#525250] hover:text-[#181A20] hover:bg-white/70'
                    }`}
                  >
                    {bars}
                  </button>
                );
              })}
            </div>
          )}

          {/* Compact Beat Pulse Blocks */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#EDEDEA]/85 rounded-lg border border-black/[0.06]">
            <span className="text-[11px] font-mono-tabular font-semibold text-[#646462] mr-0.5">
              {activeChord ? `${activeChord.barNumber}/${progression.length}` : '1'}
            </span>
            {[0, 1, 2, 3].map((b) => {
              const lit = isPlaying && activeBeat === b;
              return (
                <span
                  key={b}
                  className={`w-2 h-2 rounded-sm transition-all duration-100 ${
                    lit
                      ? 'bg-[#2EFF66] scale-125 shadow-[0_0_8px_rgba(46,255,102,0.85)]'
                      : 'bg-[#C9C8C2]'
                  }`}
                />
              );
            })}
          </div>

          {/* Chord Lock / Freeze Button */}
          <button
            type="button"
            onClick={onToggleChordLock}
            aria-pressed={chordLock}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              chordLock
                ? 'bg-[#2EFF66] text-[#181A20] font-bold shadow-[0_6px_18px_rgba(46,255,102,0.4)]'
                : 'bg-[#EDEDEA]/85 text-[#181A20] hover:bg-[#E2E2DC] border border-black/[0.08]'
            }`}
          >
            {chordLock ? <Lock size={12} /> : <Unlock size={12} />}
            <span>{chordLock ? 'Locked' : 'Lock Chord'}</span>
          </button>
        </div>
      </div>

      {/* Compact Responsive Bar Strip (8, 12, 16, or 24 Bars) */}
      <div className={`grid ${gridColsClass} gap-1.5`}>
        {progression.map((chord, idx) => {
          const isActive = idx === activeIndex;
          const isEditing = editingId === chord.id;
          const symbol = formatChordSymbol(chord.root, chord.quality, preferFlats);
          const showTimestamp =
            typeof chord.startTime === 'number' && !chord.id.startsWith('compact-');
          const timeRange = showTimestamp ? formatTimeSec(chord.startTime) : null;

          return (
            <motion.div
              key={chord.id}
              layout
              onClick={() => {
                if (!isEditing) onSelectChord(idx);
              }}
              className={`relative rounded-xl px-2.5 py-1.5 border transition-colors cursor-pointer select-none ${
                isActive
                  ? 'bg-[#181A20] text-white border-[#2EFF66] ring-1 ring-[#2EFF66]/65 shadow-[0_6px_18px_rgba(24,26,32,0.16)]'
                  : 'bg-white/60 text-[#181A20] border-black/[0.08] hover:bg-white/95'
              }`}
            >
              {/* Top line: Bar / Timestamp & Roman */}
              <div className="flex items-center justify-between text-[10px] font-mono-tabular leading-tight mb-0.5">
                <span className={isActive ? 'text-[#B5B4AF]' : 'text-[#6E6E6B]'}>
                  {timeRange ?? chord.barNumber.toString().padStart(2, '0')}
                </span>
                <span className={isActive ? 'text-[#2EFF66] font-semibold' : 'text-[#646462]'}>
                  {chord.isTurnaround ? `${chord.roman}↻` : chord.roman}
                </span>
              </div>

              {/* Chord Symbol or Inline Editor */}
              {!isEditing ? (
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold tracking-tight tabular-nums truncate">
                    {symbol}
                  </span>
                  {isEditable && (
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Edit chord ${symbol}`}
                        onClick={(e) => startEditing(chord, e)}
                        className={`p-1 rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? 'text-[#C8C7C2] hover:bg-white/10 hover:text-white'
                            : 'text-[#646462] hover:bg-black/10 hover:text-[#181A20]'
                        }`}
                      >
                        <Pencil size={12} />
                      </button>
                      {onDeleteChord && progression.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Delete chord ${symbol}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteChord(chord.id);
                          }}
                          className={`p-1 rounded-lg transition-colors cursor-pointer ${
                            isActive
                              ? 'text-[#C8C7C2] hover:bg-red-500/20 hover:text-red-300'
                              : 'text-[#646462] hover:bg-red-500/15 hover:text-red-700'
                          }`}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <AnimatePresence>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={(e) => e.stopPropagation()}
                    className="space-y-1.5 mt-1"
                  >
                    <div className="flex gap-1">
                      <select
                        value={editRoot}
                        onChange={(e) => setEditRoot(Number(e.target.value) as PitchClass)}
                        className="w-1/2 bg-[#F2F1EC] text-[#181A20] text-xs font-semibold rounded-lg px-1.5 py-1 border border-[#D2D2D0]"
                      >
                        {KEY_OPTIONS.map((k) => (
                          <option key={k.pitchClass} value={k.pitchClass}>
                            {k.shortName}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editQuality}
                        onChange={(e) => setEditQuality(e.target.value as ChordQuality)}
                        className="w-1/2 bg-[#F2F1EC] text-[#181A20] text-xs font-semibold rounded-lg px-1.5 py-1 border border-[#D2D2D0]"
                      >
                        {QUALITIES.map((q) => (
                          <option key={q.value} value={q.value}>
                            {q.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-2 py-1 text-[11px] rounded-md bg-black/15 text-current hover:bg-black/25 cursor-pointer"
                      >
                        <X size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => commitEdit(chord.id)}
                        className="px-2 py-1 text-[11px] rounded-md bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer"
                      >
                        <Check size={12} />
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              )}
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};

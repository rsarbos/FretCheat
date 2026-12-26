import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Play,
  Square,
  Sparkles,
  X,
  RefreshCw,
  Maximize2,
  Eye,
  Repeat,
  FileDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TheoryLickCard, ToneRole } from '../../types/music';
import { STRING_NAMES, STRING_NUMBERS } from '../../engine/musicTheory';
import { playGuitarPluck } from '../../engine/audioSynth';
import { LickSpeed } from './LickFloatingPill';

interface TheoryTabCardProps {
  isOpen: boolean;
  onClose: () => void;
  card: TheoryLickCard;
  bpm: number;
  playingLick: boolean;
  activeNoteIdx: number | null;
  onTogglePlayLick: () => void;
  onGenerateNewLick: () => void;
  onSelectVariation: (idx: number) => void;
  lickVariation: number;
  lickSpeed: LickSpeed;
  onChangeLickSpeed: (s: LickSpeed) => void;
  lickLoop: boolean;
  onToggleLickLoop: () => void;
  onPreviewStep: (idx: number | null) => void;
  showOnFretboard: boolean;
  onToggleShowOnFretboard: (v: boolean) => void;
  onExportCheatSheet?: () => void;
}

const ROLE_COLOR: Record<ToneRole, string> = {
  root: '#DC2626',
  core: '#C26107',
  extension: '#0891B2',
  chromatic: '#9333EA',
};

export const TheoryTabCard: React.FC<TheoryTabCardProps> = ({
  isOpen,
  onClose,
  card,
  bpm,
  playingLick,
  activeNoteIdx,
  onTogglePlayLick,
  onGenerateNewLick,
  onSelectVariation,
  lickVariation,
  lickSpeed,
  onChangeLickSpeed,
  lickLoop,
  onToggleLickLoop,
  onPreviewStep,
  showOnFretboard,
  onToggleShowOnFretboard,
  onExportCheatSheet,
}) => {
  const [dockedToNeck, setDockedToNeck] = useState(false);

  // Reset to full popup whenever newly opened
  useEffect(() => {
    if (isOpen && !playingLick) {
      setDockedToNeck(false);
    }
  }, [isOpen]);

  // Automatically dock into sleek non-blocking bar when user clicks Play Lick so fretboard is unobstructed
  useEffect(() => {
    if (playingLick && isOpen) {
      setDockedToNeck(true);
    }
  }, [playingLick, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handlePlayAndWatch = () => {
    if (!showOnFretboard) onToggleShowOnFretboard(true);
    if (!playingLick) {
      setDockedToNeck(true);
    }
    onTogglePlayLick();
  };

  const activeVarIdx = ((lickVariation % 4) + 4) % 4;
  const effectiveBpm = Math.round(bpm * lickSpeed);

  // SVG 1-Bar Tab Dimensions
  const svgW = 548;
  const svgH = 148;
  const padL = 40;
  const padR = 20;
  const padT = 18;
  const lineGap = 20;
  const trackW = svgW - padL - padR;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && !dockedToNeck && (
        <motion.div
          key="theory-lick-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[9990] bg-black/25 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.section
            key="theory-lick-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Generated Lick and Phrasing Tip"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white/94 backdrop-blur-2xl text-[#181A20] rounded-3xl p-6 md:p-7 border border-white/95 shadow-[0_32px_80px_rgba(0,0,0,0.22)] relative"
          >
            {/* Header & Close */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#646462]">
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-[#2EFF66] text-[#181A20]">
                    <Sparkles size={12} />
                  </span>
                  <span className="text-[#181A20] font-bold">{card.chordSymbol}</span>
                  <span aria-hidden="true">·</span>
                  <span>{card.calloutBadge}</span>
                </div>
                <h3 className="text-xl font-bold tracking-tight text-[#181A20] text-balance">
                  {card.headline}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onToggleShowOnFretboard(true);
                    setDockedToNeck(true);
                  }}
                  title="Minimize popup to watch lick path on fretboard"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Eye size={14} />
                  <span className="hidden sm:inline">View on Neck</span>
                </button>
                <button
                  type="button"
                  aria-label="Close lick popup"
                  onClick={onClose}
                  className="p-2 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#424240] mb-4">{card.phrasingTip}</p>

            {/* Quick Variation Switcher + Speed & Loop Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-1 p-1 bg-[#EDEDEA] rounded-xl border border-black/[0.06]">
                {[0, 1, 2, 3].map((vIdx) => (
                  <button
                    key={vIdx}
                    type="button"
                    onClick={() => onSelectVariation(vIdx)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono-tabular font-semibold transition-colors cursor-pointer ${
                      activeVarIdx === vIdx
                        ? 'bg-[#181A20] text-[#2EFF66]'
                        : 'text-[#525250] hover:text-[#181A20]'
                    }`}
                  >
                    Var {vIdx + 1}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {/* Speed Selector */}
                <div className="flex items-center gap-0.5 p-1 bg-[#EDEDEA] rounded-xl border border-black/[0.06]">
                  {([0.5, 0.75, 1] as LickSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => onChangeLickSpeed(spd)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-mono-tabular font-semibold transition-colors cursor-pointer ${
                        lickSpeed === spd
                          ? 'bg-[#181A20] text-[#2EFF66]'
                          : 'text-[#525250] hover:text-[#181A20]'
                      }`}
                    >
                      {spd}×
                    </button>
                  ))}
                </div>

                {/* Loop Toggle */}
                <button
                  type="button"
                  onClick={onToggleLickLoop}
                  aria-pressed={lickLoop}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    lickLoop
                      ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_4px_14px_rgba(46,255,102,0.35)]'
                      : 'bg-[#EDEDEA] text-[#424240] hover:bg-[#E0E0DA]'
                  }`}
                >
                  <Repeat size={12} />
                  <span>Loop</span>
                </button>
              </div>
            </div>

            {/* 1-Bar Interactive SVG Guitar Tab */}
            <div className="bg-[#EFEFEA]/90 text-[#181A20] rounded-2xl p-4 border border-black/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="text-xs font-mono-tabular text-[#646462]">
                  1-Bar Transposed Lick ·{' '}
                  <span className="text-[#181A20] font-semibold">{effectiveBpm} BPM</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onExportCheatSheet && (
                    <button
                      type="button"
                      onClick={onExportCheatSheet}
                      title="Convert this lick into a downloadable Visual Fret-Path poster"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#F7F3EA] text-[#1D3549] hover:bg-[#EDE6D8] border border-[#C9C2B5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileDown size={13} className="text-[#C85A32]" />
                      <span>Export Cheat Sheet</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onGenerateNewLick}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-[#181A20] hover:bg-[#E4E4DE] border border-black/[0.1] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RefreshCw size={12} />
                    <span>Generate New Lick</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePlayAndWatch}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      playingLick
                        ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_0_20px_rgba(46,255,102,0.45)]'
                        : 'bg-[#181A20] text-white hover:bg-[#2C2F38]'
                    }`}
                  >
                    {playingLick ? (
                      <Square size={12} fill="currentColor" />
                    ) : (
                      <Play size={12} className="text-[#2EFF66]" fill="currentColor" />
                    )}
                    <span>{playingLick ? 'Stop Lick' : 'Play on Fretboard'}</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="w-full min-w-[420px] h-auto select-none"
                  role="img"
                  aria-label={`Guitar tablature for ${card.headline}`}
                >
                  <line
                    x1={padL}
                    y1={padT}
                    x2={padL}
                    y2={padT + lineGap * 5}
                    stroke="#8A8A84"
                    strokeWidth={1.5}
                  />
                  <line
                    x1={svgW - padR}
                    y1={padT}
                    x2={svgW - padR}
                    y2={padT + lineGap * 5}
                    stroke="#525250"
                    strokeWidth={2}
                  />

                  {STRING_NAMES.map((sName, sIdx) => {
                    const y = padT + sIdx * lineGap;
                    return (
                      <g key={`tab-str-${sName}`}>
                        <text
                          x={8}
                          y={y + 4}
                          fill="#525250"
                          fontSize={10.5}
                          fontWeight={600}
                          fontFamily="var(--font-mono)"
                        >
                          {STRING_NUMBERS[sIdx]} {sName}
                        </text>
                        <line
                          x1={padL}
                          y1={y}
                          x2={svgW - padR}
                          y2={y}
                          stroke="#C2C2BC"
                          strokeWidth={1.15}
                        />
                      </g>
                    );
                  })}

                  {[0, 2, 4, 6].map((step) => {
                    const x = padL + 28 + (step / 7) * (trackW - 56);
                    return (
                      <text
                        key={`beat-num-${step}`}
                        x={x}
                        y={svgH - 6}
                        textAnchor="middle"
                        fill="#787872"
                        fontSize={10}
                        fontFamily="var(--font-mono)"
                      >
                        {step / 2 + 1}
                      </text>
                    );
                  })}

                  {card.tabNotes.map((note, idx) => {
                    const x = padL + 28 + (note.step / 7) * (trackW - 56);
                    const y = padT + note.stringIndex * lineGap;
                    const isLit = activeNoteIdx === idx;
                    const color = ROLE_COLOR[note.role];
                    const label = `${note.fret}${note.technique ?? ''}`;

                    return (
                      <g key={`tab-note-${idx}`} transform={`translate(${x}, ${y})`}>
                        <motion.g
                          animate={{ scale: isLit ? 1.24 : 1 }}
                          transition={{ duration: 0.12 }}
                          style={{ transformOrigin: '0px 0px' }}
                          className="cursor-pointer"
                          onClick={() => {
                            playGuitarPluck(note.midi, 0.75, 0.24);
                            onToggleShowOnFretboard(true);
                            onPreviewStep(idx);
                            window.setTimeout(() => onPreviewStep(null), 500);
                          }}
                        >
                          <rect
                            x={-12}
                            y={-9}
                            width={24}
                            height={18}
                            rx={5}
                            fill={isLit ? '#2EFF66' : color}
                            stroke={isLit ? '#181A20' : '#FFFFFF'}
                            strokeWidth={isLit ? 1.6 : 1.2}
                          />
                          <text
                            x={0}
                            y={3.5}
                            textAnchor="middle"
                            fill={isLit ? '#181A20' : '#FFFFFF'}
                            fontSize={10.5}
                            fontWeight={700}
                            fontFamily="var(--font-mono)"
                            pointerEvents="none"
                          >
                            {label}
                          </text>
                        </motion.g>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}

      {/* Non-blocking Floating Mini Lick Player Bar when watching playback on Fretboard */}
      {isOpen && dockedToNeck && (
        <motion.div
          key="theory-lick-mini-bar"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[9980] w-[min(92vw,720px)] bg-white/92 backdrop-blur-2xl text-[#181A20] rounded-2xl px-4 py-2.5 border border-black/[0.1] shadow-[0_18px_50px_rgba(0,0,0,0.16)] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                playingLick
                  ? 'bg-[#2EFF66] shadow-[0_0_10px_#2EFF66]'
                  : 'bg-[#181A20]'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">
                {card.headline} · <span className="font-mono-tabular">{card.chordSymbol}</span>
              </div>
              <div className="text-[11px] font-mono-tabular text-[#646462]">
                {playingLick && activeNoteIdx !== null
                  ? `Playing note ${activeNoteIdx + 1}/${card.tabNotes.length} · ${effectiveBpm} BPM`
                  : `Showing lick sequence (1–${card.tabNotes.length}) · ${lickSpeed}× speed`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleLickLoop}
              aria-pressed={lickLoop}
              title="Toggle Loop"
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                lickLoop
                  ? 'bg-[#181A20] text-[#2EFF66]'
                  : 'bg-[#EDEDEA] text-[#525250] hover:text-[#181A20]'
              }`}
            >
              <Repeat size={13} />
            </button>
            <button
              type="button"
              onClick={onGenerateNewLick}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw size={12} />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={onTogglePlayLick}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                playingLick
                  ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_0_18px_rgba(46,255,102,0.5)]'
                  : 'bg-[#181A20] text-white hover:bg-[#2C2F38]'
              }`}
            >
              {playingLick ? <Square size={11} fill="currentColor" /> : <Play size={11} fill="currentColor" />}
              <span>{playingLick ? 'Stop' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDockedToNeck(false)}
              title="Expand full tab & phrasing tip"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Maximize2 size={12} />
              <span className="hidden sm:inline">Tab</span>
            </button>
            <button
              type="button"
              aria-label="Close lick player"
              onClick={onClose}
              className="p-1.5 rounded-xl text-[#646462] hover:bg-[#EDEDEA] hover:text-[#181A20] transition-colors cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

import React from 'react';
import {
  Sparkles,
  Play,
  Square,
  RefreshCw,
  Repeat,
  Eye,
  EyeOff,
  Gauge,
} from 'lucide-react';

export type LickSpeed = 0.5 | 0.75 | 1;

interface LickFloatingPillProps {
  chordSymbol: string;
  variationNumber: number;
  lickPlaying: boolean;
  showOnFretboard: boolean;
  lickLoop: boolean;
  lickSpeed: LickSpeed;
  activeStepIdx: number | null;
  totalSteps: number;
  onOpenPopup: () => void;
  onTogglePlayLick: () => void;
  onGenerateNewLick: () => void;
  onToggleLoop: () => void;
  onCycleSpeed: () => void;
  onToggleShowOnFretboard: () => void;
}

export const LickFloatingPill: React.FC<LickFloatingPillProps> = ({
  chordSymbol,
  variationNumber,
  lickPlaying,
  showOnFretboard,
  lickLoop,
  lickSpeed,
  activeStepIdx,
  totalSteps,
  onOpenPopup,
  onTogglePlayLick,
  onGenerateNewLick,
  onToggleLoop,
  onCycleSpeed,
  onToggleShowOnFretboard,
}) => {
  const displayVar = ((variationNumber % 4) + 4) % 4 + 1;

  return (
    <aside
      id="tour-lick-btn"
      aria-label="Floating Lick & Tip Controls"
      className="fixed left-2 md:left-4 top-1/2 -translate-y-1/2 z-40 w-[60px] md:w-[68px] rounded-[30px] md:rounded-[34px] py-3 md:py-3.5 px-1 md:px-1.5 bg-white/86 backdrop-blur-2xl border border-white/95 shadow-[0_20px_50px_rgba(0,0,0,0.12)] flex flex-col items-center justify-between gap-2 md:gap-2.5"
    >
      {/* Top: Open Full Lick & Tab Modal */}
      <button
        type="button"
        onClick={onOpenPopup}
        title="Open Lick & Phrasing Tip Popup"
        aria-label="Open Lick & Phrasing Tip Popup"
        className="w-14 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 bg-[#181A20] text-white hover:bg-[#272A33] transition-all cursor-pointer relative shadow-sm group"
      >
        <Sparkles size={17} className="text-[#2EFF66]" />
        <span className="text-[10px] font-bold leading-none tracking-tight">Lick</span>
        <span className="text-[9px] font-mono-tabular text-[#C8C7C2] leading-none">
          {chordSymbol} · V{displayVar}
        </span>
      </button>

      {/* Center Action Stack */}
      <div className="flex flex-col items-center gap-1.5 w-full">
        {/* 1. Primary Play / Stop Lick */}
        <button
          type="button"
          onClick={onTogglePlayLick}
          title={lickPlaying ? 'Stop Lick Playback' : 'Play Lick Live on Fretboard'}
          aria-label={lickPlaying ? 'Stop Lick Playback' : 'Play Lick Live on Fretboard'}
          className={`relative w-14 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
            lickPlaying
              ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_0_22px_rgba(46,255,102,0.55)] font-bold'
              : 'bg-[#EDEDEA] hover:bg-[#E2E2DC] text-[#181A20]'
          }`}
        >
          {lickPlaying ? <Square size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          <span className="text-[10px] font-semibold leading-none">
            {lickPlaying && activeStepIdx !== null
              ? `${activeStepIdx + 1}/${totalSteps}`
              : lickPlaying
                ? 'Stop'
                : 'Play'}
          </span>
        </button>

        {/* 2. Generate New Lick Variation */}
        <button
          type="button"
          onClick={onGenerateNewLick}
          title="Generate New 1-Bar Lick Variation"
          aria-label="Generate New 1-Bar Lick Variation"
          className="w-14 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 text-[#424240] hover:text-[#181A20] hover:bg-[#EAEAE4] transition-colors cursor-pointer"
        >
          <RefreshCw size={16} />
          <span className="text-[10px] font-semibold leading-none">New</span>
        </button>

        {/* 3. Loop Lick Toggle */}
        <button
          type="button"
          onClick={onToggleLoop}
          aria-pressed={lickLoop}
          title={lickLoop ? 'Lick Loop: On' : 'Lick Loop: Off'}
          aria-label="Toggle Lick Loop"
          className={`relative w-14 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
            lickLoop
              ? 'bg-[#181A20] text-[#2EFF66] shadow-xs'
              : 'text-[#424240] hover:text-[#181A20] hover:bg-[#EAEAE4]'
          }`}
        >
          <Repeat size={16} />
          <span className="text-[10px] font-semibold leading-none">Loop</span>
        </button>

        {/* 4. Practice Speed Multiplier (1x -> 0.75x -> 0.5x) */}
        <button
          type="button"
          onClick={onCycleSpeed}
          title="Cycle Lick Practice Speed (1×, 0.75×, 0.5×)"
          aria-label={`Lick speed ${lickSpeed}x`}
          className={`w-14 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
            lickSpeed < 1
              ? 'bg-[#181A20] text-[#2EFF66]'
              : 'text-[#424240] hover:text-[#181A20] hover:bg-[#EAEAE4]'
          }`}
        >
          <Gauge size={16} />
          <span className="text-[10px] font-mono-tabular font-bold leading-none">
            {lickSpeed}×
          </span>
        </button>
      </div>

      {/* Bottom: Isolate Lick on Fretboard Toggle */}
      <button
        type="button"
        onClick={onToggleShowOnFretboard}
        aria-pressed={showOnFretboard}
        title={showOnFretboard ? 'Hide Lick Overlay on Neck' : 'Isolate Lick Path on Neck'}
        aria-label="Isolate Lick Path on Fretboard"
        className={`relative w-14 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
          showOnFretboard
            ? 'bg-[#2EFF66] text-[#181A20] font-bold shadow-[0_6px_18px_rgba(46,255,102,0.38)]'
            : 'bg-[#EDEDEA] text-[#525250] hover:text-[#181A20] hover:bg-[#E2E2DC]'
        }`}
      >
        {showOnFretboard ? <Eye size={16} /> : <EyeOff size={16} />}
        <span className="text-[10px] font-semibold leading-none">Neck</span>
      </button>
    </aside>
  );
};

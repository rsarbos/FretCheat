import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { PLAY_PATTERN_LABELS } from '../engine/audio';
import { ChordWalk } from '../engine/music';
import { ControlDeck, ControlDeckProps, ControlSection } from './ControlDeck';

interface FloatingControlPillProps extends Omit<ControlDeckProps, 'activeSection'> {
  walk: ChordWalk;
  isPlaying: boolean;
  onTogglePlay: () => void;
  expanded: boolean;
  onToggleExpanded: (next: boolean) => void;
  activeTab?: Exclude<ControlSection, 'all'>;
  onChangeTab?: (tab: Exclude<ControlSection, 'all'>) => void;
}

const SECTION_TABS: { id: Exclude<ControlSection, 'all'>; label: string }[] = [
  { id: 'harmony', label: 'Harmony' },
  { id: 'feel', label: 'Feel & Motion' },
  { id: 'export', label: 'Export' },
];

export const FloatingControlPill: React.FC<FloatingControlPillProps> = ({
  walk,
  isPlaying,
  onTogglePlay,
  expanded,
  onToggleExpanded,
  activeTab: controlledTab,
  onChangeTab,
  ...deckProps
}) => {
  const [internalTab, setInternalTab] = useState<Exclude<ControlSection, 'all'>>('harmony');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: Exclude<ControlSection, 'all'>) => {
    setInternalTab(tab);
    onChangeTab?.(tab);
  };

  // Close expanded settings panel on Escape
  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onToggleExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded, onToggleExpanded]);

  const patternLabel = PLAY_PATTERN_LABELS[deckProps.audioOptions.pattern];

  return (
    <>
      {/* Quiet dismiss backdrop when expanded */}
      {expanded && (
        <div
          aria-hidden="true"
          onClick={() => onToggleExpanded(false)}
          className="fixed inset-0 z-40 bg-zinc-950/20 backdrop-blur-[2px] transition-opacity duration-200"
        />
      )}

      {/* Floating Bottom-Center Anchor */}
      <div className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center max-w-[calc(100vw-24px)]">
        {/* Expanded Settings Panel */}
        {expanded && (
          <div
            role="dialog"
            aria-label="Chord walk settings"
            className="mb-3 w-[min(94vw,660px)] rounded-2xl bg-white text-zinc-950 border border-zinc-200 overflow-hidden flex flex-col"
            style={{
              maxHeight: 'min(76vh, 660px)',
              boxShadow: '0 28px 70px -20px rgba(9, 9, 11, 0.34)',
            }}
          >
            {/* Panel Header with Segmented Section Tabs */}
            <div className="px-5 py-3.5 border-b border-zinc-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-md">
                {SECTION_TABS.map((tab) => {
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={deckProps.onRandomizeAll}
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 transition-colors whitespace-nowrap"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Random</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleExpanded(false)}
                  aria-label="Collapse settings"
                  className="inline-flex items-center justify-center gap-1 h-8 px-2.5 rounded-md bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 transition-colors whitespace-nowrap"
                >
                  <span>Done</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Settings Body */}
            <div className="px-5 py-5 overflow-y-auto">
              <ControlDeck {...deckProps} activeSection={activeTab} />
            </div>
          </div>
        )}

        {/* Compact Monochrome Floating Pill */}
        <div
          className="inline-flex items-center gap-1.5 p-1.5 rounded-full bg-zinc-950 text-white border border-zinc-800 max-w-full"
          style={{
            boxShadow: '0 16px 40px -12px rgba(9, 9, 11, 0.45)',
          }}
        >
          {/* Quick Play / Pause */}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause walk' : 'Play walk'}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white text-zinc-950 hover:bg-zinc-200 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          {/* Expand / Collapse Trigger with Live Summary */}
          <button
            type="button"
            onClick={() => onToggleExpanded(!expanded)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-2.5 h-9 px-3.5 rounded-full hover:bg-zinc-900 transition-colors text-left min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="text-xs font-semibold text-white whitespace-nowrap truncate max-w-[140px] sm:max-w-[200px]">
              {walk.chordName}
            </span>
            <span className="hidden sm:inline text-xs text-zinc-400 whitespace-nowrap">
              {walk.voicingLabel} · {patternLabel} ·{' '}
              <span className="font-mono tabular-nums text-zinc-300">{deckProps.bpm} BPM</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-300 pl-1 border-l border-zinc-800 whitespace-nowrap shrink-0">
              <span>{expanded ? 'Hide' : 'Settings'}</span>
              {expanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {/* Quick Random Walk */}
          <button
            type="button"
            onClick={deckProps.onRandomizeAll}
            aria-label="Random walk"
            title="Random walk"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </>
  );
};

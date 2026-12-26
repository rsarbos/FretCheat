import React from 'react';
import { Download, Film, Image as ImageIcon, Music2, Shuffle, X } from 'lucide-react';
import { AudioPerformanceOptions, PlayPattern } from '../engine/audio';
import {
  CAGED_MODES,
  CAGED_SUBMODES,
  CHORD_FORMULAS,
  CagedSubMode,
  ChordCategory,
  ChordQuality,
  DISPLAY_ROOTS,
  PROGRESSION_IDS,
  PROGRESSION_PRESETS,
  ProgressionPresetId,
  SCALE_DEFINITIONS,
  SCALE_TYPES,
  SEVENTH_QUALITIES,
  STRING_GROUPS,
  ScaleType,
  TRIAD_QUALITIES,
  TUNING_PRESETS,
  VoicingType,
  WalkConfig,
  WalkDirection,
} from '../engine/music';
import { RenderStyleOptions } from '../engine/renderer';

export interface ExportConfig {
  resolution: '720p' | '1080p';
  fps: 30 | 60;
  includeAudio: boolean;
}

export type ControlSection = 'all' | 'harmony' | 'feel' | 'export';

export interface ControlDeckProps {
  config: WalkConfig;
  resolvedVoicing: VoicingType;
  bpm: number;
  transitionRatio: number;
  audioOptions: AudioPerformanceOptions;
  styleOptions: RenderStyleOptions;
  exportConfig: ExportConfig;
  tuningError: string | null;
  exportStatus: {
    active: boolean;
    progress: number;
    message: string;
    error: string | null;
  };
  activeSection?: ControlSection;
  onUpdateConfig: (patch: Partial<WalkConfig>) => void;
  onChangeBpm: (bpm: number) => void;
  onChangeTransitionRatio: (ratio: number) => void;
  onUpdateAudioOptions: (patch: Partial<AudioPerformanceOptions>) => void;
  onUpdateStyle: (patch: Partial<RenderStyleOptions>) => void;
  onUpdateExportConfig: (patch: Partial<ExportConfig>) => void;
  onRandomizeAll: () => void;
  onExportVideo: () => void;
  onCancelExport: () => void;
  onExportPng: () => void;
  onExportWav: () => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  config,
  resolvedVoicing,
  bpm,
  transitionRatio,
  audioOptions,
  styleOptions,
  exportConfig,
  tuningError,
  exportStatus,
  activeSection = 'all',
  onUpdateConfig,
  onChangeBpm,
  onChangeTransitionRatio,
  onUpdateAudioOptions,
  onUpdateStyle,
  onUpdateExportConfig,
  onRandomizeAll,
  onExportVideo,
  onCancelExport,
  onExportPng,
  onExportWav,
}) => {
  const showHarmony = activeSection === 'all' || activeSection === 'harmony';
  const showFeel = activeSection === 'all' || activeSection === 'feel';
  const showExport = activeSection === 'all' || activeSection === 'export';
  const isSingleTab = activeSection !== 'all';
  const stringGroupKeys = Object.keys(STRING_GROUPS[resolvedVoicing]);
  const stepSec = 120 / bpm;
  const isTriad = config.category === 'triad';
  const isDiatonic = config.category === 'diatonic';
  const isProgression = config.category === 'progression';
  const isCaged = config.category === 'caged';
  const qualities: ChordQuality[] = isTriad ? TRIAD_QUALITIES : SEVENTH_QUALITIES;

  const handleSwitchCategory = (nextCat: ChordCategory) => {
    if (nextCat === config.category) return;
    if (nextCat === 'triad') {
      onUpdateConfig({
        category: 'triad',
        quality: 'maj',
        voicingType: 'triad-close',
        stringGroup: 'D-G-B',
        octaveUp: true,
      });
    } else if (nextCat === 'diatonic') {
      onUpdateConfig({
        category: 'diatonic',
        scaleType: config.scaleType || 'major',
        voicingType: 'drop2',
        stringGroup: 'A-D-G-B',
        octaveUp: true,
      });
    } else if (nextCat === 'progression') {
      onUpdateConfig({
        category: 'progression',
        progressionId: config.progressionId || 'ii-V-I',
        voicingType: 'drop2',
        stringGroup: 'A-D-G-B',
        octaveUp: false,
        returnStart: false,
      });
    } else if (nextCat === 'caged') {
      onUpdateConfig({
        category: 'caged',
        cagedSubMode: config.cagedSubMode || 'caged-major',
        quality: config.quality === 'auto' || CHORD_FORMULAS[config.quality].category === 'triad' ? 'maj7' : config.quality,
        octaveUp: true,
      });
    } else {
      onUpdateConfig({
        category: 'seventh',
        quality: 'maj7',
        voicingType: 'drop2',
        stringGroup: 'A-D-G-B',
        octaveUp: true,
      });
    }
  };

  const voicingOptions: { value: VoicingType | 'auto'; label: string; defaultGroup: string }[] =
    isDiatonic || isProgression
      ? [
          { value: 'drop2', label: 'Drop-2', defaultGroup: 'A-D-G-B' },
          { value: 'drop3', label: 'Drop-3', defaultGroup: 'E-D-G-B' },
          { value: 'triad-close', label: 'Close', defaultGroup: 'D-G-B' },
          { value: 'triad-spread', label: 'Spread', defaultGroup: 'A-D-B' },
        ]
      : isTriad
        ? [
            { value: 'triad-close', label: 'Close', defaultGroup: 'D-G-B' },
            { value: 'triad-spread', label: 'Spread', defaultGroup: 'A-D-B' },
            { value: 'auto', label: 'Auto', defaultGroup: 'auto' },
          ]
        : [
            { value: 'drop2', label: 'Drop-2', defaultGroup: 'A-D-G-B' },
            { value: 'drop3', label: 'Drop-3', defaultGroup: 'E-D-G-B' },
            { value: 'auto', label: 'Auto', defaultGroup: 'auto' },
          ];

  const modeTabs: { id: ChordCategory; label: string }[] = [
    { id: 'seventh', label: '7th Chords' },
    { id: 'triad', label: 'Triads' },
    { id: 'diatonic', label: 'Scales' },
    { id: 'progression', label: 'Progressions' },
    { id: 'caged', label: 'CAGED' },
  ];

  return (
    <aside className={`flex flex-col ${isSingleTab ? '' : 'divide-y divide-zinc-200'}`}>
      {/* Section 01: Harmony & Voicing */}
      {showHarmony && (
      <section className={`${isSingleTab ? 'py-1' : 'pb-7'} space-y-5`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
            01. Harmony &amp; Voicing
          </h2>
          <button
            type="button"
            onClick={onRandomizeAll}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Random Walk</span>
          </button>
        </div>

        {/* Walk Type Segmented Control */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-zinc-700">Walk Mode</span>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 bg-zinc-100 rounded-md">
            {modeTabs.map((tab) => {
              const active = config.category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSwitchCategory(tab.id)}
                  className={`py-2 px-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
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
        </div>

        {/* Root / Key Note Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-700">
              {isDiatonic || isProgression ? 'Key Center' : 'Root Note'}
            </span>
            <button
              type="button"
              onClick={() => onUpdateConfig({ root: config.root === 'auto' ? 'C' : 'auto' })}
              className={`text-xs transition-colors ${
                config.root === 'auto'
                  ? 'font-semibold text-zinc-950 underline underline-offset-4'
                  : 'text-zinc-500 hover:text-zinc-950'
              }`}
            >
              {config.root === 'auto' ? 'Auto (Seeded)' : 'Use Auto'}
            </button>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {DISPLAY_ROOTS.map((note) => {
              const active = config.root === note;
              return (
                <button
                  key={note}
                  type="button"
                  onClick={() => onUpdateConfig({ root: note })}
                  className={`h-9 rounded-md text-xs font-semibold transition-colors border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                    active
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                  }`}
                >
                  {note}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode-Specific Primary Picker */}
        {isProgression ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">Voice-Led Progression</span>
              <span className="font-mono text-zinc-500">
                {PROGRESSION_PRESETS[config.progressionId].romansSummary}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {PROGRESSION_IDS.map((pid: ProgressionPresetId) => {
                const active = config.progressionId === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => onUpdateConfig({ progressionId: pid })}
                    className={`h-9 px-2 rounded-md text-xs font-medium transition-colors border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                    }`}
                  >
                    {PROGRESSION_PRESETS[pid].shortName}
                  </button>
                );
              })}
            </div>
          </div>
        ) : isCaged ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-zinc-700">CAGED / Box System</span>
                <span className="text-zinc-500">
                  {CAGED_MODES[config.cagedSubMode].name}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CAGED_SUBMODES.map((sub: CagedSubMode) => {
                  const active = config.cagedSubMode === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => onUpdateConfig({ cagedSubMode: sub })}
                      className={`h-9 px-2 rounded-md text-xs font-medium transition-colors border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                        active
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                      }`}
                    >
                      {CAGED_MODES[sub].shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            {config.cagedSubMode === 'caged-modes' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-700">Modal Scale</span>
                  <span className="text-zinc-500">
                    {SCALE_DEFINITIONS[config.scaleType].name}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SCALE_TYPES.map((st: ScaleType) => {
                    const active = config.scaleType === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => onUpdateConfig({ scaleType: st })}
                        className={`h-9 px-2 rounded-md text-xs font-medium transition-colors border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                          active
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                        }`}
                      >
                        {SCALE_DEFINITIONS[st].shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {config.cagedSubMode === 'caged-arpeggio' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-zinc-700">Arpeggio Quality</span>
                  <span className="text-zinc-500">
                    {config.quality === 'auto'
                      ? 'Seeded selection'
                      : CHORD_FORMULAS[config.quality].label}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {SEVENTH_QUALITIES.map((q: ChordQuality) => {
                    const active = config.quality === q;
                    return (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onUpdateConfig({ quality: q })}
                        className={`h-9 rounded-md text-xs font-mono font-medium transition-colors border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                          active
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                        }`}
                      >
                        {q}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : isDiatonic ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">Scale / Mode</span>
              <span className="text-zinc-500">
                {SCALE_DEFINITIONS[config.scaleType].name}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SCALE_TYPES.map((st: ScaleType) => {
                const active = config.scaleType === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateConfig({ scaleType: st })}
                    className={`h-9 px-2 rounded-md text-xs font-medium transition-colors border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                    }`}
                  >
                    {SCALE_DEFINITIONS[st].shortName}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">
                {isTriad ? 'Triad Quality' : 'Chord Quality'}
              </span>
              <span className="text-zinc-500">
                {config.quality === 'auto'
                  ? 'Seeded selection'
                  : CHORD_FORMULAS[config.quality].label}
              </span>
            </div>
            <div className={`grid gap-1.5 ${isTriad ? 'grid-cols-3' : 'grid-cols-4'}`}>
              {qualities.map((q: ChordQuality) => {
                const active = config.quality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onUpdateConfig({ quality: q })}
                    className={`h-9 rounded-md text-xs font-mono font-medium transition-colors border whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                    }`}
                  >
                    {q}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Voicing Family & String Group (applicable to 7th, Triad, Diatonic, and Progression walks) */}
        {!isCaged && (
          <div
            className={`grid gap-4 ${
              isDiatonic || isProgression ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            <div className="space-y-2">
              <span className="block text-xs font-medium text-zinc-700">
                {isDiatonic
                  ? 'Harmonization Voicing'
                  : isProgression
                    ? 'Voice-Leading Spread'
                    : 'Voicing Spread'}
              </span>
              <div
                className={`grid gap-1 p-1 bg-zinc-100 rounded-md ${
                  isDiatonic || isProgression ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {voicingOptions.map((opt) => {
                  const active = config.voicingType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          voicingType: opt.value,
                          stringGroup: opt.defaultGroup,
                        })
                      }
                      className={`py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-zinc-700">String Set</span>
              <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-md">
                {stringGroupKeys.map((grp) => {
                  const active = config.stringGroup === grp;
                  return (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => onUpdateConfig({ stringGroup: grp })}
                      className={`flex-1 py-1.5 px-1 text-[11px] font-mono font-medium rounded whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      {grp}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>
      )}

      {/* Section 02: Feel, Motion & Tuning */}
      {showFeel && (
      <section className={`${isSingleTab ? 'py-1' : 'py-7'} space-y-5`}>
        <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
          02. Feel, Motion &amp; Tuning
        </h2>

        {/* Play Pattern Picker & Subtle Beat Pulse */}
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-700">Strum &amp; Groove Pattern</span>
              <span className="text-zinc-500">
                {isCaged && CAGED_MODES[config.cagedSubMode].isBox
                  ? 'Sequential melodic run'
                  : audioOptions.pattern === 'slow-strum'
                    ? 'Warm sweeping roll'
                    : audioOptions.pattern === 'arpeggio'
                      ? 'Note-by-note fingerpicking'
                      : 'Syncopated comping loop'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
              {(
                [
                  { id: 'slow-strum', label: 'Slow Strum' },
                  { id: 'arpeggio', label: 'Arpeggio' },
                  { id: 'groove', label: 'Groove' },
                ] as { id: PlayPattern; label: string }[]
              ).map((pat) => {
                const active = audioOptions.pattern === pat.id;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => onUpdateAudioOptions({ pattern: pat.id })}
                    className={`py-2 px-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {pat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 text-xs text-zinc-700 cursor-pointer select-none">
            <span>Subtle Beat Pulse (2-beat click)</span>
            <input
              type="checkbox"
              checked={audioOptions.clickEnabled}
              onChange={(e) => onUpdateAudioOptions({ clickEnabled: e.target.checked })}
              className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
            />
          </label>
        </div>

        {/* Direction & Loop Switches */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-zinc-700">
              {isProgression ? 'Neck Register' : 'Walk Direction'}
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
              {(['asc', 'desc'] as WalkDirection[]).map((dir) => {
                const active = config.direction === dir;
                return (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => onUpdateConfig({ direction: dir })}
                    className={`py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {isProgression
                      ? dir === 'asc'
                        ? 'Mid-Low Neck'
                        : 'Upper Neck'
                      : dir === 'asc'
                        ? 'Ascending'
                        : 'Descending'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1 sm:pt-5">
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-700 cursor-pointer select-none">
              <span>{isProgression ? 'Add Second Neck Zone' : 'Include Octave Up'}</span>
              <input
                type="checkbox"
                checked={config.octaveUp}
                onChange={(e) => onUpdateConfig({ octaveUp: e.target.checked })}
                className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-3 text-xs text-zinc-700 cursor-pointer select-none">
              <span>Return to Start Shape</span>
              <input
                type="checkbox"
                checked={config.returnStart}
                onChange={(e) => onUpdateConfig({ returnStart: e.target.checked })}
                className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Sliders with explicit numeric labels & units */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="bpm-slider" className="font-medium text-zinc-700">
                Tempo
              </label>
              <span className="font-mono tabular-nums text-zinc-900">
                {bpm} BPM · {stepSec.toFixed(2)}s / step
              </span>
            </div>
            <input
              id="bpm-slider"
              type="range"
              min={48}
              max={160}
              step={2}
              value={bpm}
              onChange={(e) => onChangeBpm(parseInt(e.target.value, 10))}
              className="mono-slider w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="glide-slider" className="font-medium text-zinc-700">
                  Cubic Glide
                </label>
                <span className="font-mono tabular-nums text-zinc-900">
                  {Math.round(transitionRatio * 100)}%
                </span>
              </div>
              <input
                id="glide-slider"
                type="range"
                min={0.15}
                max={0.75}
                step={0.01}
                value={transitionRatio}
                onChange={(e) => onChangeTransitionRatio(parseFloat(e.target.value))}
                className="mono-slider w-full"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="angle-slider" className="font-medium text-zinc-700">
                  Neck Angle
                </label>
                <span className="font-mono tabular-nums text-zinc-900">
                  {styleOptions.angleDeg}°
                </span>
              </div>
              <input
                id="angle-slider"
                type="range"
                min={-38}
                max={0}
                step={1}
                value={styleOptions.angleDeg}
                onChange={(e) => onUpdateStyle({ angleDeg: parseInt(e.target.value, 10) })}
                className="mono-slider w-full"
              />
            </div>
          </div>
        </div>

        {/* Overlay toggles */}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-1">
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={styleOptions.showVoiceLeading}
              onChange={(e) => onUpdateStyle({ showVoiceLeading: e.target.checked })}
              className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
            />
            <span>Voice-Leading Trails</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={styleOptions.showChordCard}
              onChange={(e) => onUpdateStyle({ showChordCard: e.target.checked })}
              className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
            />
            <span>Chord-Grid Box</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={styleOptions.showFretNumbers}
              onChange={(e) => onUpdateStyle({ showFretNumbers: e.target.checked })}
              className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
            />
            <span>Upright Fret Numbers</span>
          </label>
        </div>

        {/* Tuning & Seed */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="sm:col-span-2 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="tuning-input" className="font-medium text-zinc-700">
                6-String Tuning
              </label>
              <select
                aria-label="Select tuning preset"
                value={
                  TUNING_PRESETS.some((p) => p.value === config.tuningStr)
                    ? config.tuningStr
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    onUpdateConfig({ tuningStr: e.target.value });
                  }
                }}
                className="text-xs text-zinc-600 bg-transparent hover:text-zinc-950 focus:outline-none cursor-pointer"
              >
                {TUNING_PRESETS.map((preset) => (
                  <option key={preset.value} value={preset.value}>
                    {preset.name}
                  </option>
                ))}
                {!TUNING_PRESETS.some((p) => p.value === config.tuningStr) && (
                  <option value="custom">Custom</option>
                )}
              </select>
            </div>
            <input
              id="tuning-input"
              type="text"
              value={config.tuningStr}
              onChange={(e) => onUpdateConfig({ tuningStr: e.target.value })}
              placeholder="E2-A2-D3-G3-B3-E4"
              className="w-full h-9 px-3 rounded-md border border-zinc-200 bg-white font-mono text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors"
            />
            {tuningError && (
              <p className="text-[11px] text-zinc-900 font-medium">{tuningError}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="seed-input" className="block text-xs font-medium text-zinc-700">
              Seed
            </label>
            <input
              id="seed-input"
              type="number"
              value={config.seed}
              onChange={(e) =>
                onUpdateConfig({ seed: parseInt(e.target.value, 10) || 1 })
              }
              className="w-full h-9 px-3 rounded-md border border-zinc-200 bg-white font-mono tabular-nums text-xs text-zinc-950 focus:outline-none focus:border-zinc-950 transition-colors"
            />
          </div>
        </div>
      </section>
      )}

      {/* Section 03: Export 9:16 Video, Frame & Audio */}
      {showExport && (
      <section className={`${isSingleTab ? 'py-1' : 'pt-7'} space-y-5`}>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
            03. Render &amp; Export
          </h2>
          <span className="text-xs font-mono text-zinc-500">9:16 Vertical</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700">Resolution</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
              {(['720p', '1080p'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => onUpdateExportConfig({ resolution: res })}
                  className={`py-1.5 text-xs font-mono font-medium rounded transition-colors ${
                    exportConfig.resolution === res
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {res === '1080p' ? '1080p' : '720p'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-zinc-700">Frame Rate</span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-md">
              {([30, 60] as const).map((fps) => (
                <button
                  key={fps}
                  type="button"
                  onClick={() => onUpdateExportConfig({ fps })}
                  className={`py-1.5 text-xs font-mono font-medium rounded transition-colors ${
                    exportConfig.fps === fps
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {fps} fps
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 text-xs text-zinc-700 cursor-pointer select-none">
          <span>Mux Karplus-Strong Plucked Audio</span>
          <input
            type="checkbox"
            checked={exportConfig.includeAudio}
            onChange={(e) => onUpdateExportConfig({ includeAudio: e.target.checked })}
            className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
          />
        </label>

        {/* Export progress indicator when recording */}
        {exportStatus.active && (
          <div className="space-y-2 py-3 px-3.5 rounded-md bg-zinc-50 border border-zinc-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-900">{exportStatus.message}</span>
              <span className="font-mono tabular-nums text-zinc-600">
                {Math.round(exportStatus.progress * 100)}%
              </span>
            </div>
            <div className="w-full h-1 bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-zinc-950 transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${Math.max(0.02, exportStatus.progress)})` }}
              />
            </div>
          </div>
        )}

        {exportStatus.error && (
          <p className="text-xs text-zinc-900 font-medium">{exportStatus.error}</p>
        )}

        {/* Export Buttons */}
        <div className="space-y-2.5">
          {exportStatus.active ? (
            <button
              type="button"
              onClick={onCancelExport}
              className="w-full h-11 px-4 rounded-md border border-zinc-950 bg-white text-zinc-950 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-zinc-50 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Cancel Recording</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onExportVideo}
              className="w-full h-11 px-4 rounded-md bg-zinc-950 text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <Film className="w-4 h-4" />
              <span>
                Export {exportConfig.resolution === '1080p' ? '1080×1920' : '720×1280'} Video
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={exportStatus.active}
              onClick={onExportPng}
              className="h-10 px-3 rounded-md border border-zinc-200 bg-white text-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-zinc-950 transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Save Frame PNG</span>
            </button>

            <button
              type="button"
              disabled={exportStatus.active}
              onClick={onExportWav}
              className="h-10 px-3 rounded-md border border-zinc-200 bg-white text-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-zinc-950 transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              <Music2 className="w-3.5 h-3.5" />
              <span>Download WAV</span>
            </button>
          </div>

          {!exportStatus.active && exportStatus.message && !exportStatus.error && (
            <p className="flex items-center gap-1.5 text-xs text-zinc-500 pt-1">
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{exportStatus.message}</span>
            </p>
          )}
        </div>
      </section>
      )}
    </aside>
  );
};

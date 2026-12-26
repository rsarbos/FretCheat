import React, { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AudioPerformanceOptions,
  PLAY_PATTERN_LABELS,
  PerformanceEvent,
} from '../engine/audio';
import { StepState, WalkTimeline } from '../engine/easing';
import { ChordWalk, formatStepChordName } from '../engine/music';
import {
  CanvasTheme,
  ChordWalkCanvasRenderer,
  DotLabelMode,
  RenderStyleOptions,
} from '../engine/renderer';

interface StagePreviewProps {
  walk: ChordWalk;
  timeline: WalkTimeline;
  stepState: StepState;
  performanceEvents: PerformanceEvent[];
  audioOptions: AudioPerformanceOptions;
  styleOptions: RenderStyleOptions;
  isPlaying: boolean;
  isAnimating?: boolean;
  suppressPluckEvents?: boolean;
  audioEnabled: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSelectStep: (idx: number) => void;
  onScrub: (timeSec: number) => void;
  onToggleAudio: () => void;
  onChangeTheme: (theme: CanvasTheme) => void;
  onChangeLabelMode: (mode: DotLabelMode) => void;
}

const FALLBACK_W = 1200;
const FALLBACK_H = 660;

export const StagePreview: React.FC<StagePreviewProps> = ({
  walk,
  timeline,
  stepState,
  performanceEvents,
  audioOptions,
  styleOptions,
  isPlaying,
  isAnimating = false,
  suppressPluckEvents = false,
  audioEnabled,
  onTogglePlay,
  onRestart,
  onPrevStep,
  onNextStep,
  onSelectStep,
  onScrub,
  onToggleAudio,
  onChangeTheme,
  onChangeLabelMode,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ChordWalkCanvasRenderer | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: FALLBACK_W,
    height: FALLBACK_H,
  });

  // Track exact stage container size so the canvas fills 100% of its container cleanly
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(300, Math.round(rect.width));
      const h = Math.max(300, Math.round(rect.height));
      setStageSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Initialize or update the Canvas renderer whenever dimensions, walk, style, or frame changes
  useEffect(() => {
    const { width, height } = stageSize;
    if (
      !rendererRef.current ||
      rendererRef.current.width !== width ||
      rendererRef.current.height !== height
    ) {
      rendererRef.current = new ChordWalkCanvasRenderer(walk, width, height, styleOptions);
    } else {
      rendererRef.current.update(walk, styleOptions);
    }

    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backingW = Math.round(width * dpr);
    const backingH = Math.round(height * dpr);
    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.renderFrame(ctx, stepState, {
      events: suppressPluckEvents ? [] : performanceEvents,
      pattern: audioOptions.pattern,
      animateArpeggio: isPlaying || isAnimating,
    });
  }, [
    stageSize,
    walk,
    styleOptions,
    stepState,
    performanceEvents,
    audioOptions.pattern,
    isPlaying,
    isAnimating,
    suppressPluckEvents,
  ]);

  // One-time crisp redraw once Google Fonts finish loading
  const latestDrawRef = useRef<() => void>(() => {});
  latestDrawRef.current = () => {
    const canvas = canvasRef.current;
    const renderer = rendererRef.current;
    if (!canvas || !renderer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.renderFrame(ctx, stepState, {
      events: suppressPluckEvents ? [] : performanceEvents,
      pattern: audioOptions.pattern,
      animateArpeggio: isPlaying || isAnimating,
    });
  };
  useEffect(() => {
    let active = true;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (active) latestDrawRef.current();
      });
    }
    return () => {
      active = false;
    };
  }, []);

  const activeVoicing = walk.steps[stepState.stepIndex] ?? walk.steps[0];

  return (
    <div className="flex flex-col">
      {/* Top workspace toolbar: unboxed metadata on left, surface/label segmented switches on right */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-200">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-zinc-500">
          <span className="font-semibold text-zinc-950 text-sm">{walk.chordName}</span>
          <span aria-hidden="true">·</span>
          <span>{walk.voicingLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono">{walk.groupDisplay}</span>
          <span aria-hidden="true">·</span>
          <span>{PLAY_PATTERN_LABELS[audioOptions.pattern]}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{timeline.totalDuration.toFixed(1)}s</span>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 bg-zinc-100 rounded-md"
            role="group"
            aria-label="Canvas finish"
          >
            <button
              type="button"
              onClick={() => onChangeTheme('noir')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                styleOptions.theme === 'noir'
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Noir
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('paper')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                styleOptions.theme === 'paper'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Paper
            </button>
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-zinc-100 rounded-md"
            role="group"
            aria-label="Note label display"
          >
            <button
              type="button"
              onClick={() => onChangeLabelMode('notes')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                styleOptions.labelMode === 'notes'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Notes
            </button>
            <button
              type="button"
              onClick={() => onChangeLabelMode('roles')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                styleOptions.labelMode === 'roles'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Intervals
            </button>
          </div>
        </div>
      </div>

      {/* Full-Container Expanded Fretboard Stage */}
      <div className="py-5 border-b border-zinc-200">
        <div
          ref={containerRef}
          className="relative w-full h-[500px] sm:h-[580px] lg:h-[660px] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-950"
          style={{
            boxShadow: '0 24px 60px -26px rgba(9, 9, 11, 0.24)',
          }}
        >
          <canvas
            ref={canvasRef}
            onClick={onTogglePlay}
            className="w-full h-full block cursor-pointer"
            aria-label="Interactive guitar chord walk fretboard stage"
          />
        </div>
      </div>

      {/* Transport Bar & Timeline Scrubber */}
      <div className="pt-6 w-full space-y-4">
        {/* Timeline Scrub Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500 font-mono tabular-nums">
            <span>
              {stepState.currentTime.toFixed(2)}s / {timeline.totalDuration.toFixed(2)}s
            </span>
            <span className="text-zinc-900 font-medium truncate ml-3">
              {walk.category === 'diatonic' || walk.category === 'progression'
                ? `${activeVoicing.roman ?? ''} ${formatStepChordName(walk, activeVoicing)} · ${activeVoicing.tabString}`
                : `${formatStepChordName(walk, activeVoicing)} · ${activeVoicing.shapeLabel} · ${activeVoicing.tabString}`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={timeline.totalDuration}
            step={0.01}
            value={stepState.currentTime}
            onChange={(e) => onScrub(parseFloat(e.target.value))}
            aria-label="Scrub chord walk timeline"
            className="mono-slider w-full"
          />
        </div>

        {/* Playback Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePlay}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-zinc-950 text-white text-sm font-medium hover:bg-zinc-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause' : 'Play Walk'}</span>
            </button>

            <button
              type="button"
              onClick={onPrevStep}
              aria-label="Previous shape"
              title="Previous shape"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onNextStep}
              aria-label="Next shape"
              title="Next shape"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onRestart}
              aria-label="Restart walk"
              title="Restart walk"
              className="inline-flex items-center justify-center w-10 h-10 rounded-md border border-zinc-200 text-zinc-700 hover:text-zinc-950 hover:border-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleAudio}
            className={`inline-flex items-center gap-2 h-10 px-3.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
              audioEnabled
                ? 'border-zinc-950 text-zinc-950 bg-white'
                : 'border-zinc-200 text-zinc-500 bg-white hover:text-zinc-950'
            }`}
          >
            {audioEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span>{audioEnabled ? 'Plucked Audio On' : 'Audio Muted'}</span>
          </button>
        </div>

        {/* Clickable Step Rail */}
        <div className="pt-2">
          <div
            className={`grid gap-1.5 ${
              walk.steps.length >= 7
                ? 'grid-cols-3 sm:grid-cols-5'
                : walk.steps.length === 5
                  ? 'grid-cols-3 sm:grid-cols-5'
                  : walk.steps.length === 4
                    ? 'grid-cols-2 sm:grid-cols-4'
                    : walk.steps.length === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-3 sm:grid-cols-6'
            }`}
          >
            {walk.steps.map((step, idx) => {
              const isActive = idx === stepState.stepIndex;
              const isOctave = step.shapeLabel.includes('Octave Up');
              const stepChord = formatStepChordName(walk, step);
              const compactShape = step.shapeLabel
                .replace('Shape ', 'S')
                .replace('Root Position', 'Root')
                .replace('1st Inversion', '1st')
                .replace('2nd Inversion', '2nd')
                .replace(' Arpeggio', ' Arp')
                .replace(' — Octave Up', ' 8va');
              const primaryLabel =
                walk.category === 'diatonic' || walk.category === 'progression'
                  ? isOctave
                    ? `${step.roman ?? 'I'} · ${stepChord} 8va`
                    : `${step.roman ?? ''} · ${stepChord}`
                  : walk.isBoxWalk
                    ? compactShape
                    : isOctave
                      ? `${stepChord} 8va`
                      : stepChord;
              const secondaryLabel =
                walk.category === 'diatonic' || walk.category === 'progression' || walk.isBoxWalk
                  ? `fr ${step.minFret}–${step.maxFret}`
                  : `${compactShape.replace(' 8va', '')} · fr ${step.minFret}–${step.maxFret}`;
              return (
                <button
                  key={`${step.shapeLabel}-${idx}`}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  className={`flex flex-col items-start px-2.5 py-2 rounded-md border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 ${
                    isActive
                      ? 'border-zinc-950 bg-zinc-950 text-white'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950'
                  }`}
                >
                  <span className="text-[11px] font-semibold leading-tight whitespace-nowrap truncate max-w-full">
                    {primaryLabel}
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] font-mono tabular-nums leading-tight whitespace-nowrap truncate max-w-full ${
                      isActive ? 'text-zinc-300' : 'text-zinc-500'
                    }`}
                  >
                    {secondaryLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

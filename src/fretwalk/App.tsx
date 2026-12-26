import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportConfig } from './components/ControlDeck';
import { FloatingControlPill } from './components/FloatingControlPill';
import { StagePreview } from './components/StagePreview';
import { TheoryGuide } from './components/TheoryGuide';
import { VoicingTable } from './components/VoicingTable';
import {
  AudioPerformanceOptions,
  PLAY_PATTERN_LABELS,
  auditionVoicing,
  buildWalkPerformanceEvents,
  getAudioContext,
  synthesizeWalkLoopBuffer,
} from './engine/audio';
import { StepState, WalkTimeline, clamp01, easeInOutCubic, lerp } from './engine/easing';
import { exportFramePng, exportWalkVideo, exportWalkWav } from './engine/exporter';
import {
  CAGED_SUBMODES,
  ChordWalk,
  DEFAULT_TUNING_STR,
  PROGRESSION_IDS,
  SCALE_TYPES,
  WalkConfig,
  buildChordWalk,
} from './engine/music';
import { CanvasTheme, DotLabelMode, RenderStyleOptions } from './engine/renderer';

const DEFAULT_CONFIG: WalkConfig = {
  category: 'seventh',
  root: 'C',
  quality: 'maj7',
  scaleType: 'major',
  progressionId: 'ii-V-I',
  cagedSubMode: 'caged-major',
  voicingType: 'drop2',
  stringGroup: 'A-D-G-B',
  tuningStr: DEFAULT_TUNING_STR,
  direction: 'asc',
  octaveUp: true,
  returnStart: false,
  maxFret: 24,
  seed: 42,
};

const DEFAULT_AUDIO: AudioPerformanceOptions = {
  pattern: 'slow-strum',
  clickEnabled: false,
};

const DEFAULT_STYLE: RenderStyleOptions = {
  theme: 'noir',
  labelMode: 'notes',
  angleDeg: -27,
  showChordCard: true,
  showFretNumbers: true,
  showVoiceLeading: true,
};

const DEFAULT_EXPORT: ExportConfig = {
  resolution: '1080p',
  fps: 30,
  includeAudio: true,
};

export default function App() {
  const [config, setConfig] = useState<WalkConfig>(DEFAULT_CONFIG);
  const [bpm, setBpm] = useState<number>(96);
  const [transitionRatio, setTransitionRatio] = useState<number>(0.3);
  const [audioOptions, setAudioOptions] = useState<AudioPerformanceOptions>(DEFAULT_AUDIO);
  const [styleOptions, setStyleOptions] = useState<RenderStyleOptions>(DEFAULT_STYLE);
  const [exportConfig, setExportConfig] = useState<ExportConfig>(DEFAULT_EXPORT);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [restartCounter, setRestartCounter] = useState<number>(0);
  const [settingsExpanded, setSettingsExpanded] = useState<boolean>(false);
  const [manualStepState, setManualStepState] = useState<StepState | null>(null);

  const [exportStatus, setExportStatus] = useState<{
    active: boolean;
    progress: number;
    message: string;
    error: string | null;
  }>({
    active: false,
    progress: 0,
    message: '',
    error: null,
  });

  const lastValidWalkRef = useRef<ChordWalk | null>(null);
  const abortExportRef = useRef<AbortController | null>(null);
  const loopGainRef = useRef<GainNode | null>(null);
  const manualRafRef = useRef<number | null>(null);
  const activeStepIdxRef = useRef<number>(0);

  const { walk, tuningError } = useMemo(() => {
    try {
      const built = buildChordWalk(config);
      lastValidWalkRef.current = built;
      return { walk: built, tuningError: null as string | null };
    } catch (err) {
      const fallback = lastValidWalkRef.current ?? buildChordWalk(DEFAULT_CONFIG);
      return {
        walk: fallback,
        tuningError: err instanceof Error ? err.message : 'Invalid chord or tuning configuration.',
      };
    }
  }, [config]);

  const stepDuration = 120 / bpm;

  const timeline = useMemo(
    () => new WalkTimeline(walk.steps.length, stepDuration, exportConfig.fps, transitionRatio, true),
    [walk.steps.length, stepDuration, exportConfig.fps, transitionRatio],
  );

  const performanceEvents = useMemo(
    () => buildWalkPerformanceEvents(walk, timeline, audioOptions),
    [walk, timeline, audioOptions],
  );

  // Keep currentTime within timeline bounds whenever steps or tempo change
  const clampedTime = Math.min(currentTime, Math.max(0, timeline.totalDuration - 0.001));
  const timelineStepState = useMemo(() => timeline.stateAtTime(clampedTime), [timeline, clampedTime]);
  const stepState = manualStepState ?? timelineStepState;

  const playTimeRef = useRef<number>(clampedTime);
  const audioEnabledRef = useRef<boolean>(audioEnabled);

  useEffect(() => {
    playTimeRef.current = clampedTime;
  }, [clampedTime]);

  useEffect(() => {
    activeStepIdxRef.current = stepState.stepIndex;
  }, [stepState.stepIndex]);

  const cancelManualTransition = useCallback(() => {
    if (manualRafRef.current !== null) {
      cancelAnimationFrame(manualRafRef.current);
      manualRafRef.current = null;
    }
    setManualStepState(null);
  }, []);

  // Cancel any in-flight manual glide whenever the walk or timeline changes, or on unmount
  useEffect(() => {
    cancelManualTransition();
  }, [walk, timeline, cancelManualTransition]);

  useEffect(() => {
    return () => {
      if (manualRafRef.current !== null) {
        cancelAnimationFrame(manualRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
    if (loopGainRef.current) {
      const ctx = loopGainRef.current.context;
      loopGainRef.current.gain.setTargetAtTime(audioEnabled ? 1 : 0, ctx.currentTime, 0.015);
    }
  }, [audioEnabled]);

  // Sample-accurate looping playback: Web Audio AudioBufferSourceNode locked to Canvas RAF clock
  useEffect(() => {
    if (!isPlaying) return;

    const ctx = getAudioContext();
    const loopBuffer = synthesizeWalkLoopBuffer(ctx, walk, timeline, audioOptions);
    const loopDur = loopBuffer.duration;
    const gainNode = ctx.createGain();
    gainNode.gain.value = audioEnabledRef.current ? 1 : 0;
    gainNode.connect(ctx.destination);
    loopGainRef.current = gainNode;

    const source = ctx.createBufferSource();
    source.buffer = loopBuffer;
    source.loop = true;
    source.loopStart = 0;
    source.loopEnd = loopDur;
    source.connect(gainNode);

    const startOffset =
      playTimeRef.current >= loopDur - 0.02 ? 0 : Math.max(0, playTimeRef.current);
    const audioStartCtxTime = ctx.currentTime;
    const wallStartMs = performance.now();
    source.start(0, startOffset);

    let rafId = 0;
    const tick = (now: number) => {
      // Derive elapsed time from AudioContext clock locked to exact loopBuffer.duration
      const elapsedSec =
        ctx.state === 'running'
          ? Math.max(0, ctx.currentTime - audioStartCtxTime)
          : Math.max(0, (now - wallStartMs) / 1000);
      const nextT = (startOffset + elapsedSec) % loopDur;
      playTimeRef.current = nextT;
      setCurrentTime(nextT);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      try {
        source.stop();
        source.disconnect();
        gainNode.disconnect();
      } catch {
        // ignore if already stopped
      }
      if (loopGainRef.current === gainNode) {
        loopGainRef.current = null;
      }
    };
  }, [isPlaying, timeline, walk, audioOptions, restartCounter]);

  const handleUpdateConfig = useCallback((patch: Partial<WalkConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateAudioOptions = useCallback((patch: Partial<AudioPerformanceOptions>) => {
    setAudioOptions((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateStyle = useCallback((patch: Partial<RenderStyleOptions>) => {
    setStyleOptions((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateExportConfig = useCallback((patch: Partial<ExportConfig>) => {
    setExportConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRandomizeAll = useCallback(() => {
    const nextSeed = Math.floor(Math.random() * 9999) + 1;
    const randomScale = SCALE_TYPES[nextSeed % SCALE_TYPES.length];
    const randomProg = PROGRESSION_IDS[nextSeed % PROGRESSION_IDS.length];
    const randomCaged = CAGED_SUBMODES[nextSeed % CAGED_SUBMODES.length];
    setConfig((prev) => ({
      ...prev,
      root: 'auto',
      quality: 'auto',
      scaleType:
        prev.category === 'diatonic' || prev.category === 'caged'
          ? randomScale
          : prev.scaleType,
      progressionId: prev.category === 'progression' ? randomProg : prev.progressionId,
      cagedSubMode: prev.category === 'caged' ? randomCaged : prev.cagedSubMode,
      voicingType: 'auto',
      stringGroup: 'auto',
      seed: nextSeed,
    }));
    playTimeRef.current = 0;
    setCurrentTime(0);
  }, []);

  const handleSelectStep = useCallback(
    (idx: number, forceAudition = false) => {
      const clampedIdx = Math.max(0, Math.min(walk.steps.length - 1, idx));
      const fromIdx = Math.max(0, Math.min(walk.steps.length - 1, activeStepIdxRef.current));
      const fromTime = timeline.settledTimeForStep(fromIdx);
      const targetTime = timeline.settledTimeForStep(clampedIdx);
      const shouldAudition = audioEnabled || forceAudition;

      cancelManualTransition();
      setIsPlaying(false);
      activeStepIdxRef.current = clampedIdx;
      playTimeRef.current = targetTime;

      const glideSec =
        fromIdx !== clampedIdx
          ? Math.max(0.24, Math.min(0.46, timeline.transitionDuration))
          : 0;
      const holdSec = shouldAudition ? timeline.stepDuration : glideSec > 0 ? Math.min(0.45, timeline.holdDuration) : 0;

      if (glideSec <= 0 && holdSec <= 0) {
        setCurrentTime(targetTime);
        return;
      }

      const startMs = performance.now();
      let auditioned = false;

      const triggerAuditionOnce = () => {
        if (auditioned || !shouldAudition) return;
        auditioned = true;
        auditionVoicing(
          walk.steps[clampedIdx],
          walk.seed + clampedIdx * 19,
          timeline.stepDuration,
          audioOptions,
        );
      };

      if (glideSec === 0) {
        triggerAuditionOnce();
      }

      const stepTick = (now: number) => {
        const elapsed = (now - startMs) / 1000;

        if (glideSec > 0 && elapsed < glideSec) {
          const raw = clamp01(elapsed / glideSec);
          const eased = easeInOutCubic(raw);
          const displayTime = lerp(fromTime, targetTime, eased);
          setManualStepState({
            stepIndex: clampedIdx,
            prevIndex: fromIdx,
            transitionT: raw,
            easedT: eased,
            holdT: 0,
            inTransition: true,
            globalT: clamp01(displayTime / Math.max(1e-6, timeline.totalDuration)),
            currentTime: displayTime,
          });
          manualRafRef.current = requestAnimationFrame(stepTick);
          return;
        }

        // Landed on target chord: trigger plucked audition and run synchronized hold / pulse animation
        triggerAuditionOnce();
        const holdElapsed = Math.max(0, elapsed - glideSec);

        if (holdElapsed < holdSec) {
          const liveTime = Math.min(timeline.totalDuration, targetTime + holdElapsed);
          setManualStepState({
            stepIndex: clampedIdx,
            prevIndex: fromIdx,
            transitionT: 1,
            easedT: 1,
            holdT: clamp01(holdElapsed / Math.max(0.05, timeline.holdDuration)),
            inTransition: false,
            globalT: clamp01(liveTime / Math.max(1e-6, timeline.totalDuration)),
            currentTime: liveTime,
          });
          manualRafRef.current = requestAnimationFrame(stepTick);
          return;
        }

        // Animation complete: settle cleanly at targetTime
        manualRafRef.current = null;
        setManualStepState(null);
        playTimeRef.current = targetTime;
        setCurrentTime(targetTime);
      };

      manualRafRef.current = requestAnimationFrame(stepTick);
    },
    [walk, timeline, audioEnabled, audioOptions, cancelManualTransition],
  );

  const handleTogglePlay = useCallback(() => {
    cancelManualTransition();
    setIsPlaying((prev) => {
      const willPlay = !prev;
      if (willPlay && playTimeRef.current >= timeline.totalDuration - 0.08) {
        playTimeRef.current = 0;
        setCurrentTime(0);
      }
      return willPlay;
    });
  }, [timeline.totalDuration, cancelManualTransition]);

  const handleRestart = useCallback(() => {
    cancelManualTransition();
    playTimeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
    setRestartCounter((c) => c + 1);
  }, [cancelManualTransition]);

  const handlePrevStep = useCallback(() => {
    const cur = activeStepIdxRef.current;
    const prevIdx = cur > 0 ? cur - 1 : walk.steps.length - 1;
    handleSelectStep(prevIdx);
  }, [walk.steps.length, handleSelectStep]);

  const handleNextStep = useCallback(() => {
    const cur = activeStepIdxRef.current;
    const nextIdx = (cur + 1) % walk.steps.length;
    handleSelectStep(nextIdx);
  }, [walk.steps.length, handleSelectStep]);

  const handleScrub = useCallback(
    (t: number) => {
      cancelManualTransition();
      setIsPlaying(false);
      playTimeRef.current = t;
      setCurrentTime(t);
    },
    [cancelManualTransition],
  );

  // Keyboard shortcuts (Space = Play/Pause, Left/Right = Step)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleNextStep();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handlePrevStep();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleNextStep, handlePrevStep]);

  const handleExportVideo = useCallback(async () => {
    if (exportStatus.active) return;
    setIsPlaying(false);
    const controller = new AbortController();
    abortExportRef.current = controller;

    const width = exportConfig.resolution === '1080p' ? 1080 : 720;
    const height = exportConfig.resolution === '1080p' ? 1920 : 1280;

    setExportStatus({
      active: true,
      progress: 0,
      message: `Recording ${width}×${height} @ ${exportConfig.fps}fps…`,
      error: null,
    });

    try {
      const result = await exportWalkVideo(
        walk,
        timeline,
        {
          width,
          height,
          fps: exportConfig.fps,
          includeAudio: exportConfig.includeAudio,
          audioOptions,
          style: styleOptions,
        },
        (p) => {
          setExportStatus((prev) => ({ ...prev, progress: p }));
        },
        controller.signal,
      );
      setExportStatus({
        active: false,
        progress: 1,
        message: `Saved ${result.filename}`,
        error: null,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed.';
      setExportStatus({
        active: false,
        progress: 0,
        message: '',
        error: msg === 'Export cancelled.' ? null : msg,
      });
    } finally {
      abortExportRef.current = null;
    }
  }, [exportStatus.active, exportConfig, walk, timeline, audioOptions, styleOptions]);

  const handleCancelExport = useCallback(() => {
    abortExportRef.current?.abort();
  }, []);

  const handleExportPng = useCallback(async () => {
    try {
      setExportStatus({
        active: false,
        progress: 0,
        message: 'Rendering 1080×1920 PNG…',
        error: null,
      });
      await exportFramePng(walk, stepState, styleOptions, 1080, 1920);
      setExportStatus({
        active: false,
        progress: 0,
        message: `Saved step ${stepState.stepIndex + 1} frame (1080×1920 PNG)`,
        error: null,
      });
    } catch (err) {
      setExportStatus({
        active: false,
        progress: 0,
        message: '',
        error: err instanceof Error ? err.message : 'Could not save PNG frame.',
      });
    }
  }, [walk, stepState, styleOptions]);

  const handleExportWav = useCallback(() => {
    try {
      exportWalkWav(walk, timeline, audioOptions);
      setExportStatus({
        active: false,
        progress: 0,
        message: `Downloaded ${walk.chordName} (${PLAY_PATTERN_LABELS[audioOptions.pattern]}) audio (.wav)`,
        error: null,
      });
    } catch (err) {
      setExportStatus({
        active: false,
        progress: 0,
        message: '',
        error: err instanceof Error ? err.message : 'Could not synthesize WAV audio.',
      });
    }
  }, [walk, timeline, audioOptions]);

  return (
    <div className="min-h-screen bg-white text-zinc-950 flex flex-col">
      {/* Top Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-zinc-200">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#studio"
            className="text-lg font-bold tracking-tight text-zinc-950 whitespace-nowrap shrink-0"
          >
            Chordwalk
          </a>

          {/* Zone 2: Concise single-line text links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-500"
          >
            <a
              href="#studio"
              className="hover:text-zinc-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Studio
            </a>
            <a
              href="#voicings"
              className="hover:text-zinc-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Voicings
            </a>
            <a
              href="#theory"
              className="hover:text-zinc-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Playing Guide
            </a>
          </nav>

          {/* Zone 3: Single primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={exportStatus.active ? handleCancelExport : handleExportVideo}
              className="h-9 px-4 rounded-md bg-zinc-950 text-white text-xs font-medium hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950"
            >
              {exportStatus.active
                ? `Recording ${Math.round(exportStatus.progress * 100)}%`
                : 'Export Video'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-6">
        {/* Compact Editorial Intro Header */}
        <section id="studio" className="pt-10 pb-8 border-b border-zinc-200 scroll-mt-20">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 text-balance">
                Vertical Guitar Chord Walk Studio
              </h1>
              <p className="text-sm sm:text-[15px] text-zinc-500 leading-relaxed">
                Generate exact Drop-2, Drop-3, Triad inversions, Diatonic Harmonized Scales,
                Voice-Led Progressions, and CAGED &amp; Scale Box walks across the fretboard —
                with voice-leading trails, arpeggio light-up, and 9:16 export.
              </p>
            </div>
            <div className="text-xs font-mono text-zinc-500 tabular-nums shrink-0">
              Space to play · ← / → to step
            </div>
          </div>
        </section>

        {/* Primary Full-Width Enlarged Interactive Fretboard Stage */}
        <section className="py-10">
          <StagePreview
            walk={walk}
            timeline={timeline}
            stepState={stepState}
            performanceEvents={performanceEvents}
            audioOptions={audioOptions}
            styleOptions={styleOptions}
            isPlaying={isPlaying}
            isAnimating={manualStepState !== null}
            suppressPluckEvents={Boolean(manualStepState?.inTransition)}
            audioEnabled={audioEnabled}
            onTogglePlay={handleTogglePlay}
            onRestart={handleRestart}
            onPrevStep={handlePrevStep}
            onNextStep={handleNextStep}
            onSelectStep={(idx) => handleSelectStep(idx)}
            onScrub={handleScrub}
            onToggleAudio={() => setAudioEnabled((a) => !a)}
            onChangeTheme={(theme: CanvasTheme) => handleUpdateStyle({ theme })}
            onChangeLabelMode={(labelMode: DotLabelMode) => handleUpdateStyle({ labelMode })}
          />
        </section>

        {/* Below-the-Fold Tabular Voicing Breakdown */}
        <VoicingTable
          walk={walk}
          activeStepIndex={stepState.stepIndex}
          onSelectAndAudition={(idx) => handleSelectStep(idx, true)}
        />

        {/* Dynamic Context-Aware Playing & Theory Guide */}
        <TheoryGuide walk={walk} audioOptions={audioOptions} />
      </main>

      {/* Expandable Floating Settings Pill */}
      <FloatingControlPill
        walk={walk}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        expanded={settingsExpanded}
        onToggleExpanded={setSettingsExpanded}
        config={config}
        resolvedVoicing={walk.voicingType}
        bpm={bpm}
        transitionRatio={transitionRatio}
        audioOptions={audioOptions}
        styleOptions={styleOptions}
        exportConfig={exportConfig}
        tuningError={tuningError}
        exportStatus={exportStatus}
        onUpdateConfig={handleUpdateConfig}
        onChangeBpm={setBpm}
        onChangeTransitionRatio={setTransitionRatio}
        onUpdateAudioOptions={handleUpdateAudioOptions}
        onUpdateStyle={handleUpdateStyle}
        onUpdateExportConfig={handleUpdateExportConfig}
        onRandomizeAll={handleRandomizeAll}
        onExportVideo={handleExportVideo}
        onCancelExport={handleCancelExport}
        onExportPng={handleExportPng}
        onExportWav={handleExportWav}
      />

      {/* Quiet Minimal Footer with floating pill clearance */}
      <footer className="border-t border-zinc-200 pb-20">
        <div className="max-w-[1280px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <span>Chordwalk · Minimalist Guitar Voicing &amp; 9:16 Video Studio</span>
          <span className="font-mono">
            Karplus-Strong Synthesis · 24-Fret Exact Projection
          </span>
        </div>
      </footer>
    </div>
  );
}

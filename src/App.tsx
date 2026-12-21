/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, Compass, ArrowLeft, Activity, Sparkles, FileDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AudioSourceTab,
  BarFormCount,
  CagedPosition,
  ChordQuality,
  FretRangeMax,
  LabelMode,
  PitchClass,
  ProgressionMode,
  SoloConceptId,
  StringSetFilter,
  TimelineChord,
} from './types/music';
import {
  SOLO_CONCEPT_OPTIONS,
  buildProgression,
  computeSoloFretboardMap,
  generateTheoryAndTabLick,
} from './engine/musicTheory';
import { BackingTrackSequencer, playLickSequence } from './engine/audioSynth';
import { SongHarmonicAnalysis, compactSongToBarForm } from './engine/chordDetection';
import { DEFAULT_SYNTH_STEMS, SynthStemLevels } from './engine/stemMixer';
import {
  PaywallTriggerReason,
  isConceptFree,
  isKeyFree,
  readProUnlocked,
  setProUnlockedStorage,
} from './config/billing';
import { StudioControlBar } from './components/StudioControlBar';
import { InteractiveFretboard } from './components/InteractiveFretboard';
import { ProgressionTimeline } from './components/ProgressionTimeline';
import { TheoryTabCard } from './components/TheoryTabCard';
import { LickFloatingPill, LickSpeed } from './components/LickFloatingPill';
import { AudioSourceHub } from './components/AudioSourceHub';
import { StudioTour } from './components/StudioTour';
import { ChromaticTunerModal } from './components/ChromaticTunerModal';
import { FretCheatLogo } from './components/FretCheatLogo';
import { PaywallModal } from './components/PaywallModal';
import { LandingPage } from './components/LandingPage';
import { CheatSheetPage } from './components/CheatSheetPage';
import { FretPathSheet } from './types/fretPath';
import {
  buildSheetFromStudio,
  consumeTransferredSheet,
  saveTransferredSheet,
} from './engine/fretPathAdapter';
import { SoftSignupModal, SoftSignupReason } from './components/SoftSignupModal';
import { supabase } from './lib/supabase';
import { trackAnalytics } from './lib/analytics';

type AppRoute = 'home' | 'studio' | 'cheatsheet' | 'auth-callback';

function parseInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/cheatsheet') return 'cheatsheet';
  if (path === '/studio') return 'studio';
  if (path === '/auth/callback') return 'auth-callback';
  return 'home';
}

const KEY_PARAM_MAP: Record<string, PitchClass> = {
  C: 0,
  'C#': 1,
  DB: 1,
  D: 2,
  'D#': 3,
  EB: 3,
  E: 4,
  F: 5,
  'F#': 6,
  GB: 6,
  G: 7,
  'G#': 8,
  AB: 8,
  A: 9,
  'A#': 10,
  BB: 10,
  B: 11,
};

function parseStudioQueryConcept(raw: string | null): SoloConceptId | null {
  if (!raw) return null;
  const normalized = raw.toLowerCase().trim();
  if (normalized === 'minor-pentatonic' || normalized === 'pentatonic') {
    return 'minor_major_pentatonic';
  }
  const found = SOLO_CONCEPT_OPTIONS.find(
    (c) => c.id === raw || c.id.replace(/_/g, '-') === normalized
  );
  return found ? found.id : null;
}

export default function App() {
  // Core harmonic & fretboard state (default Key of A, 12-Bar Blues, Mixolydian Triad Pairs)
  const [keyRoot, setKeyRoot] = useState<PitchClass>(9); // A
  const [progressionMode, setProgressionMode] = useState<ProgressionMode>('12-bar');
  const [soloConcept, setSoloConcept] = useState<SoloConceptId>('mixolydian_triad_pairs');
  const [labelMode, setLabelMode] = useState<LabelMode>('degrees');
  const [stringSet, setStringSet] = useState<StringSetFilter>('all');
  const [cagedBox, setCagedBox] = useState<CagedPosition>(1);
  const [fretMax, setFretMax] = useState<FretRangeMax>(15);

  // Playback & progression sync state
  const [activeTab, setActiveTab] = useState<AudioSourceTab>('synth');
  const [synthPlaying, setSynthPlaying] = useState(false);
  const [bpm, setBpm] = useState(96);
  const [feel, setFeel] = useState<'shuffle' | 'straight'>('shuffle');
  const [chordLock, setChordLock] = useState(false);
  const [activeBarIndex, setActiveBarIndex] = useState(0);
  const [activeBeat, setActiveBeat] = useState(0);

  // Detected / Compacted song timeline chords (from MP3 upload, YouTube mapping, or Live Mic)
  const [detectedChords, setDetectedChords] = useState<TimelineChord[]>([]);
  const [songAnalysis, setSongAnalysis] = useState<SongHarmonicAnalysis | null>(null);
  const [compactBarCount, setCompactBarCount] = useState<BarFormCount>(12);
  const [ytAutoLoopEnabled, setYtAutoLoopEnabled] = useState(true);
  const [ytBar1Offset, setYtBar1Offset] = useState(0);

  // Landing -> Studio popup visibility + modal, lick playback, tour, tuner & lateral sidebar state
  const [route, setRoute] = useState<AppRoute>(() => parseInitialRoute());
  const [cheatsheetDraft, setCheatsheetDraft] = useState<FretPathSheet | null>(() =>
    consumeTransferredSheet()
  );
  const [studioOpen, setStudioOpen] = useState(() => parseInitialRoute() === 'studio');
  const [lickPopupOpen, setLickPopupOpen] = useState(false);
  const [lickVariation, setLickVariation] = useState(0);
  const [lickPlaying, setLickPlaying] = useState(false);
  const [lickSpeed, setLickSpeed] = useState<LickSpeed>(1);
  const [lickLoop, setLickLoop] = useState(false);
  const [activeLickStepIdx, setActiveLickStepIdx] = useState<number | null>(null);
  const [showLickOnFretboard, setShowLickOnFretboard] = useState(false);
  const [audioDrawerOpen, setAudioDrawerOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tunerOpen, setTunerOpen] = useState(false);
  const [synthStems, setSynthStems] = useState<SynthStemLevels>({ ...DEFAULT_SYNTH_STEMS });
  const [isPro, setIsPro] = useState<boolean>(() => readProUnlocked());
  const [paywallReason, setPaywallReason] = useState<PaywallTriggerReason | null>(null);
  const [softSignupReason, setSoftSignupReason] = useState<SoftSignupReason | null>(null);
  const [studioToast, setStudioToast] = useState<string | null>(null);

  // Sequencer & lick cancel references
  const sequencerRef = useRef<BackingTrackSequencer | null>(null);
  const lickCancelRef = useRef<(() => void) | null>(null);
  const lickLoopTimerRef = useRef<number | null>(null);
  const lickLoopRef = useRef(lickLoop);
  lickLoopRef.current = lickLoop;
  const chordLockRef = useRef(chordLock);
  chordLockRef.current = chordLock;

  // Build active progression list
  const activeProgression = useMemo(() => {
    if (progressionMode === 'detected' && detectedChords.length > 0) {
      return detectedChords;
    }
    return buildProgression(keyRoot, progressionMode === 'detected' ? '12-bar' : progressionMode);
  }, [keyRoot, progressionMode, detectedChords]);

  const safeBarIndex = activeBarIndex < activeProgression.length ? activeBarIndex : 0;
  const activeChord = activeProgression[safeBarIndex] ?? activeProgression[0];

  // Initialize BackingTrackSequencer once
  useEffect(() => {
    const seq = new BackingTrackSequencer({
      onBeatTick: (barIdx, beatIdx) => {
        setActiveBeat(beatIdx);
        if (!chordLockRef.current) {
          setActiveBarIndex(barIdx);
        }
      },
    });
    sequencerRef.current = seq;
    return () => {
      seq.stop();
    };
  }, []);

  // Keep sequencer config synchronized
  useEffect(() => {
    sequencerRef.current?.updateConfig({
      bpm,
      feel,
      chordLock,
      progression: activeProgression,
      activeBarIndex: safeBarIndex,
      stemVolumes: synthStems,
    });
  }, [bpm, feel, chordLock, activeProgression, safeBarIndex, synthStems]);

  const handleToggleSynth = useCallback(() => {
    const seq = sequencerRef.current;
    if (!seq) return;
    if (synthPlaying) {
      seq.stop();
      setSynthPlaying(false);
    } else {
      seq.start(safeBarIndex);
      setSynthPlaying(true);
    }
  }, [synthPlaying, safeBarIndex]);

  // Stop synth if user switches away to MP3 or YouTube tab
  const handleChangeTab = (tab: AudioSourceTab) => {
    if (tab !== 'synth' && synthPlaying) {
      sequencerRef.current?.stop();
      setSynthPlaying(false);
    }
    setActiveTab(tab);
  };

  // Fretboard harmonic computation & dynamic lick
  const fretboardMap = useMemo(
    () => computeSoloFretboardMap(keyRoot, activeChord, soloConcept),
    [keyRoot, activeChord, soloConcept]
  );

  const activeConceptObj = useMemo(
    () => SOLO_CONCEPT_OPTIONS.find((c) => c.id === soloConcept) ?? SOLO_CONCEPT_OPTIONS[0],
    [soloConcept]
  );

  const theoryLickCard = useMemo(
    () => generateTheoryAndTabLick(keyRoot, activeChord, soloConcept, lickVariation, stringSet),
    [keyRoot, activeChord, soloConcept, lickVariation, stringSet]
  );

  const stopLickPlayback = useCallback(() => {
    if (lickLoopTimerRef.current !== null) {
      window.clearTimeout(lickLoopTimerRef.current);
      lickLoopTimerRef.current = null;
    }
    if (lickCancelRef.current) {
      lickCancelRef.current();
      lickCancelRef.current = null;
    }
    setLickPlaying(false);
    setActiveLickStepIdx(null);
  }, []);

  // Stop lick playback if key, active chord, or solo concept changes
  useEffect(() => {
    stopLickPlayback();
  }, [keyRoot, activeChord.id, soloConcept, stopLickPlayback]);

  useEffect(() => {
    return () => {
      if (lickLoopTimerRef.current !== null) window.clearTimeout(lickLoopTimerRef.current);
      if (lickCancelRef.current) lickCancelRef.current();
    };
  }, []);

  const startLickRun = useCallback(() => {
    const effectiveBpm = Math.max(35, Math.round(bpm * lickSpeed));
    setShowLickOnFretboard(true);
    setLickPlaying(true);
    lickCancelRef.current = playLickSequence(
      theoryLickCard.tabNotes,
      effectiveBpm,
      (idx) => setActiveLickStepIdx(idx),
      () => {
        lickCancelRef.current = null;
        if (lickLoopRef.current) {
          setActiveLickStepIdx(null);
          lickLoopTimerRef.current = window.setTimeout(() => {
            lickLoopTimerRef.current = null;
            if (lickLoopRef.current) {
              startLickRun();
            } else {
              setLickPlaying(false);
            }
          }, 220);
        } else {
          setLickPlaying(false);
          setActiveLickStepIdx(null);
        }
      }
    );
  }, [theoryLickCard.tabNotes, bpm, lickSpeed]);

  const handleTogglePlayLick = useCallback(() => {
    if (lickPlaying) {
      stopLickPlayback();
      return;
    }
    startLickRun();
  }, [lickPlaying, stopLickPlayback, startLickRun]);

  const handleGenerateNewLick = useCallback(() => {
    if (!isPro) {
      setPaywallReason('lick-pro');
      return;
    }
    stopLickPlayback();
    setLickVariation((v) => v + 1);
    setShowLickOnFretboard(true);
  }, [isPro, stopLickPlayback]);

  const handleCycleLickSpeed = useCallback(() => {
    if (!isPro) {
      setPaywallReason('lick-pro');
      return;
    }
    stopLickPlayback();
    setLickSpeed((prev) => (prev === 1 ? 0.75 : prev === 0.75 ? 0.5 : 1));
  }, [isPro, stopLickPlayback]);

  // Sync from MP3 or YouTube playback timer
  const handlePlaybackTimeSync = useCallback(
    (timeSec: number) => {
      if (chordLockRef.current) return;

      if (activeTab === 'mp3') {
        if (songAnalysis && detectedChords.length > 0) {
          const elapsed = Math.max(0, timeSec - songAnalysis.barOffsetSec);
          const barIdx = Math.floor(elapsed / songAnalysis.barSec) % detectedChords.length;
          const beatIdx = Math.floor((elapsed % songAnalysis.barSec) / (songAnalysis.barSec / 4)) % 4;
          setActiveBarIndex(barIdx);
          setActiveBeat(beatIdx);
          return;
        }
      }

      if (activeTab === 'mp3' || (activeTab === 'youtube' && !ytAutoLoopEnabled)) {
        if (detectedChords.length === 0) return;
        let matchIdx = 0;
        for (let i = 0; i < detectedChords.length; i++) {
          const ch = detectedChords[i];
          const start = ch.startTime ?? 0;
          const end = ch.endTime ?? Number.POSITIVE_INFINITY;
          if (timeSec >= start && timeSec < end) {
            matchIdx = i;
            break;
          }
          if (timeSec >= start) {
            matchIdx = i;
          }
        }
        setActiveBarIndex(matchIdx);
        return;
      }

      if (activeTab === 'youtube' && ytAutoLoopEnabled) {
        const barSec = (60 / bpm) * 4;
        const elapsed = Math.max(0, timeSec - ytBar1Offset);
        const totalBars = activeProgression.length || 12;
        const barIdx = Math.floor(elapsed / barSec) % totalBars;
        const beatIdx = Math.floor((elapsed % barSec) / (60 / bpm)) % 4;
        setActiveBarIndex(barIdx);
        setActiveBeat(beatIdx);
      }
    },
    [activeTab, ytAutoLoopEnabled, detectedChords, songAnalysis, bpm, ytBar1Offset, activeProgression.length]
  );

  const handleSongAnalyzed = useCallback(
    (analysis: SongHarmonicAnalysis) => {
      setSongAnalysis(analysis);
      const compacted = compactSongToBarForm(analysis, compactBarCount);
      setDetectedChords(compacted);
      setKeyRoot(analysis.detectedKeyRoot);
      setBpm(analysis.bpm);
      setFeel(analysis.feel);
      setProgressionMode('detected');
      setActiveBarIndex(0);
    },
    [compactBarCount]
  );

  const handleChangeCompactBarCount = useCallback(
    (bars: BarFormCount) => {
      setCompactBarCount(bars);
      if (!songAnalysis) return;
      const compacted = compactSongToBarForm(songAnalysis, bars);
      setDetectedChords(compacted);
      setProgressionMode('detected');
      setActiveBarIndex(0);
    },
    [songAnalysis]
  );

  const handleTurnSongIntoBacking = useCallback(
    (detectedBpm: number, detectedFeel: 'shuffle' | 'straight', detectedKeyRoot: PitchClass) => {
      if (detectedChords.length === 0) return;
      setKeyRoot(detectedKeyRoot);
      setProgressionMode('detected');
      setBpm(detectedBpm);
      setFeel(detectedFeel);
      setActiveBarIndex(0);
      setActiveTab('synth');

      const seq = sequencerRef.current;
      if (seq) {
        seq.stop();
        seq.updateConfig({
          bpm: detectedBpm,
          feel: detectedFeel,
          chordLock,
          progression: detectedChords,
          activeBarIndex: 0,
          stemVolumes: synthStems,
        });
        seq.start(0);
        setSynthPlaying(true);
      }
    },
    [detectedChords, chordLock, synthStems]
  );

  const handleYtMapCustomChord = (timeSec: number, root: PitchClass, quality: ChordQuality) => {
    setSongAnalysis(null);
    setYtAutoLoopEnabled(false);
    setDetectedChords((prev) => {
      const next = [
        ...prev,
        {
          id: `yt-${Date.now()}`,
          barNumber: prev.length + 1,
          roman: 'Custom',
          root,
          quality,
          startTime: timeSec,
        },
      ].sort((a, b) => (a.startTime ?? 0) - (b.startTime ?? 0));

      return next.map((item, idx) => ({
        ...item,
        barNumber: idx + 1,
        endTime: next[idx + 1]?.startTime ?? undefined,
      }));
    });
    setProgressionMode('detected');
  };

  const handleLiveMicChordDetected = useCallback(
    (root: PitchClass, quality: ChordQuality) => {
      if (chordLockRef.current) return;
      setSongAnalysis(null);
      const liveChord: TimelineChord = {
        id: 'live-mic',
        barNumber: 1,
        roman: 'Live Mic',
        root,
        quality,
      };
      setDetectedChords([liveChord]);
      setProgressionMode('detected');
      setActiveBarIndex(0);
    },
    []
  );

  const handleUpdateDetectedChord = (id: string, root: PitchClass, quality: ChordQuality) => {
    setDetectedChords((prev) =>
      prev.map((c) => (c.id === id ? { ...c, root, quality } : c))
    );
  };

  const handleDeleteDetectedChord = (id: string) => {
    setDetectedChords((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      return filtered.map((c, idx) => ({
        ...c,
        barNumber: idx + 1,
        endTime: filtered[idx + 1]?.startTime ?? undefined,
      }));
    });
  };

  const handleSelectTimelineChord = (index: number) => {
    setActiveBarIndex(index);
    if (synthPlaying) {
      sequencerRef.current?.jumpToBar(index);
    }
  };

  // Sync URL navigation cleanly across /, /studio, and /cheatsheet
  const navigateTo = useCallback((nextRoute: AppRoute, push = true) => {
    setRoute(nextRoute);
    setStudioOpen(nextRoute === 'studio');
    if (nextRoute === 'studio') trackAnalytics('studio_opened');
    if (push && typeof window !== 'undefined') {
      const targetPath =
        nextRoute === 'home'
          ? '/'
          : nextRoute === 'auth-callback'
            ? '/auth/callback'
            : `/${nextRoute}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseInitialRoute();
      setRoute(parsed);
      setStudioOpen(parsed === 'studio');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const metadata =
      route === 'studio'
        ? {
            title: 'FretCheat Studio — Live Chord-Tone Fretboard',
            description: 'Open the live guitar studio with realtime chord detection, lick paths, synth stems, and no account required.',
            url: 'https://www.fretcheat.app/studio',
          }
        : route === 'cheatsheet'
          ? {
              title: 'FretCheat Cheat Sheet — Printable Fret-Path Poster',
              description: 'Create, preview, export, and print exact guitar fret-path cheat sheets.',
              url: 'https://www.fretcheat.app/cheatsheet',
            }
          : {
              title: 'FretCheat — See Chord Tones Across the Fretboard',
              description: 'Practice guitar with real-time chord detection, exact chord-tone fretboard maps, backing stems, lick paths, and printable fret-path cheat sheets.',
              url: 'https://www.fretcheat.app/',
            };
    document.title = metadata.title;
    const ensureMeta = (selector: string, attr: 'name' | 'property', value: string) => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | null;
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attr, value);
        document.head.appendChild(element);
      }
      return element;
    };
    ensureMeta('meta[name="description"]', 'name', 'description').setAttribute('content', metadata.description);
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = metadata.url;
    ensureMeta('meta[property="og:title"]', 'property', 'og:title').setAttribute('content', metadata.title);
    ensureMeta('meta[property="og:description"]', 'property', 'og:description').setAttribute('content', metadata.description);
    ensureMeta('meta[property="og:url"]', 'property', 'og:url').setAttribute('content', metadata.url);
  }, [route]);

  useEffect(() => {
    if (route !== 'auth-callback' || !supabase) return;
    const code = new URLSearchParams(window.location.search).get('code');
    if (!code) {
      navigateTo('home');
      return;
    }
    supabase.auth
      .exchangeCodeForSession(code)
      .then(({ error }) => {
        if (error) throw error;
        trackAnalytics('signup_completed');
        const returnTo =
          window.localStorage.getItem('fretcheat_auth_return_to') || '/studio';
        window.localStorage.removeItem('fretcheat_auth_return_to');
        window.history.replaceState({}, '', returnTo);
        const nextRoute = parseInitialRoute();
        setRoute(nextRoute);
        setStudioOpen(nextRoute === 'studio');
      })
      .catch(() => navigateTo('home'));
  }, [route, navigateTo]);

  // Hydrate /studio?key=E&concept=minor-pentatonic&bpm=92 (e.g. from poster QR scans)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (parseInitialRoute() === 'studio' && params.toString() === '') {
      try {
        const draft = JSON.parse(window.localStorage.getItem('fretcheat_studio_draft') ?? 'null');
        if (draft && typeof draft.keyRoot === 'number') setKeyRoot(draft.keyRoot);
        if (draft?.soloConcept) setSoloConcept(draft.soloConcept);
        if (typeof draft?.bpm === 'number') setBpm(draft.bpm);
        if (draft?.stringSet) setStringSet(draft.stringSet);
        if (typeof draft?.fretMax === 'number') setFretMax(draft.fretMax);
      } catch {
        // Ignore malformed draft data.
      }
    }
    const keyParam = params.get('key');
    const conceptParam = params.get('concept');
    const bpmParam = params.get('bpm');
    const stringSetParam = params.get('stringSet');
    if (keyParam) {
      const pc = KEY_PARAM_MAP[keyParam.trim().toUpperCase().replace('♯', '#').replace('♭', 'B')];
      if (pc !== undefined) setKeyRoot(pc);
    }
    const conceptMatch = parseStudioQueryConcept(conceptParam);
    if (conceptMatch) setSoloConcept(conceptMatch);
    if (bpmParam) {
      const n = Number(bpmParam);
      if (Number.isFinite(n) && n >= 40 && n <= 220) setBpm(Math.round(n));
    }
    const validStringSets: StringSetFilter[] = ['all', '1-3', '2-4', '3-5', '4-6', 'caged'];
    if (stringSetParam && validStringSets.includes(stringSetParam as StringSetFilter)) {
      setStringSet(stringSetParam as StringSetFilter);
    }
  }, []);

  const handleShareStudio = useCallback(async () => {
    const keyName = Object.entries(KEY_PARAM_MAP).find(([, value]) => value === keyRoot)?.[0] ?? 'A';
    const params = new URLSearchParams({
      key: keyName,
      concept: soloConcept,
      bpm: String(bpm),
      stringSet,
    });
    const shareUrl = `${window.location.origin}/studio?${params.toString()}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStudioToast('Studio link copied');
      trackAnalytics('share_link_copied');
    } catch {
      setStudioToast('Could not copy the studio link');
    }
  }, [keyRoot, soloConcept, bpm, stringSet]);

  useEffect(() => {
    if (!studioToast) return;
    const timer = window.setTimeout(() => setStudioToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [studioToast]);

  useEffect(() => {
    if (!studioOpen) return;
    const draft = { keyRoot, soloConcept, bpm, stringSet, fretMax };
    try {
      window.localStorage.setItem('fretcheat_studio_draft', JSON.stringify(draft));
    } catch {
      // Draft persistence is best-effort.
    }
  }, [studioOpen, keyRoot, soloConcept, bpm, stringSet, fretMax]);

  useEffect(() => {
    if (!studioOpen || !supabase) return;
    let cancelled = false;
    let timer: number | null = null;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && data.session) return;
      const dismissedAt = Number(window.localStorage.getItem('fretcheat_signup_dismissed_at') ?? '0');
      if (Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000) return;
      timer = window.setTimeout(() => {
        setSoftSignupReason('save-sheet');
        trackAnalytics('signup_modal_shown');
      }, 180_000);
    });
    return () => {
      cancelled = true;
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [studioOpen]);

  const handleCloseStudio = useCallback(() => {
    if (synthPlaying) {
      sequencerRef.current?.stop();
      setSynthPlaying(false);
    }
    stopLickPlayback();
    setShowLickOnFretboard(false);
    setLickPopupOpen(false);
    setAudioDrawerOpen(false);
    setTourOpen(false);
    setTunerOpen(false);
    navigateTo('home');
  }, [synthPlaying, stopLickPlayback, navigateTo]);

  const handleExportCheatSheet = useCallback(() => {
    if (synthPlaying) {
      sequencerRef.current?.stop();
      setSynthPlaying(false);
    }
    stopLickPlayback();
    setLickPopupOpen(false);
    const generated = buildSheetFromStudio({
      keyRoot,
      activeChord,
      soloConcept,
      conceptTitle: activeConceptObj.name,
      bpm,
      card: theoryLickCard,
    });
    saveTransferredSheet(generated);
    setCheatsheetDraft(generated);
    trackAnalytics('cheatsheet_exported');
    navigateTo('cheatsheet');
  }, [
    synthPlaying,
    stopLickPlayback,
    keyRoot,
    activeChord,
    soloConcept,
    activeConceptObj.name,
    bpm,
    theoryLickCard,
    navigateTo,
  ]);

  if (route === 'cheatsheet') {
    return (
      <CheatSheetPage
        initialSheet={cheatsheetDraft}
        onNavigateHome={() => navigateTo('home')}
        onOpenStudio={() => navigateTo('studio')}
      />
    );
  }

  return (
    <>
      {/* Main Landing Page */}
      <LandingPage
        onStartPlaying={() => navigateTo('studio')}
        onOpenCheatSheet={() => navigateTo('cheatsheet')}
        onOpenProUpgrade={() => setPaywallReason('upgrade')}
        isPro={isPro}
      />

      {/* Full-Screen Interactive Studio Popup when user clicks "Start Playing" */}
      <AnimatePresence>
        {studioOpen && (
          <motion.div
            key="harmonic-studio-popup"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 overflow-y-auto bg-[#ECECE8] flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="FretCheat Interactive Studio"
          >
            {/* Subtle monochrome ambient blobs behind frosted glass sections */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
              <div className="absolute -top-32 left-1/4 w-[540px] h-[540px] rounded-full bg-white/85 blur-3xl" />
              <div className="absolute top-1/3 -right-24 w-[460px] h-[460px] rounded-full bg-[#D8D8D4]/70 blur-3xl" />
              <div className="absolute -bottom-32 left-10 w-[500px] h-[500px] rounded-full bg-[#DEDED9]/75 blur-3xl" />
            </div>

            {/* Clean 3-Zone Glassmorphic Studio Top Bar */}
            <header className="w-full border-b border-black/[0.08] bg-white/75 backdrop-blur-xl sticky top-0 z-40">
              <div className="max-w-[1320px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
                {/* Zone 1: Brand Logo */}
                <button
                  type="button"
                  onClick={handleCloseStudio}
                  aria-label="FretCheat Home"
                  className="inline-flex items-center shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
                >
                  <FretCheatLogo size="md" />
                </button>

                {/* Zone 2: Single-line Nav Links */}
                <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5A5A57]">
                  <a
                    href="#progression"
                    className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0"
                  >
                    Progression
                  </a>
                  <a
                    href="#fretboard"
                    className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0"
                  >
                    Fretboard
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setShowLickOnFretboard(true);
                      setLickPopupOpen(true);
                    }}
                    className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Lick & Tip
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioDrawerOpen((v) => !v)}
                    className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Audio Hub
                  </button>
                  <a
                    href="#controls"
                    className="hover:text-[#181A20] transition-colors whitespace-nowrap shrink-0"
                  >
                    Controls
                  </a>
                </nav>

                {/* Zone 3: Tour, Play Backing & Back to Overview */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCloseStudio}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/80 hover:bg-[#E2E2DC] text-[#424240] hover:text-[#181A20] border border-black/[0.08] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ArrowLeft size={13} />
                    <span className="hidden sm:inline">Overview</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCheatSheet}
                    title="Convert active Lick & Neck Path into a downloadable Visual Fret-Path poster"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#F7F3EA] hover:bg-[#EDE6D8] text-[#1D3549] border border-[#C9C2B5] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FileDown size={13} className="text-[#C85A32]" />
                    <span className="hidden lg:inline">Export Cheat Sheet</span>
                    <span className="lg:hidden">Cheat Sheet</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareStudio}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/80 hover:bg-[#E2E2DC] text-[#424240] border border-black/[0.08] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Compass size={13} />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTunerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181A20] hover:bg-[#2C2F38] text-[#2EFF66] border border-black/[0.08] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Activity size={13} />
                    <span>Tuner</span>
                  </button>
                  {!isPro ? (
                    <button
                      type="button"
                      onClick={() => setPaywallReason('upgrade')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2EFF66] hover:brightness-95 text-[#181A20] text-xs font-bold shadow-[0_4px_16px_rgba(46,255,102,0.35)] transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Sparkles size={12} />
                      <span>Pro $6.99</span>
                    </button>
                  ) : (
                    <span className="hidden lg:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#181A20]/10 text-[#181A20] text-[11px] font-bold whitespace-nowrap shrink-0">
                      <Sparkles size={11} className="text-[#16A34A]" />
                      <span>Pro Active</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setTourOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EDEDEA] hover:bg-[#E2E2DC] text-[#181A20] border border-black/[0.08] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Compass size={13} />
                    <span>Take Tour</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSynth}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      synthPlaying
                        ? 'bg-[#2EFF66] text-[#181A20] font-bold shadow-[0_0_24px_rgba(46,255,102,0.45)]'
                        : 'bg-[#181A20] text-white hover:bg-[#2C2F38] shadow-sm'
                    }`}
                  >
                    {synthPlaying ? (
                      <Pause size={13} fill="currentColor" />
                    ) : (
                      <Play size={13} className="text-[#2EFF66]" fill="currentColor" />
                    )}
                    <span>{synthPlaying ? 'Pause Backing' : 'Play Backing'}</span>
                  </button>
                </div>
              </div>
            </header>

      {/* Main Single-Page Studio Workspace (symmetric padding between left & right floating pills) */}
      <main id="top" className="flex-1 w-full max-w-[1380px] mx-auto px-[4.75rem] md:px-24 pt-5 pb-8 space-y-5 flex flex-col justify-between">
        {/* Compact Studio Header Strip */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-wrap items-end justify-between gap-3 px-1"
        >
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-[#181A20] text-balance">
              Universal Soloing & Audio Chord Studio
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#686864]">
            <span>12 Keys</span>
            <span aria-hidden="true">·</span>
            <span>14 Soloing Concepts</span>
            <span aria-hidden="true">·</span>
            <span>5 Categories</span>
          </div>
        </motion.div>

        {/* Top Zone: Compact 8/12/16/24-Bar / Detected Progression Strip */}
        <ProgressionTimeline
          keyRoot={keyRoot}
          progression={activeProgression}
          activeIndex={safeBarIndex}
          activeBeat={activeBeat}
          isPlaying={synthPlaying || (activeTab === 'mp3' && songAnalysis !== null)}
          chordLock={chordLock}
          onToggleChordLock={() => setChordLock((v) => !v)}
          onSelectChord={handleSelectTimelineChord}
          isEditable={progressionMode === 'detected' && detectedChords.length > 0}
          onUpdateChord={handleUpdateDetectedChord}
          onDeleteChord={handleDeleteDetectedChord}
          hasSongAnalysis={progressionMode === 'detected' && songAnalysis !== null}
          compactBarCount={compactBarCount}
          onChangeCompactBarCount={handleChangeCompactBarCount}
        />

        {/* Center Hero Stage: Centered Interactive SVG Guitar Fretboard */}
        <div id="fretboard" className="w-full mx-auto my-auto py-2 relative z-10 flex-1 flex flex-col justify-center">
          <InteractiveFretboard
            keyRoot={keyRoot}
            activeChord={activeChord}
            soloConcept={soloConcept}
            conceptTitle={activeConceptObj.name}
            fretboardMap={fretboardMap}
            labelMode={labelMode}
            stringSet={stringSet}
            cagedBox={cagedBox}
            fretMax={fretMax}
            chordLock={chordLock}
            lickNotes={theoryLickCard.tabNotes}
            activeLickStepIdx={activeLickStepIdx}
            showLickOnFretboard={showLickOnFretboard || lickPopupOpen}
          />
        </div>

        {/* Bottom Studio Nav Bar: All Toggles & Filters */}
        <StudioControlBar
          isPro={isPro}
          keyRoot={keyRoot}
          onChangeKey={(k) => {
            if (!isPro && !isKeyFree(k)) {
              setPaywallReason('pro-key');
              return;
            }
            setKeyRoot(k);
            if (progressionMode === 'detected' && detectedChords.length === 0) {
              setProgressionMode('12-bar');
            }
          }}
          progressionMode={progressionMode}
          onChangeProgressionMode={(m) => {
            setProgressionMode(m);
            setActiveBarIndex(0);
          }}
          hasDetectedChords={detectedChords.length > 0}
          soloConcept={soloConcept}
          onChangeSoloConcept={(c) => {
            if (!isPro && !isConceptFree(c)) {
              setPaywallReason('pro-concept');
              return;
            }
            setSoloConcept(c);
          }}
          labelMode={labelMode}
          onChangeLabelMode={setLabelMode}
          stringSet={stringSet}
          onChangeStringSet={setStringSet}
          cagedBox={cagedBox}
          onChangeCagedBox={setCagedBox}
          fretMax={fretMax}
          onChangeFretMax={setFretMax}
        />
      </main>

      {/* Floating Left Lick & Tip Pill (expanded playback, speed, loop & isolation tools) */}
      <LickFloatingPill
        chordSymbol={theoryLickCard.chordSymbol}
        variationNumber={lickVariation}
        lickPlaying={lickPlaying}
        showOnFretboard={showLickOnFretboard || lickPopupOpen}
        lickLoop={lickLoop}
        lickSpeed={lickSpeed}
        activeStepIdx={activeLickStepIdx}
        totalSteps={theoryLickCard.tabNotes.length}
        onOpenPopup={() => {
          setShowLickOnFretboard(true);
          setLickPopupOpen(true);
        }}
        onTogglePlayLick={handleTogglePlayLick}
        onGenerateNewLick={handleGenerateNewLick}
        onToggleLoop={() => {
          if (!isPro) {
            setPaywallReason('lick-pro');
            return;
          }
          setLickLoop((v) => !v);
        }}
        onCycleSpeed={handleCycleLickSpeed}
        onToggleShowOnFretboard={() => setShowLickOnFretboard((v) => !v)}
      />

      {/* Pop-up Modal & Floating Player: Dynamic Theory & 1-Bar Guitar Tab Lick */}
      <TheoryTabCard
        isOpen={lickPopupOpen}
        onClose={() => {
          stopLickPlayback();
          setShowLickOnFretboard(false);
          setLickPopupOpen(false);
        }}
        card={theoryLickCard}
        bpm={bpm}
        playingLick={lickPlaying}
        activeNoteIdx={activeLickStepIdx}
        onTogglePlayLick={handleTogglePlayLick}
        onGenerateNewLick={handleGenerateNewLick}
        onSelectVariation={(idx) => {
          if (!isPro && idx > 0) {
            setPaywallReason('lick-pro');
            return;
          }
          stopLickPlayback();
          setLickVariation(idx);
          setShowLickOnFretboard(true);
        }}
        lickVariation={lickVariation}
        lickSpeed={lickSpeed}
        onChangeLickSpeed={(s) => {
          if (!isPro && s !== 1) {
            setPaywallReason('lick-pro');
            return;
          }
          stopLickPlayback();
          setLickSpeed(s);
        }}
        lickLoop={lickLoop}
        onToggleLickLoop={() => {
          if (!isPro) {
            setPaywallReason('lick-pro');
            return;
          }
          setLickLoop((v) => !v);
        }}
        onPreviewStep={(idx) => setActiveLickStepIdx(idx)}
        showOnFretboard={showLickOnFretboard}
        onToggleShowOnFretboard={setShowLickOnFretboard}
        onExportCheatSheet={handleExportCheatSheet}
      />

      {/* Opera-style Expandable Lateral Right Audio Bar */}
      <AudioSourceHub
        isOpen={audioDrawerOpen}
        onToggleOpen={setAudioDrawerOpen}
        activeTab={activeTab}
        onChangeTab={handleChangeTab}
        keyRoot={keyRoot}
        synthPlaying={synthPlaying}
        onToggleSynth={handleToggleSynth}
        bpm={bpm}
        onChangeBpm={setBpm}
        feel={feel}
        onChangeFeel={setFeel}
        synthStems={synthStems}
        onChangeSynthStems={setSynthStems}
        onSongAnalyzed={handleSongAnalyzed}
        songAnalysis={songAnalysis}
        compactBarCount={compactBarCount}
        onChangeCompactBarCount={handleChangeCompactBarCount}
        detectedChords={detectedChords}
        onPlaybackTimeSync={handlePlaybackTimeSync}
        onTurnSongIntoBacking={handleTurnSongIntoBacking}
        ytAutoLoopEnabled={ytAutoLoopEnabled}
        onToggleYtAutoLoop={setYtAutoLoopEnabled}
        onYtSyncBar1={(t) => {
          setYtBar1Offset(t);
          setYtAutoLoopEnabled(true);
          setActiveBarIndex(0);
        }}
        onYtMapCustomChord={handleYtMapCustomChord}
        onLiveMicChordDetected={handleLiveMicChordDetected}
        onOpenTuner={() => setTunerOpen(true)}
        isPro={isPro}
        onRequirePro={(reason) => setPaywallReason(reason)}
      />

      {/* Chromatic Guitar Tuner Modal */}
      <ChromaticTunerModal isOpen={tunerOpen} onClose={() => setTunerOpen(false)} />

      {/* Interactive Guided Spotlight Tour */}
      <StudioTour isOpen={tourOpen} onClose={() => setTourOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stripe Checkout & Pro Upgrade Paywall Modal */}
      <PaywallModal
        isOpen={paywallReason !== null}
        reason={paywallReason ?? 'upgrade'}
        onClose={() => setPaywallReason(null)}
        onPreviewUnlock={() => {
          setProUnlockedStorage(true);
          setIsPro(true);
        }}
      />
      <SoftSignupModal
        isOpen={softSignupReason !== null}
        reason={softSignupReason ?? 'save-sheet'}
        onClose={() => {
          window.localStorage.setItem('fretcheat_signup_dismissed_at', String(Date.now()));
          setSoftSignupReason(null);
        }}
        onAuthenticated={() => {
          trackAnalytics('signup_completed');
          setSoftSignupReason(null);
        }}
      />
      {studioToast && (
        <button
          type="button"
          onClick={() => setStudioToast(null)}
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[10040] rounded-full bg-[#181A20] px-4 py-2 text-xs font-semibold text-white shadow-xl"
        >
          {studioToast}
        </button>
      )}
    </>
  );
}

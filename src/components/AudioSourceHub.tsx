import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Upload,
  Youtube,
  Radio,
  Mic,
  MicOff,
  SlidersHorizontal,
  Plus,
  RotateCcw,
  AlertCircle,
  Waves,
  ChevronLeft,
  ChevronRight,
  X,
  Drum,
  Guitar,
  Music2,
  UserRound,
  Activity,
  Lock,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AudioSourceTab,
  BarFormCount,
  ChordQuality,
  PitchClass,
  TimelineChord,
} from '../types/music';
import {
  KEY_OPTIONS,
  buildProgression,
  formatChordSymbol,
  getNoteName,
  shouldUseFlats,
} from '../engine/musicTheory';
import { getAudioContext, midiToFreq } from '../engine/audioSynth';
import {
  REAL_WORLD_BAR_FORMS,
  SongHarmonicAnalysis,
  analyzeAudioBufferHarmonicForm,
  extractChromaFromFFT,
  matchChromaToChord,
} from '../engine/chordDetection';
import {
  BACKING_PRESET_STEMS,
  DEFAULT_SONG_STEMS,
  SongStemId,
  SongStemLevels,
  SongStemPlayer,
  SynthStemLevels,
} from '../engine/stemMixer';

interface AudioSourceHubProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  activeTab: AudioSourceTab;
  onChangeTab: (tab: AudioSourceTab) => void;
  keyRoot: PitchClass;
  // Synth props
  synthPlaying: boolean;
  onToggleSynth: () => void;
  bpm: number;
  onChangeBpm: (bpm: number) => void;
  feel: 'shuffle' | 'straight';
  onChangeFeel: (feel: 'shuffle' | 'straight') => void;
  synthStems: SynthStemLevels;
  onChangeSynthStems: (next: SynthStemLevels) => void;
  // MP3 / Compacted Song Analysis props
  onSongAnalyzed: (analysis: SongHarmonicAnalysis, sourceLabel: string) => void;
  songAnalysis: SongHarmonicAnalysis | null;
  compactBarCount: BarFormCount;
  onChangeCompactBarCount: (bars: BarFormCount) => void;
  detectedChords: TimelineChord[];
  onPlaybackTimeSync: (timeSec: number) => void;
  onTurnSongIntoBacking?: (
    detectedBpm: number,
    detectedFeel: 'shuffle' | 'straight',
    detectedKeyRoot: PitchClass
  ) => void;
  // YouTube props
  ytAutoLoopEnabled: boolean;
  onToggleYtAutoLoop: (v: boolean) => void;
  onYtSyncBar1: (timeSec: number) => void;
  onYtMapCustomChord: (timeSec: number, root: PitchClass, quality: ChordQuality) => void;
  onLiveMicChordDetected: (root: PitchClass, quality: ChordQuality) => void;
  onOpenTuner?: () => void;
  isPro?: boolean;
  onRequirePro?: (reason: 'song-upload') => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string | HTMLElement,
        config: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        PLAYING: number;
        PAUSED: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  getCurrentTime: () => number;
  getPlayerState: () => number;
  loadVideoById: (id: string) => void;
  destroy: () => void;
}

const YT_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;
const YT_ALLOWED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
]);

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (YT_ID_REGEX.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    const host = url.hostname.toLowerCase();
    if (!YT_ALLOWED_HOSTS.has(host)) return null;

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0] ?? '';
      return YT_ID_REGEX.test(id) ? id : null;
    }
    const vParam = url.searchParams.get('v');
    if (vParam) {
      return YT_ID_REGEX.test(vParam) ? vParam : null;
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
    if (idx !== -1 && parts[idx + 1]) {
      return YT_ID_REGEX.test(parts[idx + 1]) ? parts[idx + 1] : null;
    }
  } catch {
    return null;
  }
  return null;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// Helper to synthesize a clean polyphonic PCM WAV Blob for instant DSP testing
function encodeWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = 1;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.getChannelData(0);
  const dataLength = samples.length * 2;
  const arrayBuffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataLength, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export const AudioSourceHub: React.FC<AudioSourceHubProps> = ({
  isOpen,
  onToggleOpen,
  activeTab,
  onChangeTab,
  keyRoot,
  synthPlaying,
  onToggleSynth,
  bpm,
  onChangeBpm,
  feel,
  onChangeFeel,
  synthStems,
  onChangeSynthStems,
  onSongAnalyzed,
  songAnalysis,
  compactBarCount,
  onChangeCompactBarCount,
  detectedChords,
  onPlaybackTimeSync,
  onTurnSongIntoBacking,
  ytAutoLoopEnabled,
  onToggleYtAutoLoop,
  onYtSyncBar1,
  onYtMapCustomChord,
  onLiveMicChordDetected,
  onOpenTuner,
  isPro = true,
  onRequirePro,
}) => {
  // MP3 / WAV & 4-Stem Mixer state
  const [fileName, setFileName] = useState<string | null>(null);
  const [hasLoadedAudio, setHasLoadedAudio] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzePct, setAnalyzePct] = useState(0);
  const [mp3Error, setMp3Error] = useState<string | null>(null);
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3Time, setMp3Time] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [songSpeed, setSongSpeed] = useState<0.75 | 0.9 | 1>(1);
  const [stemLevels, setStemLevels] = useState<SongStemLevels>({ ...DEFAULT_SONG_STEMS });
  const [stemMuted, setStemMuted] = useState<Record<SongStemId, boolean>>({
    drums: false,
    bass: false,
    harmony: false,
    vocals: false,
  });
  const [soloStem, setSoloStem] = useState<SongStemId | null>(null);
  const [detectedGroove, setDetectedGroove] = useState<{
    bpm: number;
    feel: 'shuffle' | 'straight';
  } | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const stemPlayerRef = useRef<SongStemPlayer | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // YouTube state
  const [ytInput, setYtInput] = useState('https://www.youtube.com/watch?v=9L1R7z3B7sE');
  const [ytVideoId, setYtVideoId] = useState<string | null>(null);
  const [ytError, setYtError] = useState<string | null>(null);
  const [ytTime, setYtTime] = useState(0);
  const [ytIsPlaying, setYtIsPlaying] = useState(false);
  const [mapRoot, setMapRoot] = useState<PitchClass>(keyRoot);
  const [mapQuality, setMapQuality] = useState<ChordQuality>('7');
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const tapTimesRef = useRef<number[]>([]);

  // Live Mic / System Loopback state
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveChroma, setLiveChroma] = useState<number[]>(new Array(12).fill(0));
  const [liveMatch, setLiveMatch] = useState<{ symbol: string; confidence: number } | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const lastLiveEmitRef = useRef<string>('');

  const preferFlats = shouldUseFlats(keyRoot);

  // Initialize SongStemPlayer once
  useEffect(() => {
    const player = new SongStemPlayer();
    player.setOnEnded(() => {
      setMp3Playing(false);
      setMp3Time(0);
    });
    stemPlayerRef.current = player;
    return () => {
      player.destroy();
      stemPlayerRef.current = null;
      stopMicListening();
    };
  }, []);

  // Sync stem gains into Web Audio player whenever sliders, mutes, or solo change
  useEffect(() => {
    stemPlayerRef.current?.setStemControls(stemLevels, stemMuted, soloStem);
  }, [stemLevels, stemMuted, soloStem]);

  // Sync song playback rate
  useEffect(() => {
    stemPlayerRef.current?.setPlaybackRate(songSpeed);
  }, [songSpeed]);

  // SongStemPlayer animation frame sync
  useEffect(() => {
    let raf: number;
    const tick = () => {
      const player = stemPlayerRef.current;
      if (player && player.isPlaying()) {
        const cur = player.getCurrentTime();
        setMp3Time(cur);
        onPlaybackTimeSync(cur);
        raf = requestAnimationFrame(tick);
      }
    };
    if (mp3Playing) {
      raf = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(raf);
  }, [mp3Playing, onPlaybackTimeSync]);

  // Process uploaded File or Blob (capped at 80 MB to keep in-browser decoding smooth)
  const processAudioFile = async (file: File | Blob, displayName: string) => {
    setMp3Error(null);
    if (file.size > 80 * 1024 * 1024) {
      setMp3Error('File exceeds 80 MB browser audio limit. Please upload a shorter or compressed MP3/WAV.');
      return;
    }
    setAnalyzing(true);
    setAnalyzePct(5);
    setFileName(displayName);
    setHasLoadedAudio(false);
    setMp3Playing(false);
    setMp3Time(0);
    stemPlayerRef.current?.pause();

    try {
      const arrayBuf = await file.arrayBuffer();
      const ctx = getAudioContext();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      setMp3Duration(decoded.duration);
      stemPlayerRef.current?.loadBuffer(decoded);
      setHasLoadedAudio(true);

      const analysis = await analyzeAudioBufferHarmonicForm(decoded, (pct) => setAnalyzePct(pct));
      setDetectedGroove({ bpm: analysis.bpm, feel: analysis.feel });
      if (analysis.barChromas.length === 0) {
        setMp3Error('Audio was too quiet to detect clear chord pitch classes.');
      } else {
        onSongAnalyzed(analysis, displayName);
      }
    } catch {
      setMp3Error('Could not decode this audio file. Try a standard .mp3, .wav, or .ogg track.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processAudioFile(file, file.name);
  };

  const handleGenerateAndAnalyzeSampleWav = async () => {
    const sampleRate = 22050;
    const barSec = 2.0; // 120 BPM
    const prog = buildProgression(keyRoot, '12-bar'); // Full 12-bar blues (24s)
    const totalSamples = Math.floor(prog.length * barSec * sampleRate);
    const offlineCtx = new OfflineAudioContext(1, totalSamples, sampleRate);

    prog.forEach((chord, idx) => {
      const tStart = idx * barSec;
      const tEnd = tStart + barSec - 0.05;
      const rootMidi = 48 + chord.root;
      const notes = [rootMidi, rootMidi + 4, rootMidi + 7, rootMidi + 10];
      notes.forEach((m) => {
        const osc = offlineCtx.createOscillator();
        const g = offlineCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(midiToFreq(m), tStart);
        g.gain.setValueAtTime(0.001, tStart);
        g.gain.linearRampToValueAtTime(0.14, tStart + 0.04);
        g.gain.setValueAtTime(0.11, tEnd - 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, tEnd);
        osc.connect(g);
        g.connect(offlineCtx.destination);
        osc.start(tStart);
        osc.stop(tEnd);
      });
    });

    const rendered = await offlineCtx.startRendering();
    const wavBlob = encodeWavBlob(rendered);
    await processAudioFile(wavBlob, `${getNoteName(keyRoot, preferFlats)} 12-Bar Sample.wav`);
  };

  const toggleMp3Playback = () => {
    const player = stemPlayerRef.current;
    if (!player || !hasLoadedAudio) return;
    if (player.isPlaying()) {
      player.pause();
      setMp3Playing(false);
    } else {
      player.play();
      setMp3Playing(true);
    }
  };

  const toggleStemMute = (stem: SongStemId) => {
    setStemMuted((prev) => ({ ...prev, [stem]: !prev[stem] }));
  };

  const toggleStemSolo = (stem: SongStemId) => {
    setSoloStem((prev) => (prev === stem ? null : stem));
  };

  const isBackingPresetActive =
    !stemMuted.drums &&
    !stemMuted.bass &&
    !stemMuted.harmony &&
    (stemMuted.vocals || stemLevels.vocals === 0) &&
    soloStem === null;

  const toggleBackingTrackPreset = () => {
    setSoloStem(null);
    setStemMuted({ drums: false, bass: false, harmony: false, vocals: false });
    if (isBackingPresetActive) {
      setStemLevels({ ...DEFAULT_SONG_STEMS });
    } else {
      setStemLevels({ ...BACKING_PRESET_STEMS });
    }
  };

  const resetAllStems = () => {
    setSoloStem(null);
    setStemMuted({ drums: false, bass: false, harmony: false, vocals: false });
    setStemLevels({ ...DEFAULT_SONG_STEMS });
  };

  // YouTube IFrame API Loader & Polling
  useEffect(() => {
    if (!ytVideoId) return;
    setYtError(null);

    const mountPlayer = () => {
      if (!ytContainerRef.current || !window.YT?.Player) return;
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
      }
      const host = document.createElement('div');
      host.id = 'yt-player-mount';
      ytContainerRef.current.replaceChildren(host);

      ytPlayerRef.current = new window.YT.Player(host, {
        videoId: ytVideoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onStateChange: (ev) => {
            const playing = ev.data === 1;
            setYtIsPlaying(playing);
          },
          onError: (ev) => {
            if (ev.data === 101 || ev.data === 150) {
              setYtError(
                'This YouTube video has embedding disabled by the uploader. Try another backing track URL or use Mic / Loopback listen mode.'
              );
            } else {
              setYtError('Unable to load this YouTube video. Check the URL and try again.');
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      mountPlayer();
    } else {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = () => {
        mountPlayer();
      };
    }

    return () => {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore
        }
        ytPlayerRef.current = null;
      }
    };
  }, [ytVideoId]);

  // Poll YouTube player.getCurrentTime()
  useEffect(() => {
    if (activeTab !== 'youtube' || !ytVideoId) return;
    const id = window.setInterval(() => {
      const p = ytPlayerRef.current;
      if (p && typeof p.getCurrentTime === 'function') {
        const t = p.getCurrentTime();
        if (Number.isFinite(t)) {
          setYtTime(t);
          if (ytIsPlaying) {
            onPlaybackTimeSync(t);
          }
        }
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [activeTab, ytVideoId, ytIsPlaying, onPlaybackTimeSync]);

  const handleLoadYouTube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(ytInput);
    if (!id) {
      setYtError('Invalid YouTube URL. Paste a youtube.com/watch?v=... or youtu.be/... link.');
      return;
    }
    setYtError(null);
    setYtVideoId(id);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2500);
    recent.push(now);
    tapTimesRef.current = recent;
    if (recent.length >= 2) {
      let sum = 0;
      for (let i = 1; i < recent.length; i++) sum += recent[i] - recent[i - 1];
      const avgMs = sum / (recent.length - 1);
      const calcBpm = Math.round(Math.max(60, Math.min(160, 60000 / avgMs)));
      onChangeBpm(calcBpm);
    }
  };

  // Live Mic / System Loopback Chromagram Analyzer
  const stopMicListening = () => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicActive(false);
  };

  const toggleMicListening = async () => {
    if (micActive) {
      stopMicListening();
      return;
    }
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = getAudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);

      const freqData = new Float32Array(analyser.frequencyBinCount);
      setMicActive(true);

      let frameCount = 0;
      const loop = () => {
        if (!micStreamRef.current) return;
        analyser.getFloatFrequencyData(freqData);
        const chroma = extractChromaFromFFT(freqData, ctx.sampleRate, analyser.fftSize);
        const maxVal = Math.max(...chroma, 0.0001);
        setLiveChroma(chroma.map((v) => Math.min(1, v / maxVal)));

        frameCount += 1;
        if (frameCount % 6 === 0 && maxVal > 0.0005) {
          const match = matchChromaToChord(chroma);
          const sym = formatChordSymbol(match.root, match.quality, preferFlats);
          setLiveMatch({ symbol: sym, confidence: Math.round(match.confidence * 100) });
          const keyStr = `${match.root}-${match.quality}`;
          if (match.confidence > 0.62 && keyStr !== lastLiveEmitRef.current) {
            lastLiveEmitRef.current = keyStr;
            onLiveMicChordDetected(match.root, match.quality);
          }
        }
        micRafRef.current = requestAnimationFrame(loop);
      };
      micRafRef.current = requestAnimationFrame(loop);
    } catch {
      setMicError('Microphone permission denied or unavailable.');
      stopMicListening();
    }
  };

  const railItems: Array<{
    id: AudioSourceTab;
    shortLabel: string;
    label: string;
    Icon: React.FC<{ size?: number }>;
    isLive: boolean;
  }> = [
    { id: 'synth', shortLabel: 'Synth', label: 'Built-in Synth Backing Track', Icon: Radio, isLive: synthPlaying },
    { id: 'mp3', shortLabel: 'MP3', label: 'MP3 / WAV Auto Chord Analyzer', Icon: Upload, isLive: mp3Playing },
    { id: 'youtube', shortLabel: 'YouTube', label: 'YouTube & Mic Sync Player', Icon: Youtube, isLive: ytIsPlaying || micActive },
  ];

  const handleRailClick = (tabId: AudioSourceTab) => {
    if (!isOpen) {
      onChangeTab(tabId);
      onToggleOpen(true);
    } else if (activeTab === tabId) {
      onToggleOpen(false);
    } else {
      onChangeTab(tabId);
    }
  };

  return (
    <>
      {/* Floating Right Glassmorphic Audio Pill */}
      <aside
        id="audio-hub"
        aria-label="Floating Audio Source Pill"
        className="fixed right-2 md:right-4 top-1/2 -translate-y-1/2 z-40 w-[60px] md:w-[68px] rounded-[30px] md:rounded-[34px] py-3 md:py-3.5 px-1 md:px-1.5 bg-white/86 backdrop-blur-2xl border border-white/95 shadow-[0_20px_50px_rgba(0,0,0,0.12)] flex flex-col items-center justify-between gap-2 md:gap-2.5"
      >
        {/* Top: Clear Purpose Header + Expand/Collapse */}
        <div className="flex flex-col items-center gap-1 shrink-0 w-full">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#646462]">
            Audio
          </span>
          <button
            type="button"
            onClick={() => onToggleOpen(!isOpen)}
            title={isOpen ? 'Collapse Audio Drawer' : 'Expand Audio Sources & Chord Detector'}
            aria-label={isOpen ? 'Collapse Audio Drawer' : 'Expand Audio Sources & Chord Detector'}
            className="w-12 h-8 rounded-xl flex items-center justify-center text-[#424240] hover:text-[#181A20] hover:bg-[#EAEAE4] transition-colors cursor-pointer"
          >
            {isOpen ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Center: Vertically Centered Audio Source Icons */}
        <div className="flex flex-col items-center justify-center gap-2 w-full">
          {railItems.map(({ id, shortLabel, label, Icon, isLive }) => {
            const selected = activeTab === id && isOpen;
            const currentSource = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleRailClick(id)}
                title={label}
                aria-label={label}
                aria-pressed={selected}
                className={`relative w-14 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#181A20] text-[#2EFF66] shadow-md ring-1 ring-[#2EFF66]/60'
                    : currentSource
                      ? 'bg-[#E6E6E0] text-[#181A20]'
                      : 'text-[#4A4A48] hover:text-[#181A20] hover:bg-[#EAEAE4]'
                }`}
              >
                <Icon size={20} />
                <span className="text-[10px] font-semibold leading-none tracking-tight">
                  {shortLabel}
                </span>
                {isLive && (
                  <span
                    className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#2EFF66] shadow-[0_0_8px_#2EFF66] ring-2 ring-white"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tuner Quick Button + Quick Synth Play/Pause */}
        <div className="flex flex-col items-center gap-1.5 shrink-0 w-full">
          {onOpenTuner && (
            <button
              type="button"
              onClick={onOpenTuner}
              title="Open Chromatic Guitar Tuner"
              aria-label="Open Chromatic Guitar Tuner"
              className="w-14 py-2 rounded-2xl flex flex-col items-center justify-center gap-1 text-[#4A4A48] hover:text-[#181A20] hover:bg-[#EAEAE4] transition-colors cursor-pointer"
            >
              <Activity size={17} />
              <span className="text-[10px] font-semibold leading-none tracking-tight">Tuner</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSynth}
            title={synthPlaying ? 'Pause Backing Synth' : 'Play Backing Synth'}
            aria-label={synthPlaying ? 'Pause Backing Synth' : 'Play Backing Synth'}
            className={`w-14 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              synthPlaying
                ? 'bg-[#2EFF66] text-[#181A20] font-bold shadow-[0_0_22px_rgba(46,255,102,0.55)]'
                : 'bg-[#181A20] text-white hover:bg-[#2C2F38]'
            }`}
          >
            {synthPlaying ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} className="text-[#2EFF66]" fill="currentColor" />
            )}
            <span className="text-[10px] font-semibold leading-none">
              {synthPlaying ? 'Stop' : 'Play'}
            </span>
          </button>
        </div>
      </aside>

      {/* Floating Expandable Audio Card (kept mounted so MP3/YouTube/Synth never stop when collapsed) */}
      <motion.aside
        aria-label="Audio Source & Chord Analyzer Panel"
        initial={false}
        animate={{
          x: isOpen ? 0 : '110%',
          opacity: isOpen ? 1 : 0,
        }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
        className="fixed top-20 right-[88px] md:right-[92px] bottom-4 w-[390px] sm:w-[430px] max-w-[calc(100vw-6rem)] z-40 bg-white/90 backdrop-blur-2xl text-[#181A20] rounded-3xl border border-white/95 shadow-[-20px_18px_60px_rgba(0,0,0,0.16)] overflow-y-auto p-5 space-y-5"
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[#181A20]">
              Audio Source & Chord Analyzer
            </h2>
            <p className="text-xs text-[#646462] mt-0.5">
              Synth backing, MP3/WAV detector, or YouTube sync.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleOpen(false)}
            aria-label="Close audio panel"
            className="p-1.5 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] transition-colors cursor-pointer shrink-0"
          >
            <X size={15} />
          </button>
        </div>

        {/* 3-Tab Switcher inside Drawer */}
        <div
          role="tablist"
          aria-label="Audio Engine Source"
          className="grid grid-cols-3 gap-1 p-1 bg-[#EDEDEA]/90 rounded-2xl border border-black/[0.06]"
        >
          {railItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            const shortLabel = id === 'synth' ? 'Synth' : id === 'mp3' ? 'MP3/WAV' : 'YouTube';
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                title={label}
                onClick={() => onChangeTab(id)}
                className={`relative inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-[#2EFF66]' : 'text-[#4A4A48] hover:text-[#181A20]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="audio-source-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 bg-[#181A20] rounded-xl shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1.5">
                  <Icon size={13} />
                  <span>{shortLabel}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Built-in Synth */}
        <div className={activeTab === 'synth' ? 'block space-y-4' : 'hidden'}>
          <div className="flex flex-col gap-5 bg-white/65 backdrop-blur-md rounded-2xl p-4 border border-black/[0.07]">
            {/* Play / Pause */}
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onToggleSynth}
                className={`inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  synthPlaying
                    ? 'bg-[#2EFF66] text-[#181A20] font-bold shadow-[0_0_20px_rgba(46,255,102,0.45)]'
                    : 'bg-[#181A20] text-[#F2F1EC] hover:bg-[#262932]'
                }`}
              >
                {synthPlaying ? <Pause size={16} /> : <Play size={16} className="text-[#2EFF66]" />}
                <span>{synthPlaying ? 'Pause Backing' : 'Play Backing Track'}</span>
              </button>
              <div className="text-xs text-[#525250]">
                Warm electric organ, walking bass & brush drums in{' '}
                <span className="font-semibold text-[#181A20]">
                  Key of {getNoteName(keyRoot, preferFlats)}
                </span>
              </div>
            </div>

            {/* BPM Slider & Feel */}
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-3 min-w-[220px]">
                <SlidersHorizontal size={15} className="text-[#525250] shrink-0" />
                <label
                  htmlFor="bpm-slider"
                  className="text-xs font-semibold text-[#424240] whitespace-nowrap"
                >
                  Tempo
                </label>
                <input
                  id="bpm-slider"
                  type="range"
                  min={60}
                  max={160}
                  value={bpm}
                  onChange={(e) => onChangeBpm(Number(e.target.value))}
                  className="w-28 accent-[#181A20] cursor-pointer"
                />
                <span className="text-xs font-mono-tabular font-bold text-[#181A20] w-14 text-right">
                  {bpm} BPM
                </span>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#DCDAD2] rounded-xl">
                {(['shuffle', 'straight'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onChangeFeel(f)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                      feel === f
                        ? 'bg-[#181A20] text-[#2EFF66]'
                        : 'text-[#4A4A48] hover:text-[#181A20]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Adjustable Synth Stems */}
            <div className="pt-3 border-t border-black/[0.07] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#181A20]">Synth Stem Balance</span>
                <span className="text-[11px] text-[#646462]">Solo/mute individual band layers</span>
              </div>
              <div className="space-y-2">
                {(
                  [
                    { key: 'drums' as const, label: 'Drums', Icon: Drum },
                    { key: 'bass' as const, label: 'Walking Bass', Icon: Music2 },
                    { key: 'chords' as const, label: 'Organ / Chords', Icon: Guitar },
                  ] as const
                ).map(({ key, label, Icon }) => {
                  const val = synthStems[key];
                  const isMuted = val <= 0.01;
                  return (
                    <div key={key} className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSynthStems({ ...synthStems, [key]: isMuted ? 1 : 0 })
                        }
                        title={isMuted ? `Unmute ${label}` : `Mute ${label}`}
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isMuted
                            ? 'bg-[#DCDAD2] text-[#7A7A76]'
                            : 'bg-[#181A20] text-[#2EFF66]'
                        }`}
                      >
                        <Icon size={13} />
                      </button>
                      <span className="text-xs font-medium text-[#424240] w-24 shrink-0">
                        {label}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1.4}
                        step={0.05}
                        value={val}
                        onChange={(e) =>
                          onChangeSynthStems({ ...synthStems, [key]: Number(e.target.value) })
                        }
                        aria-label={`${label} stem volume`}
                        className="flex-1 accent-[#2EFF66] cursor-pointer"
                      />
                      <span className="text-[11px] font-mono-tabular font-semibold text-[#181A20] w-10 text-right">
                        {Math.round(val * 100)}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Tab 2: MP3 / WAV Upload & 4-Stem Backing Track Transformer */}
        <div className={activeTab === 'mp3' ? 'block space-y-4' : 'hidden'}>
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              if (!isPro && onRequirePro) {
                onRequirePro('song-upload');
                return;
              }
              const f = e.dataTransfer.files?.[0];
              if (f) processAudioFile(f, f.name);
            }}
            className={`rounded-2xl border-2 border-dashed p-5 transition-colors flex flex-wrap items-center justify-between gap-4 ${
              dragActive
                ? 'border-[#181A20] bg-white/90'
                : 'border-[#C8C7C0] bg-white/60 backdrop-blur-md'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#181A20] text-[#F2F1EC] flex items-center justify-center shrink-0">
                <Upload size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#181A20]">
                  {fileName
                    ? `Loaded: ${fileName}`
                    : 'Drop any backing track or favorite song (.mp3, .wav, .ogg)'}
                </div>
                <div className="text-xs text-[#646462]">
                  Splits real audio into 4 adjustable stems (Drums, Bass, Harmony, Vocals/Lead) + matches BPM & groove.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                accept=".mp3,.wav,.ogg,audio/*"
                onChange={handleFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => {
                  if (!isPro && onRequirePro) {
                    onRequirePro('song-upload');
                    return;
                  }
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#181A20] text-[#F2F1EC] hover:bg-[#262932] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {!isPro && <Lock size={12} className="text-[#2EFF66]" />}
                <span>{isPro ? 'Choose Audio File' : 'Upload Song (Pro)'}</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateAndAnalyzeSampleWav}
                className="px-3.5 py-2 rounded-xl bg-[#DCDAD2] text-[#181A20] hover:bg-[#CECCC2] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Test Free Sample WAV
              </button>
            </div>
          </div>

          {/* Analysis Progress */}
          {analyzing && (
            <div className="bg-white/65 backdrop-blur-md rounded-2xl p-3.5 border border-black/[0.08]">
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>Extracting 12-bin chromagram, tempo & stem channels...</span>
                <span className="font-mono-tabular">{analyzePct}%</span>
              </div>
              <div className="h-2 bg-[#181A20]/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2EFF66] transition-all duration-150"
                  style={{ width: `${analyzePct}%` }}
                />
              </div>
            </div>
          )}

          {mp3Error && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-100/80 border border-red-300 rounded-xl px-3.5 py-2.5">
              <AlertCircle size={15} className="shrink-0" />
              <span>{mp3Error}</span>
            </div>
          )}

          {/* Playback & Scrub Bar + 4-Stem Adjustable Mixer + Synth Backing Transform */}
          {hasLoadedAudio && !analyzing && (
            <div className="space-y-3">
              {/* Main Track Transport & Tempo Speed */}
              <div className="bg-[#181A20] text-[#F2F1EC] rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={toggleMp3Playback}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shrink-0 transition-all ${
                      mp3Playing
                        ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_0_16px_rgba(46,255,102,0.45)]'
                        : 'bg-[#F2F1EC] text-[#181A20] hover:bg-[#E2E1DA]'
                    }`}
                  >
                    {mp3Playing ? <Pause size={14} /> : <Play size={14} />}
                    <span>{mp3Playing ? 'Pause' : 'Play'}</span>
                  </button>

                  <input
                    type="range"
                    min={0}
                    max={mp3Duration || 100}
                    step={0.1}
                    value={mp3Time}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      stemPlayerRef.current?.seek(val);
                      setMp3Time(val);
                      onPlaybackTimeSync(val);
                    }}
                    aria-label="Audio scrub timeline"
                    className="flex-1 min-w-[140px] accent-[#2EFF66] cursor-pointer"
                  />

                  <span className="text-[11px] font-mono-tabular text-[#C8C7C2] whitespace-nowrap">
                    {formatClock(mp3Time)} / {formatClock(mp3Duration)}
                  </span>
                </div>

                {/* Groove Speed + Compacted Form Readout */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px]">
                  <span className="font-mono-tabular text-[#A4A8A4]">
                    {compactBarCount}-bar loop ({songAnalysis?.barChromas.length ?? detectedChords.length} raw bars)
                    {detectedGroove ? ` · ${detectedGroove.bpm} BPM (${detectedGroove.feel})` : ''}
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="text-[#8E948E] mr-1">Speed:</span>
                    {([0.75, 0.9, 1] as const).map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setSongSpeed(rate)}
                        className={`px-2 py-0.5 rounded-md font-mono-tabular font-semibold transition-colors cursor-pointer ${
                          songSpeed === rate
                            ? 'bg-[#2EFF66] text-[#181A20]'
                            : 'bg-white/10 text-[#C8C7C2] hover:bg-white/20'
                        }`}
                      >
                        {rate}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Harmonic Tuning & Bar-Form Compaction -> Synthesised Stems */}
              {songAnalysis && detectedChords.length > 0 && onTurnSongIntoBacking && (
                <div className="bg-white/85 backdrop-blur-md rounded-2xl p-4 border border-black/[0.08] space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#181A20]">
                        Harmonic Tuning &amp; {compactBarCount}-Bar Stem Synthesis
                      </div>
                      <div className="text-[11px] text-[#646462]">
                        Key of{' '}
                        <span className="font-semibold text-[#181A20]">
                          {getNoteName(songAnalysis.detectedKeyRoot, shouldUseFlats(songAnalysis.detectedKeyRoot))}
                        </span>{' '}
                        · {songAnalysis.bpm} BPM ({songAnalysis.feel}) · folds {songAnalysis.barChromas.length} song bars into a clean {compactBarCount}-bar loop.
                      </div>
                    </div>
                  </div>

                  {/* Real-World Bar Count Selector */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {REAL_WORLD_BAR_FORMS.map((form) => {
                      const active = compactBarCount === form.count;
                      return (
                        <button
                          key={form.count}
                          type="button"
                          onClick={() => onChangeCompactBarCount(form.count)}
                          className={`rounded-xl px-2 py-2 text-center transition-all cursor-pointer border ${
                            active
                              ? 'bg-[#181A20] text-[#2EFF66] border-[#181A20] shadow-sm'
                              : 'bg-[#F2F1EC] text-[#181A20] border-black/[0.07] hover:bg-[#E7E6DF]'
                          }`}
                        >
                          <div className="text-xs font-mono-tabular font-bold leading-tight">
                            {form.label}
                          </div>
                          <div
                            className={`text-[9px] leading-tight mt-0.5 ${
                              active ? 'text-[#C8C7C2]' : 'text-[#646462]'
                            }`}
                          >
                            {form.hint}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (stemPlayerRef.current?.isPlaying()) {
                        stemPlayerRef.current.pause();
                        setMp3Playing(false);
                      }
                      onTurnSongIntoBacking(
                        songAnalysis.bpm,
                        songAnalysis.feel,
                        songAnalysis.detectedKeyRoot
                      );
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2EFF66] text-[#181A20] hover:brightness-95 text-xs font-bold shadow-[0_6px_20px_rgba(46,255,102,0.35)] transition-all cursor-pointer"
                  >
                    <Radio size={14} />
                    <span>Convert to {compactBarCount}-Bar Synthesised Stems</span>
                  </button>
                </div>
              )}

              {/* Real-Time 4-Stem Audio Mixer */}
              <div className="bg-white/80 backdrop-blur-md rounded-2xl p-4 border border-black/[0.08] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#181A20]">
                      Original Audio 4-Stem Mixer
                    </div>
                    <div className="text-[11px] text-[#646462]">
                      Carve out lead/vocals or solo bass &amp; drums directly on the uploaded track.
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleBackingTrackPreset}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                        isBackingPresetActive
                          ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_4px_14px_rgba(46,255,102,0.35)]'
                          : 'bg-[#181A20] text-[#2EFF66] hover:bg-[#262932]'
                      }`}
                    >
                      {isBackingPresetActive ? 'Backing Mode: On' : 'Mute Lead (Backing)'}
                    </button>
                    <button
                      type="button"
                      onClick={resetAllStems}
                      title="Reset all stems to 100%"
                      className="px-2 py-1.5 rounded-xl bg-[#EAEAE4] hover:bg-[#DEDED6] text-[#181A20] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  {(
                    [
                      { id: 'drums' as SongStemId, label: 'Drums', Icon: Drum },
                      { id: 'bass' as SongStemId, label: 'Bass', Icon: Music2 },
                      { id: 'harmony' as SongStemId, label: 'Chords / Keys', Icon: Guitar },
                      { id: 'vocals' as SongStemId, label: 'Vocals / Lead', Icon: UserRound },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const val = stemLevels[id];
                    const isMuted = stemMuted[id] || (soloStem !== null && soloStem !== id);
                    const isSolo = soloStem === id;
                    return (
                      <div key={id} className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 w-[112px] shrink-0">
                          <Icon
                            size={13}
                            className={isMuted ? 'text-[#9B9B95]' : 'text-[#181A20]'}
                          />
                          <span
                            className={`text-xs font-semibold truncate ${
                              isMuted ? 'text-[#9B9B95] line-through' : 'text-[#181A20]'
                            }`}
                          >
                            {label}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleStemMute(id)}
                          title={`Mute ${label}`}
                          className={`w-6 h-6 rounded-md text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                            stemMuted[id]
                              ? 'bg-red-600 text-white'
                              : 'bg-[#EAEAE4] text-[#525250] hover:bg-[#DCDAD2]'
                          }`}
                        >
                          M
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleStemSolo(id)}
                          title={`Solo ${label}`}
                          className={`w-6 h-6 rounded-md text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
                            isSolo
                              ? 'bg-[#2EFF66] text-[#181A20]'
                              : 'bg-[#EAEAE4] text-[#525250] hover:bg-[#DCDAD2]'
                          }`}
                        >
                          S
                        </button>

                        <input
                          type="range"
                          min={0}
                          max={1.5}
                          step={0.05}
                          value={val}
                          onChange={(e) => {
                            const nextVal = Number(e.target.value);
                            setStemLevels((prev) => ({ ...prev, [id]: nextVal }));
                            if (nextVal > 0 && stemMuted[id]) {
                              setStemMuted((prev) => ({ ...prev, [id]: false }));
                            }
                          }}
                          aria-label={`${label} stem level`}
                          className="flex-1 min-w-[80px] accent-[#2EFF66] cursor-pointer"
                        />

                        <span className="text-[11px] font-mono-tabular font-semibold text-[#181A20] w-9 text-right shrink-0">
                          {Math.round(val * 100)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tab 3: YouTube Sync */}
        <div className={activeTab === 'youtube' ? 'block space-y-4' : 'hidden'}>
          {/* URL Input Form */}
          <form onSubmit={handleLoadYouTube} className="flex flex-col gap-2">
            <input
              type="text"
              value={ytInput}
              onChange={(e) => setYtInput(e.target.value)}
              placeholder="Paste YouTube URL (https://youtube.com/watch?v=... or youtu.be/...)"
              aria-label="YouTube Video URL"
              className="w-full bg-white/75 text-[#181A20] placeholder-[#7A7A77] text-xs rounded-2xl px-3.5 py-2.5 border border-black/[0.09] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#181A20]"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-2xl bg-[#181A20] text-[#F2F1EC] hover:bg-[#262932] text-xs font-semibold transition-colors cursor-pointer"
            >
              Load Video
            </button>
          </form>

          {ytError && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-100/80 border border-red-300 rounded-xl px-3.5 py-2.5">
              <AlertCircle size={15} className="shrink-0" />
              <span>{ytError}</span>
            </div>
          )}

          <div className="space-y-4">
            {/* YouTube Embed Player */}
            <div className="bg-[#EDEDEA] rounded-2xl overflow-hidden border border-black/[0.08] aspect-video flex items-center justify-center">
                {ytVideoId ? (
                  <div ref={ytContainerRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />
                ) : (
                  <div className="text-center p-6 text-[#646462] text-xs space-y-2">
                    <Youtube size={28} className="mx-auto text-[#8A8A84]" />
                    <p>Enter a YouTube backing track link above and click Load Video.</p>
                  </div>
                )}
              </div>

            {/* Sync Mapper + Live Mic Chromagram */}
            <div className="space-y-3">
                {/* 1. Tap-Tempo & 12-Bar Sync */}
                <div className="bg-white/60 backdrop-blur-md rounded-2xl p-4 border border-black/[0.08] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#181A20]">
                      Tap-Tempo & 12-Bar Sync ·{' '}
                      <span className="font-mono-tabular">{formatClock(ytTime)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleYtAutoLoop(!ytAutoLoopEnabled)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                        ytAutoLoopEnabled
                          ? 'bg-[#181A20] text-[#F2F1EC]'
                          : 'bg-[#D8D7D0] text-[#424240]'
                      }`}
                    >
                      {ytAutoLoopEnabled ? 'Auto-Loop 12-Bar: On' : 'Auto-Loop 12-Bar: Off'}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTapTempo}
                      className="px-3.5 py-2 rounded-xl bg-[#181A20] text-[#F2F1EC] hover:bg-[#262932] text-xs font-semibold cursor-pointer"
                    >
                      Tap Tempo ({bpm} BPM)
                    </button>
                    <button
                      type="button"
                      onClick={() => onYtSyncBar1(ytTime)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#DCDAD2] text-[#181A20] hover:bg-[#CECCC2] text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw size={13} />
                      <span>Sync Bar 1 Here</span>
                    </button>
                  </div>

                  {/* Custom Timestamp Mapper */}
                  <div className="pt-2 border-t border-[#D4D3CC] flex flex-wrap items-center gap-2">
                    <select
                      value={mapRoot}
                      onChange={(e) => setMapRoot(Number(e.target.value) as PitchClass)}
                      aria-label="Map chord root"
                      className="bg-[#F2F1EC] text-[#181A20] text-xs font-semibold rounded-xl px-2.5 py-2 border border-[#D2D2D0]"
                    >
                      {KEY_OPTIONS.map((k) => (
                        <option key={k.pitchClass} value={k.pitchClass}>
                          {k.shortName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={mapQuality}
                      onChange={(e) => setMapQuality(e.target.value as ChordQuality)}
                      aria-label="Map chord quality"
                      className="bg-[#F2F1EC] text-[#181A20] text-xs font-semibold rounded-xl px-2.5 py-2 border border-[#D2D2D0]"
                    >
                      <option value="7">Dom 7</option>
                      <option value="maj">Major</option>
                      <option value="m">Minor</option>
                      <option value="m7">m7</option>
                      <option value="m7b5">m7♭5</option>
                      <option value="dim7">°7</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onYtMapCustomChord(ytTime, mapRoot, mapQuality)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#181A20] text-[#F2F1EC] hover:bg-[#262932] text-xs font-semibold cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Pin Chord at {formatClock(ytTime)}</span>
                    </button>
                  </div>
                </div>

                {/* 2. Optional Live Mic / System Loopback Chromagram */}
                <div className="bg-white/75 backdrop-blur-md text-[#181A20] rounded-2xl p-4 border border-black/[0.08] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <Waves size={15} className="text-[#0891B2]" />
                      <span>Live Mic / System Loopback Detector</span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleMicListening}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        micActive
                          ? 'bg-red-600 text-white hover:bg-red-500'
                          : 'bg-[#181A20] text-white hover:bg-[#2C2F38]'
                      }`}
                    >
                      {micActive ? <MicOff size={13} /> : <Mic size={13} />}
                      <span>{micActive ? 'Stop Listening' : 'Listen via Mic'}</span>
                    </button>
                  </div>

                  {micError && <p className="text-xs text-red-600">{micError}</p>}

                  {micActive ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-12 gap-1 items-end h-10 pt-1 bg-[#181A20] rounded-xl px-2 pb-1.5">
                        {liveChroma.map((val, pc) => (
                          <div key={pc} className="flex flex-col items-center gap-1 h-full justify-end">
                            <div
                              className="w-full rounded-t bg-[#2EFF66] transition-all duration-75"
                              style={{ height: `${Math.max(8, Math.round(val * 100))}%` }}
                            />
                            <span className="text-[9px] font-mono-tabular text-[#C8C7C2]">
                              {getNoteName(pc as PitchClass, preferFlats)}
                            </span>
                          </div>
                        ))}
                      </div>
                      {liveMatch && (
                        <div className="text-xs text-[#525250] font-mono-tabular">
                          Live Detected:{' '}
                          <span className="text-[#181A20] font-bold">{liveMatch.symbol}</span> (
                          {liveMatch.confidence}% match)
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-[#646462]">
                      Uses `AnalyserNode` (4096-pt FFT) to extract chords live from speaker output or loopback audio.
                    </p>
                  )}
                </div>
              </div>
            </div>
        </div>
      </motion.aside>
    </>
  );
};

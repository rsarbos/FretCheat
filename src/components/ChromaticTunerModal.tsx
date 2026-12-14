import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { getAudioContext, midiToFreq, playGuitarPluck } from '../engine/audioSynth';

export interface TunerStringDef {
  id: string;
  label: string;
  subLabel: string;
  midi: number;
  side: 'left' | 'right';
  slot: 0 | 1 | 2; // top, mid, bottom on that side of 3x3 headstock
}

export interface GuitarTuningPreset {
  id: string;
  name: string;
  strings: TunerStringDef[];
}

// Left column top->bottom: D(4), A(5), E(6). Right column top->bottom: G(3), B(2), E(1)
export const GUITAR_TUNINGS: GuitarTuningPreset[] = [
  {
    id: 'standard',
    name: 'Standard E',
    strings: [
      { id: 's4', label: 'D', subLabel: '4 · D3', midi: 50, side: 'left', slot: 0 },
      { id: 's5', label: 'A', subLabel: '5 · A2', midi: 45, side: 'left', slot: 1 },
      { id: 's6', label: 'E', subLabel: '6 · E2', midi: 40, side: 'left', slot: 2 },
      { id: 's3', label: 'G', subLabel: '3 · G3', midi: 55, side: 'right', slot: 0 },
      { id: 's2', label: 'B', subLabel: '2 · B3', midi: 59, side: 'right', slot: 1 },
      { id: 's1', label: 'E', subLabel: '1 · E4', midi: 64, side: 'right', slot: 2 },
    ],
  },
  {
    id: 'drop-d',
    name: 'Drop D',
    strings: [
      { id: 's4', label: 'D', subLabel: '4 · D3', midi: 50, side: 'left', slot: 0 },
      { id: 's5', label: 'A', subLabel: '5 · A2', midi: 45, side: 'left', slot: 1 },
      { id: 's6', label: 'D', subLabel: '6 · D2', midi: 38, side: 'left', slot: 2 },
      { id: 's3', label: 'G', subLabel: '3 · G3', midi: 55, side: 'right', slot: 0 },
      { id: 's2', label: 'B', subLabel: '2 · B3', midi: 59, side: 'right', slot: 1 },
      { id: 's1', label: 'E', subLabel: '1 · E4', midi: 64, side: 'right', slot: 2 },
    ],
  },
  {
    id: 'eb',
    name: 'E♭ Down',
    strings: [
      { id: 's4', label: 'D♭', subLabel: '4 · D♭3', midi: 49, side: 'left', slot: 0 },
      { id: 's5', label: 'A♭', subLabel: '5 · A♭2', midi: 44, side: 'left', slot: 1 },
      { id: 's6', label: 'E♭', subLabel: '6 · E♭2', midi: 39, side: 'left', slot: 2 },
      { id: 's3', label: 'G♭', subLabel: '3 · G♭3', midi: 54, side: 'right', slot: 0 },
      { id: 's2', label: 'B♭', subLabel: '2 · B♭3', midi: 58, side: 'right', slot: 1 },
      { id: 's1', label: 'E♭', subLabel: '1 · E♭4', midi: 63, side: 'right', slot: 2 },
    ],
  },
  {
    id: 'open-g',
    name: 'Open G',
    strings: [
      { id: 's4', label: 'D', subLabel: '4 · D3', midi: 50, side: 'left', slot: 0 },
      { id: 's5', label: 'G', subLabel: '5 · G2', midi: 43, side: 'left', slot: 1 },
      { id: 's6', label: 'D', subLabel: '6 · D2', midi: 38, side: 'left', slot: 2 },
      { id: 's3', label: 'G', subLabel: '3 · G3', midi: 55, side: 'right', slot: 0 },
      { id: 's2', label: 'B', subLabel: '2 · B3', midi: 59, side: 'right', slot: 1 },
      { id: 's1', label: 'D', subLabel: '1 · D4', midi: 62, side: 'right', slot: 2 },
    ],
  },
];

const CHROMATIC_NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

function freqToChromaticInfo(freq: number, refA4 = 440) {
  const midiFloat = 69 + 12 * Math.log2(freq / refA4);
  const nearestMidi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - nearestMidi) * 100);
  const pc = ((nearestMidi % 12) + 12) % 12;
  const noteName = CHROMATIC_NOTE_NAMES[pc];
  const octave = Math.floor(nearestMidi / 12) - 1;
  return {
    freq,
    midi: nearestMidi,
    noteName,
    octave,
    cents: Math.max(-50, Math.min(50, cents)),
  };
}

// Autocorrelation with RMS gate + parabolic interpolation for accurate guitar pitch tracking (70Hz–1050Hz)
function detectPitchHz(buffer: Float32Array, sampleRate: number): number | null {
  const SIZE = buffer.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.012) return null;

  // Trim quiet leading/trailing tails to tighten correlation
  let r1 = 0;
  let r2 = SIZE - 1;
  const threshold = 0.2;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buffer[i]) < threshold) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buffer[SIZE - i]) < threshold) {
      r2 = SIZE - i;
      break;
    }
  }

  const trimmed = buffer.slice(r1, r2);
  const N = trimmed.length;
  if (N < 256) return null;

  const minLag = Math.floor(sampleRate / 1050);
  const maxLag = Math.min(N - 2, Math.floor(sampleRate / 68));
  if (maxLag <= minLag) return null;

  const corr = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < N - lag; i++) {
      sum += trimmed[i] * trimmed[i + lag];
    }
    corr[lag] = sum;
  }

  // Find global peak after first dip
  let bestLag = -1;
  let bestVal = -Infinity;
  // Energy at lag 0 for normalization check
  let zeroEnergy = 0;
  for (let i = 0; i < N; i++) zeroEnergy += trimmed[i] * trimmed[i];

  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (corr[lag] > corr[lag - 1] && corr[lag] >= corr[lag + 1]) {
      if (corr[lag] > bestVal) {
        bestVal = corr[lag];
        bestLag = lag;
      }
    }
  }

  if (bestLag <= 0 || bestVal < zeroEnergy * 0.32) return null;

  // Parabolic interpolation for sub-sample precision
  const y1 = corr[bestLag - 1];
  const y2 = corr[bestLag];
  const y3 = corr[bestLag + 1];
  const denom = 2 * (2 * y2 - y1 - y3);
  const shift = denom !== 0 ? (y3 - y1) / denom : 0;
  const refinedLag = bestLag + shift;
  if (refinedLag <= 0) return null;
  const hz = sampleRate / refinedLag;
  if (hz < 68 || hz > 1050) return null;
  return hz;
}

export interface ChromaticTunerStageProps {
  freqHz: number;
  noteName: string;
  cents: number;
  activeStringId: string | null;
  tuning: GuitarTuningPreset;
  onSelectString: (str: TunerStringDef) => void;
  compact?: boolean;
}

export const ChromaticTunerStage: React.FC<ChromaticTunerStageProps> = ({
  freqHz,
  noteName,
  cents,
  activeStringId,
  tuning,
  onSelectString,
  compact = false,
}) => {
  const rawSvgUid = useId();
  const svgUid = rawSvgUid.replace(/:/g, '');
  const glowId = `tuner-glow-${svgUid}`;
  const woodId = `headstock-wood-${svgUid}`;
  const pegId = `chrome-peg-${svgUid}`;
  const isInTune = Math.abs(cents) <= 5;
  const needleDeg = Math.max(-52, Math.min(52, (cents / 50) * 52));

  // Build 61 radial ticks spanning -62deg to +62deg
  const ticks = useMemo(() => {
    const count = 61;
    const arr = [];
    const cx = 180;
    const cy = 196;
    const rOuter = 136;
    const rInner = 121;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1); // 0..1
      const deg = -62 + t * 124;
      const rad = ((deg - 90) * Math.PI) / 180;
      const x1 = cx + rInner * Math.cos(rad);
      const y1 = cy + rInner * Math.sin(rad);
      const x2 = cx + rOuter * Math.cos(rad);
      const y2 = cy + rOuter * Math.sin(rad);
      const distFromCenter = Math.abs(deg);
      const color =
        distFromCenter < 7
          ? '#2EFF66'
          : distFromCenter < 26
            ? '#9EFF4E'
            : '#D9FF5B';
      const opacity = distFromCenter < 8 ? 0.98 : 0.65 - distFromCenter * 0.004;
      arr.push({ x1, y1, x2, y2, color, opacity, isCenter: i === 30 });
    }
    return arr;
  }, []);

  const leftStrings = tuning.strings.filter((s) => s.side === 'left').sort((a, b) => a.slot - b.slot);
  const rightStrings = tuning.strings.filter((s) => s.side === 'right').sort((a, b) => a.slot - b.slot);

  const mainLetter = noteName.replace('♯', '').replace('♭', '');
  const accidental = noteName.includes('♯') ? '♯' : noteName.includes('♭') ? '♭' : '';

  return (
    <div
      className={`relative overflow-hidden bg-[#050607] text-white select-none ${
        compact ? 'rounded-2xl p-4' : 'rounded-[32px] p-6 sm:p-7'
      }`}
      style={{
        backgroundImage:
          'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 0), radial-gradient(rgba(46,255,102,0.06) 1px, transparent 0)',
        backgroundSize: '26px 26px, 42px 42px',
        backgroundPosition: '0 0, 13px 13px',
      }}
    >
      {/* Top Glowing Glass Tuner Screen */}
      <div
        className={`relative mx-auto overflow-hidden border border-white/15 bg-gradient-to-b from-[#111316] via-[#070908] to-[#040704] shadow-[0_22px_50px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.22)] ${
          compact ? 'max-w-[300px] rounded-[22px] pt-3.5 pb-4 px-3' : 'max-w-[360px] rounded-[28px] pt-5 pb-5 px-5'
        }`}
      >
        {/* Bottom-edge iconic #2EFF66 horizon glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-6 h-24 rounded-full blur-xl opacity-90"
          style={{
            background:
              'radial-gradient(ellipse at 50% 95%, rgba(190,255,120,0.95) 0%, rgba(46,255,102,0.72) 38%, rgba(46,255,102,0.08) 78%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-0 h-3 rounded-full blur-md opacity-95 bg-[#B8FF78]"
        />

        {/* Top Hz Readout */}
        <div className="relative z-10 text-center">
          <div className="text-sm sm:text-base font-medium font-mono-tabular tracking-tight text-[#D6D8D4]">
            {freqHz.toFixed(freqHz >= 100 ? 0 : 1)} Hz
          </div>
          <div className="text-[10px] font-mono-tabular uppercase tracking-widest mt-0.5 text-[#8E948E]">
            {isInTune ? (
              <span className="text-[#2EFF66] font-bold">In Tune · 0¢</span>
            ) : cents < 0 ? (
              <span>{cents}¢ Flat</span>
            ) : (
              <span>+{cents}¢ Sharp</span>
            )}
          </div>
        </div>

        {/* Radial Tick Gauge + Sweeping Needle + Giant Glowing Note */}
        <div className={`relative z-10 mx-auto ${compact ? '-mt-2' : '-mt-1'}`}>
          <svg viewBox="0 0 360 198" className="w-full h-auto overflow-visible">
            <defs>
              <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Inner dotted semicircle */}
            <path
              d="M 102 152 A 92 92 0 0 1 258 152"
              fill="none"
              stroke="rgba(46, 255, 102, 0.45)"
              strokeWidth={1.6}
              strokeDasharray="1.5 6.5"
              strokeLinecap="round"
            />

            {/* Outer radial ticks */}
            {ticks.map((tk, i) => (
              <line
                key={i}
                x1={tk.x1}
                y1={tk.y1}
                x2={tk.x2}
                y2={tk.y2}
                stroke={tk.color}
                strokeWidth={tk.isCenter ? 2 : 1.15}
                opacity={tk.opacity}
                strokeLinecap="round"
              />
            ))}

            {/* Faint fixed center guide tick */}
            <line
              x1={180}
              y1={42}
              x2={180}
              y2={58}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth={1.2}
            />

            {/* Dynamic Sweeping Indicator Needle */}
            <g
              style={{
                transform: `rotate(${needleDeg}deg)`,
                transformOrigin: '180px 196px',
                transition: 'transform 110ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <line
                x1={180}
                y1={42}
                x2={180}
                y2={106}
                stroke={isInTune ? '#2EFF66' : '#E8FF66'}
                strokeWidth={2.5}
                strokeLinecap="round"
                filter={isInTune ? `url(#${glowId})` : undefined}
              />
            </g>

            {/* Big Neon Note Letter */}
            <text
              x={180}
              y={170}
              textAnchor="middle"
              fill={isInTune ? '#2EFF66' : '#A6FF78'}
              fontSize={72}
              fontWeight={600}
              fontFamily="var(--font-sans)"
              filter={`url(#${glowId})`}
              style={{ letterSpacing: '-0.03em' }}
            >
              {mainLetter}
              {accidental && (
                <tspan fontSize={32} dy={-28} dx={2}>
                  {accidental}
                </tspan>
              )}
            </text>
          </svg>
        </div>
      </div>

      {/* Bottom 3x3 Guitar Headstock + Flanking String Circles */}
      <div
        className={`relative mx-auto flex items-center justify-center ${
          compact ? 'mt-3 max-w-[300px] h-[155px]' : 'mt-5 max-w-[360px] h-[196px]'
        }`}
      >
        {/* Left 3 String Buttons (D · A · E top-to-bottom) */}
        <div className="flex flex-col justify-between h-[84%] z-10 mr-1 sm:mr-2">
          {leftStrings.map((str) => {
            const active = activeStringId === str.id;
            return (
              <button
                key={str.id}
                type="button"
                onClick={() => onSelectString(str)}
                title={`Pluck ${str.subLabel} (${midiToFreq(str.midi).toFixed(1)} Hz)`}
                aria-label={`Tune string ${str.subLabel}`}
                className={`rounded-full flex items-center justify-center font-medium transition-all cursor-pointer ${
                  compact ? 'w-9 h-9 text-base' : 'w-11 h-11 sm:w-12 sm:h-12 text-xl'
                } ${
                  active
                    ? 'border border-[#2EFF66]/85 bg-[#2EFF66]/10 text-[#2EFF66] shadow-[0_0_20px_rgba(46,255,102,0.35)] scale-105'
                    : 'border border-white/15 bg-white/[0.02] text-[#A4A8A4] hover:border-white/35 hover:text-white'
                }`}
              >
                {str.label}
              </button>
            );
          })}
        </div>

        {/* Center Gibson / Les-Paul Style 3x3 Headstock SVG */}
        <svg
          viewBox="0 0 210 210"
          className={compact ? 'w-[148px] h-[155px] shrink-0' : 'w-[186px] h-[196px] shrink-0'}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={woodId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1B1D20" />
              <stop offset="50%" stopColor="#0E0F12" />
              <stop offset="100%" stopColor="#070809" />
            </linearGradient>
            <linearGradient id={pegId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ECEEEB" />
              <stop offset="50%" stopColor="#949892" />
              <stop offset="100%" stopColor="#464947" />
            </linearGradient>
          </defs>

          {/* Left & Right Tuning Keys (3 per side) */}
          {[42, 86, 130].map((y, idx) => (
            <g key={`pegs-${idx}`}>
              {/* Left Key + Shaft */}
              <rect x={28} y={y - 3} width={28} height={6} rx={2} fill={`url(#${pegId})`} />
              <ellipse cx={22} cy={y} rx={11} ry={9} fill={`url(#${pegId})`} stroke="#232629" strokeWidth={1} />
              {/* Right Key + Shaft */}
              <rect x={154} y={y - 3} width={28} height={6} rx={2} fill={`url(#${pegId})`} />
              <ellipse cx={188} cy={y} rx={11} ry={9} fill={`url(#${pegId})`} stroke="#232629" strokeWidth={1} />
            </g>
          ))}

          {/* Headstock Body (Open-Book Top Contour) */}
          <path
            d="M 52 18 Q 78 24 105 14 Q 132 24 158 18 L 154 148 Q 140 162 135 174 L 75 174 Q 70 162 56 148 Z"
            fill={`url(#${woodId})`}
            stroke="rgba(255,255,255,0.14)"
            strokeWidth={1.3}
          />

          {/* Rosewood Fingerboard Hint below Nut */}
          <rect x={75} y={179} width={60} height={31} fill="#3E281C" />
          <line x1={75} y1={179} x2={75} y2={210} stroke="#C8C7C0" strokeWidth={1.2} />
          <line x1={135} y1={179} x2={135} y2={210} stroke="#C8C7C0" strokeWidth={1.2} />
          {/* Cream Nut */}
          <rect x={74} y={173} width={62} height={6.5} rx={1.5} fill="#E6E1D3" />

          {/* Truss Rod Bell Cover */}
          <path
            d="M 105 124 C 117 124 119 154 117 166 L 93 166 C 91 154 93 124 105 124 Z"
            fill="#121417"
            stroke="#D6D8D4"
            strokeWidth={1.2}
          />
          <circle cx={105} cy={130} r={1.6} fill="#B8BCB6" />
          <circle cx={105} cy={161} r={1.6} fill="#B8BCB6" />

          {/* 6 Strings from Nut to Posts */}
          {/* Left posts: s4=(76,42), s5=(74,86), s6=(72,130) */}
          {[
            { id: 's6', x1: 80, x2: 72, y2: 130, w: 1.7 },
            { id: 's5', x1: 90, x2: 74, y2: 86, w: 1.45 },
            { id: 's4', x1: 100, x2: 76, y2: 42, w: 1.25 },
            { id: 's3', x1: 110, x2: 134, y2: 42, w: 1.05 },
            { id: 's2', x1: 120, x2: 136, y2: 86, w: 0.9 },
            { id: 's1', x1: 130, x2: 138, y2: 130, w: 0.78 },
          ].map((st) => {
            const isActive = activeStringId === st.id;
            return (
              <g key={st.id}>
                <line
                  x1={st.x1}
                  y1={210}
                  x2={st.x1}
                  y2={176}
                  stroke={isActive ? '#2EFF66' : '#B8BCB6'}
                  strokeWidth={st.w}
                  opacity={isActive ? 1 : 0.72}
                />
                <line
                  x1={st.x1}
                  y1={174}
                  x2={st.x2}
                  y2={st.y2}
                  stroke={isActive ? '#2EFF66' : '#B8BCB6'}
                  strokeWidth={st.w}
                  opacity={isActive ? 1 : 0.72}
                />
                {/* Metallic Post Cap */}
                <circle
                  cx={st.x2}
                  cy={st.y2}
                  r={6.5}
                  fill={`url(#${pegId})`}
                  stroke={isActive ? '#2EFF66' : '#2D3034'}
                  strokeWidth={isActive ? 1.8 : 1}
                />
                <circle cx={st.x2} cy={st.y2} r={2.3} fill="#181A20" />
              </g>
            );
          })}
        </svg>

        {/* Right 3 String Buttons (G · B · E top-to-bottom) */}
        <div className="flex flex-col justify-between h-[84%] z-10 ml-1 sm:ml-2">
          {rightStrings.map((str) => {
            const active = activeStringId === str.id;
            return (
              <button
                key={str.id}
                type="button"
                onClick={() => onSelectString(str)}
                title={`Pluck ${str.subLabel} (${midiToFreq(str.midi).toFixed(1)} Hz)`}
                aria-label={`Tune string ${str.subLabel}`}
                className={`rounded-full flex items-center justify-center font-medium transition-all cursor-pointer ${
                  compact ? 'w-9 h-9 text-base' : 'w-11 h-11 sm:w-12 sm:h-12 text-xl'
                } ${
                  active
                    ? 'border border-[#2EFF66]/85 bg-[#2EFF66]/10 text-[#2EFF66] shadow-[0_0_20px_rgba(46,255,102,0.35)] scale-105'
                    : 'border border-white/15 bg-white/[0.02] text-[#A4A8A4] hover:border-white/35 hover:text-white'
                }`}
              >
                {str.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface ChromaticTunerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChromaticTunerModal: React.FC<ChromaticTunerModalProps> = ({ isOpen, onClose }) => {
  const [tuningId, setTuningId] = useState<string>('standard');
  const [micActive, setMicActive] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [freqHz, setFreqHz] = useState<number>(110.0);
  const [noteName, setNoteName] = useState<string>('A');
  const [cents, setCents] = useState<number>(0);
  const [activeStringId, setActiveStringId] = useState<string | null>('s5');

  const tuning = useMemo(
    () => GUITAR_TUNINGS.find((t) => t.id === tuningId) ?? GUITAR_TUNINGS[0],
    [tuningId]
  );
  const tuningRef = useRef(tuning);
  tuningRef.current = tuning;

  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothedHzRef = useRef<number>(110);

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicActive(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopMic();
    }
  }, [isOpen, stopMic]);

  useEffect(() => {
    return () => stopMic();
  }, [stopMic]);

  const startMic = async () => {
    if (micActive) {
      stopMic();
      return;
    }
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      micStreamRef.current = stream;
      const ctx = getAudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      source.connect(analyser);

      const timeBuf = new Float32Array(analyser.fftSize);
      setMicActive(true);

      const tick = () => {
        if (!micStreamRef.current) return;
        analyser.getFloatTimeDomainData(timeBuf);
        const rawHz = detectPitchHz(timeBuf, ctx.sampleRate);
        if (rawHz !== null) {
          // Gentle smoothing unless jumping > 10% (new string plucked)
          const prev = smoothedHzRef.current;
          const nextHz =
            Math.abs(rawHz - prev) / Math.max(prev, 1) > 0.08
              ? rawHz
              : prev * 0.65 + rawHz * 0.35;
          smoothedHzRef.current = nextHz;

          const info = freqToChromaticInfo(nextHz);
          setFreqHz(info.freq);
          setNoteName(info.noteName);
          setCents(info.cents);

          // Highlight nearest target string in active tuning
          const activeTuning = tuningRef.current;
          let nearestStr = activeTuning.strings[0];
          let bestDiff = Infinity;
          for (const st of activeTuning.strings) {
            const diff = Math.abs(12 * Math.log2(nextHz / midiToFreq(st.midi)));
            if (diff < bestDiff) {
              bestDiff = diff;
              nearestStr = st;
            }
          }
          if (bestDiff < 3.5) {
            setActiveStringId(nearestStr.id);
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setMicError('Microphone access denied. Click any headstock string letter below to tune by ear.');
      stopMic();
    }
  };

  const handleSelectReferenceString = (str: TunerStringDef) => {
    const targetHz = midiToFreq(str.midi);
    playGuitarPluck(str.midi, 1.35, 0.3);
    smoothedHzRef.current = targetHz;
    setActiveStringId(str.id);
    setFreqHz(targetHz);
    setNoteName(str.label);
    setCents(0);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="chromatic-tuner-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Chromatic Guitar Tuner"
            className="w-full max-w-[440px] rounded-[34px] bg-[#07080A] border border-white/15 shadow-[0_30px_90px_rgba(0,0,0,0.65)] overflow-hidden text-white"
          >
            {/* Header Bar */}
            <div className="px-6 pt-5 pb-2 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold tracking-tight text-white">Chromatic Tuner</h2>
                <p className="text-[11px] text-[#8E948E]">
                  A4 = 440 Hz · Click any peg to hear reference pitch
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close tuner"
                className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Obsidian Tuner Stage (exact match to design reference) */}
            <div className="px-4 pb-2">
              <ChromaticTunerStage
                freqHz={freqHz}
                noteName={noteName}
                cents={cents}
                activeStringId={activeStringId}
                tuning={tuning}
                onSelectString={handleSelectReferenceString}
              />
            </div>

            {/* Controls Footer: Mic Live Pitch + Tuning Preset Selector */}
            <div className="px-6 pb-5 pt-2 space-y-3 border-t border-white/10 bg-[#0A0B0D]">
              {micError && (
                <p className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-xl px-3 py-2">
                  {micError}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={startMic}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    micActive
                      ? 'bg-[#2EFF66] text-[#181A20] shadow-[0_0_20px_rgba(46,255,102,0.45)]'
                      : 'bg-white/12 text-white hover:bg-white/20 border border-white/15'
                  }`}
                >
                  {micActive ? <Mic size={14} /> : <MicOff size={14} />}
                  <span>{micActive ? 'Listening Live...' : 'Enable Mic Tuner'}</span>
                </button>

                <div className="flex items-center gap-1 bg-white/[0.06] p-1 rounded-xl border border-white/10">
                  {GUITAR_TUNINGS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTuningId(t.id);
                        setActiveStringId('s5');
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        tuningId === t.id
                          ? 'bg-[#2EFF66] text-[#181A20]'
                          : 'text-[#A4A8A4] hover:text-white'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#7F857F]">
                <Volume2 size={12} className="text-[#2EFF66]" />
                <span>Tap D, A, E, G, B, or E around the headstock to pluck reference tones.</span>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

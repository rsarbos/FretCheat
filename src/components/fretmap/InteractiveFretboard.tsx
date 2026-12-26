import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volume2 } from 'lucide-react';
import {
  CagedPosition,
  FretNoteInfo,
  FretRangeMax,
  LabelMode,
  PitchClass,
  SoloConceptId,
  StringSetFilter,
  TabNote,
  TimelineChord,
  ToneRole,
} from '../../types/music';
import {
  getNoteName,
  STRING_NAMES,
  STRING_NUMBERS,
  STRING_OPEN_MIDI,
  formatChordSymbol,
  getCagedBoxName,
  getCagedFretWindow,
  mod12,
  shouldUseFlats,
} from '../../engine/musicTheory';
import { playGuitarPluck } from '../../engine/audioSynth';

interface InteractiveFretboardProps {
  keyRoot: PitchClass;
  activeChord: TimelineChord;
  soloConcept: SoloConceptId;
  conceptTitle: string;
  fretboardMap: Map<PitchClass, FretNoteInfo>;
  labelMode: LabelMode;
  stringSet: StringSetFilter;
  cagedBox: CagedPosition;
  fretMax: FretRangeMax;
  chordLock: boolean;
  lickNotes?: TabNote[];
  activeLickStepIdx?: number | null;
  showLickOnFretboard?: boolean;
}

const ROLE_STYLES: Record<
  ToneRole,
  { fill: string; stroke: string; text: string; legendLabel: string; symbol: string }
> = {
  root: {
    fill: '#DC2626',
    stroke: '#FFFFFF',
    text: '#FFFFFF',
    legendLabel: 'Root (R)',
    symbol: '●',
  },
  core: {
    fill: '#C26107',
    stroke: '#FFFFFF',
    text: '#FFFFFF',
    legendLabel: 'Core (3 · 5 · ♭7)',
    symbol: '◆',
  },
  extension: {
    fill: '#0891B2',
    stroke: '#FFFFFF',
    text: '#FFFFFF',
    legendLabel: 'Extension / Pair (9 · 11 · 13)',
    symbol: '▲',
  },
  chromatic: {
    fill: '#9333EA',
    stroke: '#FFFFFF',
    text: '#FFFFFF',
    legendLabel: 'Approach / Blue (♭3 · ♭5 · ♭9)',
    symbol: '◈',
  },
};

const INLAY_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);

export const InteractiveFretboard: React.FC<InteractiveFretboardProps> = ({
  keyRoot,
  activeChord,
  soloConcept,
  conceptTitle,
  fretboardMap,
  labelMode,
  stringSet,
  cagedBox,
  fretMax,
  chordLock,
  lickNotes = [],
  activeLickStepIdx = null,
  showLickOnFretboard = false,
}) => {
  const [lastPlucked, setLastPlucked] = useState<{
    stringIndex: number;
    fret: number;
    label: string;
    ts: number;
  } | null>(null);

  const preferFlats = shouldUseFlats(keyRoot);
  const chordSymbol = formatChordSymbol(activeChord.root, activeChord.quality, preferFlats);

  const cagedWindow = useMemo(
    () => (stringSet === 'caged' ? getCagedFretWindow(activeChord.root, cagedBox) : null),
    [stringSet, activeChord.root, cagedBox]
  );

  // SVG Geometry
  const svgWidth = 1140;
  const svgHeight = 258;
  const leftMargin = 62; // Space for numbered string labels (1 e .. 6 E) & open frets
  const rightMargin = 22;
  const topMargin = 28;
  const bottomMargin = 38;
  const neckWidth = svgWidth - leftMargin - rightMargin;
  const neckHeight = svgHeight - topMargin - bottomMargin;
  const stringSpacing = neckHeight / 5;

  // Graduated realistic fret positions (subtle tapering like a real guitar neck)
  const fretPositions = useMemo(() => {
    const positions: number[] = [leftMargin]; // index 0 = nut
    let totalWeight = 0;
    const weights: number[] = [];
    for (let f = 1; f <= fretMax; f++) {
      const w = Math.pow(0.968, f - 1);
      weights.push(w);
      totalWeight += w;
    }
    let acc = leftMargin;
    for (let f = 1; f <= fretMax; f++) {
      acc += (weights[f - 1] / totalWeight) * neckWidth;
      positions.push(acc);
    }
    return positions;
  }, [fretMax, neckWidth]);

  const getNoteCenterX = (fret: number) => {
    if (fret === 0) return leftMargin - 18;
    return (fretPositions[fret - 1] + fretPositions[fret]) * 0.5;
  };

  const isStringHighlighted = (stringIdx: number) => {
    if (stringSet === '1-3') return stringIdx >= 0 && stringIdx <= 2; // 1 e, 2 B, 3 G
    if (stringSet === '2-4') return stringIdx >= 1 && stringIdx <= 3; // 2 B, 3 G, 4 D
    if (stringSet === '3-5') return stringIdx >= 2 && stringIdx <= 4; // 3 G, 4 D, 5 A
    if (stringSet === '4-6') return stringIdx >= 3 && stringIdx <= 5; // 4 D, 5 A, 6 E
    return true;
  };

  const isFretInCaged = (fret: number) => {
    if (!cagedWindow) return true;
    return fret >= cagedWindow[0] && fret <= cagedWindow[1];
  };

  const handleNoteClick = (stringIndex: number, fret: number, noteName?: string) => {
    const midi = STRING_OPEN_MIDI[stringIndex] + fret;
    playGuitarPluck(midi, 0.85, 0.24);
    setLastPlucked({
      stringIndex,
      fret,
      label: noteName ?? `String ${STRING_NAMES[stringIndex]} Fret ${fret}`,
      ts: Date.now(),
    });
  };

  const isTriadConcept =
    soloConcept === 'basic_triads' ||
    soloConcept === 'mixolydian_triad_pairs' ||
    soloConcept === 'dom9_triad_pairs' ||
    soloConcept === 'chromatic_approach_triads';

  const isTriadPairConcept =
    soloConcept === 'mixolydian_triad_pairs' ||
    soloConcept === 'dom9_triad_pairs' ||
    soloConcept === 'chromatic_approach_triads';

  const triadPairSummary = useMemo(() => {
    const r = activeChord.root;
    const primaryName = `${getNoteName(r, preferFlats)} Maj`;
    if (soloConcept === 'mixolydian_triad_pairs') {
      return {
        primary: primaryName,
        secondary: `${getNoteName(mod12(r - 2), preferFlats)} Maj`,
        secondaryColor: '#0891B2',
      };
    }
    if (soloConcept === 'dom9_triad_pairs') {
      return {
        primary: primaryName,
        secondary: `${getNoteName(mod12(r + 7), preferFlats)}m`,
        secondaryColor: '#0891B2',
      };
    }
    if (soloConcept === 'chromatic_approach_triads') {
      return {
        primary: primaryName,
        secondary: `${getNoteName(mod12(r - 1), preferFlats)} Maj (Approach)`,
        secondaryColor: '#9333EA',
      };
    }
    return null;
  }, [activeChord.root, preferFlats, soloConcept]);

  // Compute closed-position 3-string triad shape polygons for clear visual grouping
  const triadShapes = useMemo(() => {
    if (!isTriadConcept) return [];
    const stringTriplets: Array<[number, number, number]> =
      stringSet === '1-3'
        ? [[0, 1, 2]]
        : stringSet === '2-4'
          ? [[1, 2, 3]]
          : stringSet === '3-5'
            ? [[2, 3, 4]]
            : stringSet === '4-6'
              ? [[3, 4, 5]]
              : [
                  [0, 1, 2],
                  [1, 2, 3],
                  [2, 3, 4],
                  [3, 4, 5],
                ];

    const shapes: Array<{
      id: string;
      group: 'primary' | 'secondary';
      points: Array<{ sIdx: number; fret: number }>;
    }> = [];

    const groups: Array<'primary' | 'secondary'> = isTriadPairConcept
      ? ['primary', 'secondary']
      : ['primary'];

    for (const group of groups) {
      for (const [s0, s1, s2] of stringTriplets) {
        const findMatches = (sIdx: number) => {
          const res: Array<{ fret: number; pc: PitchClass }> = [];
          for (let f = 0; f <= fretMax; f++) {
            const pc = mod12(STRING_OPEN_MIDI[sIdx] + f);
            const info = fretboardMap.get(pc);
            if (!info) continue;
            if (info.triadGroup === group || info.triadGroup === 'shared') {
              if (!cagedWindow || (f >= cagedWindow[0] && f <= cagedWindow[1])) {
                res.push({ fret: f, pc });
              }
            }
          }
          return res;
        };

        const m0 = findMatches(s0);
        const m1 = findMatches(s1);
        const m2 = findMatches(s2);

        for (const n0 of m0) {
          for (const n1 of m1) {
            if (n1.pc === n0.pc) continue;
            for (const n2 of m2) {
              if (n2.pc === n0.pc || n2.pc === n1.pc) continue;
              const minF = Math.min(n0.fret, n1.fret, n2.fret);
              const maxF = Math.max(n0.fret, n1.fret, n2.fret);
              if (maxF - minF <= 3) {
                shapes.push({
                  id: `${group}-${s0}-${n0.fret}-${n1.fret}-${n2.fret}`,
                  group,
                  points: [
                    { sIdx: s0, fret: n0.fret },
                    { sIdx: s1, fret: n1.fret },
                    { sIdx: s2, fret: n2.fret },
                  ],
                });
              }
            }
          }
        }
      }
    }
    return shapes;
  }, [isTriadConcept, isTriadPairConcept, stringSet, fretMax, fretboardMap, cagedWindow]);

  const isIsolatingLick = showLickOnFretboard && lickNotes.length > 0;

  const lickNoteMap = useMemo(() => {
    const m = new Map<string, { note: TabNote; stepIndices: number[] }>();
    lickNotes.forEach((n, idx) => {
      const key = `${n.stringIndex}-${n.fret}`;
      const existing = m.get(key);
      if (existing) {
        existing.stepIndices.push(idx);
      } else {
        m.set(key, { note: n, stepIndices: [idx] });
      }
    });
    return m;
  }, [lickNotes]);

  return (
    <section
      aria-label="Interactive Guitar Fretboard"
      className="bg-white/75 backdrop-blur-xl rounded-3xl border border-white/85 shadow-[0_20px_55px_rgba(0,0,0,0.07)] overflow-hidden"
    >
      {/* Fretboard Top Readout & Color Legend */}
      <div className="px-5 md:px-7 py-4 border-b border-black/[0.07] flex flex-wrap items-center justify-between gap-4 bg-white/55">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-baseline gap-2.5">
            <AnimatePresence mode="wait">
              <motion.span
                key={chordSymbol}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16 }}
                className="text-2xl md:text-3xl font-bold tracking-tight text-[#181A20] tabular-nums"
              >
                {chordSymbol}
              </motion.span>
            </AnimatePresence>
            <span className="text-xs font-medium text-[#646462]">
              Bar {activeChord.barNumber} · {activeChord.roman}
            </span>
          </div>

          <span className="text-[#C8C7C0]" aria-hidden="true">
            /
          </span>

          <span className="text-sm font-medium text-[#424240]">{conceptTitle}</span>

          {stringSet === 'caged' && cagedWindow && (
            <>
              <span className="text-[#C8C7C0]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-mono-tabular font-semibold text-[#0E7490]">
                {getCagedBoxName(cagedBox)} (Frets {cagedWindow[0]}–{cagedWindow[1]})
              </span>
            </>
          )}

          {chordLock && (
            <>
              <span className="text-[#C8C7C0]" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-semibold text-[#B45309]">Chord Locked</span>
            </>
          )}
        </div>

        {/* Harmonic Role & Triad Pair Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#424240]">
          {triadPairSummary ? (
            <>
              <div className="flex items-center gap-1.5 whitespace-nowrap font-semibold text-[#181A20]">
                <span
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[9px] font-bold bg-[#C26107] text-white"
                  aria-hidden="true"
                >
                  ●
                </span>
                <span>Triad 1: {triadPairSummary.primary}</span>
              </div>
              <div className="flex items-center gap-1.5 whitespace-nowrap font-semibold text-[#181A20]">
                <span
                  className="inline-flex items-center justify-center w-4 h-4 rounded-[4px] text-[9px] font-bold text-white"
                  style={{ backgroundColor: triadPairSummary.secondaryColor }}
                  aria-hidden="true"
                >
                  ■
                </span>
                <span>Triad 2: {triadPairSummary.secondary}</span>
              </div>
              <span className="text-[#C8C7C0] hidden sm:inline" aria-hidden="true">
                |
              </span>
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-[#DC2626] text-white text-[9px]"
                  aria-hidden="true"
                >
                  R
                </span>
                <span>Chord Root</span>
              </div>
            </>
          ) : (
            (['root', 'core', 'extension', 'chromatic'] as ToneRole[]).map((role) => {
              const st = ROLE_STYLES[role];
              return (
                <div key={role} className="flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold shadow-xs"
                    style={{ backgroundColor: st.fill, color: st.text }}
                    aria-hidden="true"
                  >
                    {st.symbol}
                  </span>
                  <span>{st.legendLabel}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SVG Fretboard Stage */}
      <div className="p-3 md:p-5 overflow-x-auto bg-white/35">
        <div className="min-w-[820px]">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label={`Guitar fretboard showing ${conceptTitle} over ${chordSymbol}`}
          >
            {/* Satin Silver-Stone Fretboard Surface */}
            <rect
              x={leftMargin}
              y={topMargin - 10}
              width={neckWidth}
              height={neckHeight + 20}
              rx={8}
              fill="#EAEAE5"
              stroke="#D2D2CC"
              strokeWidth={1.5}
            />

            {/* CAGED Box Subtle Highlight Window */}
            {cagedWindow && cagedWindow[1] <= fretMax && (
              <motion.rect
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                x={
                  cagedWindow[0] === 0
                    ? leftMargin - 6
                    : fretPositions[Math.max(0, cagedWindow[0] - 1)] + 2
                }
                y={topMargin - 12}
                width={
                  fretPositions[Math.min(fretMax, cagedWindow[1])] -
                  (cagedWindow[0] === 0
                    ? leftMargin - 6
                    : fretPositions[Math.max(0, cagedWindow[0] - 1)]) -
                  4
                }
                height={neckHeight + 24}
                rx={6}
                fill="rgba(8, 145, 178, 0.08)"
                stroke="rgba(8, 145, 178, 0.45)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
            )}

            {/* Fretboard Inlay Dots */}
            {Array.from({ length: fretMax }, (_, idx) => idx + 1).map((fret) => {
              const cx = getNoteCenterX(fret);
              const cyMid = topMargin + neckHeight * 0.5;
              if (fret === 12) {
                return (
                  <g key={`inlay-${fret}`} opacity={0.55}>
                    <circle cx={cx} cy={topMargin + stringSpacing * 1.5} r={5.5} fill="#B8B8B0" />
                    <circle cx={cx} cy={topMargin + stringSpacing * 3.5} r={5.5} fill="#B8B8B0" />
                  </g>
                );
              }
              if (INLAY_FRETS.has(fret)) {
                return (
                  <circle
                    key={`inlay-${fret}`}
                    cx={cx}
                    cy={cyMid}
                    r={5.5}
                    fill="#B8B8B0"
                    opacity={0.5}
                  />
                );
              }
              return null;
            })}

            {/* Nut & Fret Wires */}
            <rect
              x={leftMargin - 3}
              y={topMargin - 10}
              width={6}
              height={neckHeight + 20}
              rx={2}
              fill="#181A20"
            />
            {fretPositions.slice(1).map((x, i) => (
              <line
                key={`fret-wire-${i + 1}`}
                x1={x}
                y1={topMargin - 10}
                x2={x}
                y2={topMargin + neckHeight + 10}
                stroke="#B5B5AE"
                strokeWidth={1.75}
              />
            ))}

            {/* 6 Guitar Strings (numbered 1-6 + tuning letter, realistic thickness) */}
            {STRING_NAMES.map((name, sIdx) => {
              const y = topMargin + sIdx * stringSpacing;
              const activeString = isStringHighlighted(sIdx);
              const strokeWidth = 1.1 + sIdx * 0.42;
              const strNum = STRING_NUMBERS[sIdx];
              return (
                <g key={`string-${name}`}>
                  <text
                    x={8}
                    y={y + 4}
                    fill={activeString ? '#181A20' : '#A0A09A'}
                    fontSize={11}
                    fontWeight={700}
                    fontFamily="var(--font-mono)"
                  >
                    {strNum}
                  </text>
                  <text
                    x={21}
                    y={y + 4}
                    fill={activeString ? '#646462' : '#B5B5AE'}
                    fontSize={10.5}
                    fontWeight={500}
                    fontFamily="var(--font-mono)"
                  >
                    {name}
                  </text>
                  <line
                    x1={leftMargin - 3}
                    y1={y}
                    x2={svgWidth - rightMargin}
                    y2={y}
                    stroke={activeString ? '#5A5A56' : '#C2C2BC'}
                    strokeWidth={strokeWidth}
                    opacity={activeString ? 0.85 : 0.45}
                  />
                </g>
              );
            })}

            {/* Closed Triad Shape Connector Polygons (visually groups Triad 1 vs Triad 2 grips) */}
            {triadShapes.map((shape) => {
              const pts = shape.points
                .map((p) => `${getNoteCenterX(p.fret)},${topMargin + p.sIdx * stringSpacing}`)
                .join(' ');
              const isPrimary = shape.group === 'primary';
              const secStroke =
                soloConcept === 'chromatic_approach_triads'
                  ? 'rgba(147, 51, 234, 0.55)'
                  : 'rgba(8, 145, 178, 0.55)';
              const secFill =
                soloConcept === 'chromatic_approach_triads'
                  ? 'rgba(147, 51, 234, 0.09)'
                  : 'rgba(8, 145, 178, 0.09)';

              return (
                <polygon
                  key={shape.id}
                  points={pts}
                  fill={isIsolatingLick ? 'none' : isPrimary ? 'rgba(194, 97, 7, 0.08)' : secFill}
                  stroke={
                    isIsolatingLick
                      ? 'rgba(130, 130, 124, 0.4)'
                      : isPrimary
                        ? 'rgba(194, 97, 7, 0.45)'
                        : secStroke
                  }
                  strokeWidth={1.6}
                  strokeDasharray={isPrimary ? undefined : '4 2.5'}
                  strokeLinejoin="round"
                  opacity={isIsolatingLick ? 0.12 : 1}
                  pointerEvents="none"
                />
              );
            })}

            {/* Lick Connecting Trajectory Lines (rendered cleanly beneath the single note markers) */}
            {showLickOnFretboard && lickNotes.length > 0 && (
              <g pointerEvents="none">
                {lickNotes.slice(0, -1).map((note, idx) => {
                  const next = lickNotes[idx + 1];
                  if (note.fret > fretMax || next.fret > fretMax) return null;
                  const x1 = getNoteCenterX(note.fret);
                  const y1 = topMargin + note.stringIndex * stringSpacing;
                  const x2 = getNoteCenterX(next.fret);
                  const y2 = topMargin + next.stringIndex * stringSpacing;
                  const isPassed = activeLickStepIdx !== null && idx < activeLickStepIdx;
                  const isCurrentLeg = activeLickStepIdx !== null && idx === activeLickStepIdx - 1;
                  return (
                    <line
                      key={`lick-edge-${idx}`}
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={isCurrentLeg || isPassed ? '#2EFF66' : 'rgba(24,26,32,0.42)'}
                      strokeWidth={isCurrentLeg ? 3 : 1.75}
                      strokeDasharray={isCurrentLeg ? undefined : '4 3'}
                    />
                  );
                })}
              </g>
            )}

            {/* Single Unified Note Markers & Clickable Fret Targets (no double rendering!) */}
            {STRING_NAMES.map((_, sIdx) => {
              const y = topMargin + sIdx * stringSpacing;
              return Array.from({ length: fretMax + 1 }, (__, fret) => {
                const cx = getNoteCenterX(fret);
                const pitch = mod12(STRING_OPEN_MIDI[sIdx] + fret);
                const mapped = fretboardMap.get(pitch);
                const lickEntry = lickNoteMap.get(`${sIdx}-${fret}`);
                const inLick = Boolean(lickEntry);
                const stepIndices = lickEntry?.stepIndices ?? [];
                const isActiveLickNode =
                  showLickOnFretboard &&
                  activeLickStepIdx !== null &&
                  stepIndices.includes(activeLickStepIdx);

                const inStringSet = isStringHighlighted(sIdx);
                const inCaged = isFretInCaged(fret);
                const isEmphasized = isIsolatingLick
                  ? inLick
                  : Boolean(mapped) && inStringSet && inCaged;

                // Resolve info either from harmonic map or directly from lick note
                const resolvedInfo: FretNoteInfo | undefined =
                  mapped ??
                  (isIsolatingLick && lickEntry
                    ? {
                        pitchClass: pitch,
                        noteName: getNoteName(pitch, preferFlats),
                        degreeLabel: getNoteName(pitch, preferFlats),
                        role: lickEntry.note.role,
                      }
                    : undefined);

                if (!resolvedInfo) {
                  return (
                    <circle
                      key={`empty-${sIdx}-${fret}`}
                      cx={cx}
                      cy={y}
                      r={12}
                      fill="transparent"
                      className="cursor-pointer hover:fill-black/10 transition-colors"
                      onClick={() => handleNoteClick(sIdx, fret)}
                    />
                  );
                }

                const style = ROLE_STYLES[resolvedInfo.role];
                const radius = resolvedInfo.role === 'root' ? 14.5 : 13;
                const displayText =
                  labelMode === 'notes' ? resolvedInfo.noteName : resolvedInfo.degreeLabel;
                const isSecondary = resolvedInfo.triadGroup === 'secondary';
                const isShared = resolvedInfo.triadGroup === 'shared';

                const dimmedOutForLick = isIsolatingLick && !inLick;
                const nodeFill = dimmedOutForLick
                  ? '#9A9A94'
                  : isActiveLickNode
                    ? '#181A20'
                    : style.fill;
                const nodeStroke = dimmedOutForLick
                  ? 'rgba(255,255,255,0.65)'
                  : isActiveLickNode
                    ? '#2EFF66'
                    : style.stroke;
                const nodeTextFill = isActiveLickNode ? '#2EFF66' : style.text;
                const stepBadgeText = stepIndices.map((i) => i + 1).join(',');

                return (
                  <g
                    key={`note-${sIdx}-${fret}`}
                    transform={`translate(${cx}, ${y})`}
                  >
                    <motion.g
                      initial={false}
                      animate={{
                        opacity: dimmedOutForLick ? 0.14 : isEmphasized ? 1 : 0.22,
                        scale: dimmedOutForLick
                          ? 0.78
                          : isActiveLickNode
                            ? 1.14
                            : isEmphasized
                              ? inLick && isIsolatingLick
                                ? 1.04
                                : 1
                              : 0.85,
                      }}
                      whileHover={{ scale: dimmedOutForLick ? 0.95 : 1.15 }}
                      whileTap={{ scale: 0.94 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: '0px 0px' }}
                      className="cursor-pointer"
                      onClick={() =>
                        handleNoteClick(sIdx, fret, `${resolvedInfo.noteName} (${resolvedInfo.degreeLabel})`)
                      }
                    >
                      {/* Expanding Neon Pulse when this note is currently playing in the lick */}
                      {isActiveLickNode && (
                        <motion.circle
                          key={`lick-pulse-${activeLickStepIdx}`}
                          cx={0}
                          cy={0}
                          initial={{ r: 15, opacity: 1 }}
                          animate={{ r: 30, opacity: 0 }}
                          transition={{ duration: 0.36, ease: 'easeOut' }}
                          fill="none"
                          stroke="#2EFF66"
                          strokeWidth={3}
                          pointerEvents="none"
                        />
                      )}

                      {isShared && !dimmedOutForLick && (
                        <rect
                          x={-15.5}
                          y={-15.5}
                          width={31}
                          height={31}
                          rx={7}
                          fill="none"
                          stroke={isActiveLickNode ? '#2EFF66' : '#0891B2'}
                          strokeWidth={2}
                        />
                      )}

                      {isSecondary ? (
                        <>
                          {resolvedInfo.isSecondaryRoot && !dimmedOutForLick && (
                            <rect
                              x={-16}
                              y={-16}
                              width={32}
                              height={32}
                              rx={8}
                              fill="none"
                              stroke={isActiveLickNode ? '#2EFF66' : style.fill}
                              strokeWidth={1.75}
                              opacity={0.7}
                            />
                          )}
                          <rect
                            x={-13}
                            y={-13}
                            width={26}
                            height={26}
                            rx={6}
                            fill={nodeFill}
                            stroke={nodeStroke}
                            strokeWidth={isActiveLickNode ? 2.5 : 1.75}
                          />
                        </>
                      ) : (
                        <circle
                          cx={0}
                          cy={0}
                          r={radius}
                          fill={nodeFill}
                          stroke={nodeStroke}
                          strokeWidth={
                            isActiveLickNode ? 2.5 : resolvedInfo.role === 'root' ? 2 : 1.5
                          }
                        />
                      )}

                      <text
                        x={0}
                        y={4}
                        textAnchor="middle"
                        fill={nodeTextFill}
                        fontSize={displayText.length > 2 ? 9.5 : 11}
                        fontWeight={700}
                        fontFamily="var(--font-mono)"
                        pointerEvents="none"
                      >
                        {displayText}
                      </text>

                      {/* Single Step Sequence Badge (1..N) pinned directly on this single note's shoulder */}
                      {showLickOnFretboard && inLick && (
                        <g pointerEvents="none">
                          <rect
                            x={stepBadgeText.length > 2 ? 6 : 7}
                            y={-19}
                            width={stepBadgeText.length > 2 ? 20 : 14}
                            height={14}
                            rx={7}
                            fill={isActiveLickNode ? '#2EFF66' : '#181A20'}
                            stroke={isActiveLickNode ? '#181A20' : '#FFFFFF'}
                            strokeWidth={1.3}
                          />
                          <text
                            x={stepBadgeText.length > 2 ? 16 : 14}
                            y={-9.5}
                            textAnchor="middle"
                            fill={isActiveLickNode ? '#181A20' : '#FFFFFF'}
                            fontSize={8.5}
                            fontWeight={800}
                            fontFamily="var(--font-mono)"
                          >
                            {stepBadgeText}
                          </text>
                        </g>
                      )}
                    </motion.g>
                  </g>
                );
              });
            })}

            {/* Acoustic Pluck Ripple */}
            {lastPlucked && (
              <motion.circle
                key={lastPlucked.ts}
                cx={getNoteCenterX(lastPlucked.fret)}
                cy={topMargin + lastPlucked.stringIndex * stringSpacing}
                initial={{ r: 12, opacity: 0.95 }}
                animate={{ r: 30, opacity: 0 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                fill="none"
                stroke="#2EFF66"
                strokeWidth={2.5}
                pointerEvents="none"
              />
            )}

            {/* Fret Numbers */}
            {Array.from({ length: fretMax + 1 }, (_, fret) => {
              const cx = getNoteCenterX(fret);
              const isMarker = fret === 0 || INLAY_FRETS.has(fret) || fret === 12;
              return (
                <text
                  key={`fret-num-${fret}`}
                  x={cx}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  fill={isMarker ? '#181A20' : '#8A8A84'}
                  fontSize={11}
                  fontWeight={isMarker ? 700 : 500}
                  fontFamily="var(--font-mono)"
                >
                  {fret}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Bottom Interactive Note Bar */}
      <div className="px-5 md:px-7 py-2.5 bg-white/55 border-t border-black/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs text-[#646462]">
        <div className="flex items-center gap-2">
          <Volume2 size={14} className="text-[#525250] shrink-0" />
          <span>Click any fret on the neck to audition the note pitch.</span>
        </div>
        {showLickOnFretboard && activeLickStepIdx !== null && lickNotes[activeLickStepIdx] ? (
          <span className="inline-flex items-center gap-2 font-mono-tabular font-semibold bg-[#181A20] text-white px-3 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-[#2EFF66]" aria-hidden="true" />
            <span>
              Lick Step {activeLickStepIdx + 1}/{lickNotes.length}: String{' '}
              {STRING_NUMBERS[lickNotes[activeLickStepIdx].stringIndex]} (
              {STRING_NAMES[lickNotes[activeLickStepIdx].stringIndex]}) · Fret{' '}
              {lickNotes[activeLickStepIdx].fret}
              {lickNotes[activeLickStepIdx].technique
                ? ` (${lickNotes[activeLickStepIdx].technique === 's' ? 'slide' : lickNotes[activeLickStepIdx].technique === 'h' ? 'hammer' : 'bend'})`
                : ''}
            </span>
          </span>
        ) : (
          lastPlucked && (
            <span className="font-mono-tabular font-semibold text-[#181A20]">
              Plucked: {lastPlucked.label} · Fret {lastPlucked.fret}
            </span>
          )
        )}
      </div>
    </section>
  );
};

import React from 'react';
import { Voicing } from '../engine/music';

interface MiniChordDiagramProps {
  voicing: Voicing;
  numStrings?: number;
}

export const MiniChordDiagram: React.FC<MiniChordDiagramProps> = ({
  voicing,
  numStrings = 6,
}) => {
  const isBox = Boolean(voicing.isScaleBox);
  const numRows = isBox ? Math.max(5, Math.min(6, voicing.span + 1)) : 5;
  const fullFrets = voicing.fullStringFrets;
  const nzFrets = voicing.frets.filter((f) => f > 0);
  const baseFret = nzFrets.length === 0 || Math.max(...nzFrets) <= numRows ? 1 : Math.min(...nzFrets);

  const width = 92;
  const height = 74;
  const gridLeft = 24;
  const gridRight = 82;
  const gridTop = 16;
  const gridBottom = 66;
  const sxStep = (gridRight - gridLeft) / (numStrings - 1);
  const syStep = (gridBottom - gridTop) / numRows;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-label={`Chord diagram for ${voicing.shapeLabel}, tab ${voicing.tabString}`}
    >
      {/* Base fret number */}
      {baseFret > 1 && (
        <text
          x={gridLeft - 5}
          y={gridTop + syStep * 0.5 + 3}
          textAnchor="end"
          className="fill-zinc-500 font-mono text-[8.5px] font-medium"
        >
          {baseFret}fr
        </text>
      )}

      {/* Horizontal frets */}
      {Array.from({ length: numRows + 1 }).map((_, r) => {
        const y = gridTop + r * syStep;
        const isNut = r === 0 && baseFret === 1;
        return (
          <line
            key={`f-${r}`}
            x1={gridLeft}
            y1={y}
            x2={gridRight}
            y2={y}
            stroke={isNut ? '#09090B' : '#D4D4D8'}
            strokeWidth={isNut ? 2.5 : 1}
          />
        );
      })}

      {/* Vertical strings */}
      {Array.from({ length: numStrings }).map((_, s) => {
        const x = gridLeft + s * sxStep;
        return (
          <line
            key={`s-${s}`}
            x1={x}
            y1={gridTop}
            x2={x}
            y2={gridBottom}
            stroke="#A1A1AA"
            strokeWidth={1}
          />
        );
      })}

      {/* Muted x and Open o markers */}
      {fullFrets.map((fVal, sIdx) => {
        const cx = gridLeft + sIdx * sxStep;
        const cy = gridTop - 7;
        if (fVal === null) {
          return (
            <g key={`m-${sIdx}`} stroke="#A1A1AA" strokeWidth={1.1}>
              <line x1={cx - 2.3} y1={cy - 2.3} x2={cx + 2.3} y2={cy + 2.3} />
              <line x1={cx - 2.3} y1={cy + 2.3} x2={cx + 2.3} y2={cy - 2.3} />
            </g>
          );
        }
        if (fVal === 0) {
          return (
            <circle
              key={`o-${sIdx}`}
              cx={cx}
              cy={cy}
              r={2.5}
              fill="none"
              stroke="#09090B"
              strokeWidth={1.2}
            />
          );
        }
        return null;
      })}

      {/* Active finger dots */}
      {voicing.strings.map((sIdx, i) => {
        const fVal = voicing.frets[i];
        if (fVal <= 0) return null;
        const rowOffset = fVal - baseFret + 0.5;
        if (rowOffset < 0 || rowOffset > numRows) return null;
        const cx = gridLeft + sIdx * sxStep;
        const cy = gridTop + rowOffset * syStep;
        const isRoot = voicing.roles[i] === 'R';
        return (
          <circle
            key={`d-${sIdx}-${fVal}-${i}`}
            cx={cx}
            cy={cy}
            r={isBox ? 3.1 : 3.8}
            fill={isRoot ? '#09090B' : '#FFFFFF'}
            stroke="#09090B"
            strokeWidth={isBox ? 1.2 : 1.5}
          />
        );
      })}
    </svg>
  );
};

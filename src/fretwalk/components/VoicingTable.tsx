import React from 'react';
import { Volume2 } from 'lucide-react';
import { ChordWalk, formatStepChordName } from '../engine/music';
import { MiniChordDiagram } from './MiniChordDiagram';

interface VoicingTableProps {
  walk: ChordWalk;
  activeStepIndex: number;
  onSelectAndAudition: (stepIndex: number) => void;
}

export const VoicingTable: React.FC<VoicingTableProps> = ({
  walk,
  activeStepIndex,
  onSelectAndAudition,
}) => {
  return (
    <section id="voicings" className="pt-16 pb-16 border-t border-zinc-200 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Voicing Sequence{' '}
            <span className="font-normal text-zinc-400">·</span>{' '}
            <span>{walk.chordName}</span>
          </h2>
          <p className="text-sm text-zinc-500">
            {walk.voicingLabel} · Strings {walk.groupDisplay} · Tuning{' '}
            <span className="font-mono">{walk.tuning.label}</span>
          </p>
        </div>
        <p className="text-xs text-zinc-500">
          Select any shape to jump on the fretboard and audition its plucked voicing.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-950 text-xs font-medium text-zinc-500">
              <th className="py-3 pr-4 w-12 font-mono">Step</th>
              <th className="py-3 px-4">
                {walk.category === 'diatonic' || walk.category === 'progression'
                  ? 'Chord & Function'
                  : walk.isBoxWalk
                    ? 'Scale / Arpeggio & Box'
                    : 'Chord & Shape'}
              </th>
              <th className="py-3 px-4">Diagram</th>
              <th className="py-3 px-4">
                {walk.isBoxWalk ? 'Box Range' : 'Tab (Low–High)'}
              </th>
              <th className="py-3 px-4">Notes</th>
              <th className="py-3 px-4">Intervals</th>
              <th className="py-3 px-4 text-right font-mono">Fret Span</th>
              <th className="py-3 pl-4 text-right">Audition</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 text-sm">
            {walk.steps.map((step, idx) => {
              const isActive = idx === activeStepIndex;
              const displayChordName = formatStepChordName(walk, step);
              const displayNotes =
                walk.category === 'caged'
                  ? Array.from(new Set(step.noteNames)).join(' · ')
                  : step.noteNames.join(' · ');
              const displayRoles =
                walk.category === 'caged'
                  ? Array.from(new Set(step.roles)).join('–')
                  : step.roles.join('–');
              return (
                <tr
                  key={`${step.shapeLabel}-${idx}`}
                  onClick={() => onSelectAndAudition(idx)}
                  className={`cursor-pointer transition-colors ${
                    isActive ? 'bg-zinc-50' : 'hover:bg-zinc-50/60'
                  }`}
                >
                  <td className="py-4 pr-4 font-mono tabular-nums text-xs text-zinc-500 align-middle">
                    <span className={isActive ? 'font-semibold text-zinc-950' : ''}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </td>
                  <td className="py-4 px-4 align-middle whitespace-nowrap">
                    <div className="flex flex-col">
                      <span
                        className={`font-semibold ${
                          isActive ? 'text-zinc-950 underline underline-offset-4' : 'text-zinc-900'
                        }`}
                      >
                        {displayChordName}
                      </span>
                      <span className="text-xs text-zinc-500">{step.shapeLabel}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 align-middle">
                    <MiniChordDiagram voicing={step} numStrings={walk.tuning.numStrings} />
                  </td>
                  <td className="py-4 px-4 font-mono tabular-nums text-sm text-zinc-950 whitespace-nowrap align-middle">
                    {step.tabString}
                  </td>
                  <td className="py-4 px-4 font-mono text-xs text-zinc-700 whitespace-nowrap align-middle">
                    {displayNotes}
                  </td>
                  <td className="py-4 px-4 font-mono text-xs text-zinc-500 whitespace-nowrap align-middle">
                    {displayRoles}
                  </td>
                  <td className="py-4 px-4 text-right font-mono tabular-nums text-xs text-zinc-600 whitespace-nowrap align-middle">
                    {step.minFret}–{step.maxFret}
                  </td>
                  <td className="py-4 pl-4 text-right align-middle">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectAndAudition(idx);
                      }}
                      aria-label={`Play ${displayChordName} ${step.shapeLabel}`}
                      className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                        isActive
                          ? 'border-zinc-950 bg-zinc-950 text-white'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-950 hover:text-zinc-950'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Play</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};

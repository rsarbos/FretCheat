import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronUp, ChevronDown, Check, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CagedPosition,
  FretRangeMax,
  LabelMode,
  PitchClass,
  ProgressionMode,
  SoloCategory,
  SoloConceptId,
  StringSetFilter,
} from '../../types/music';
import { KEY_OPTIONS, SOLO_CONCEPT_OPTIONS, getCagedBoxName } from '../../engine/musicTheory';
import { isConceptFree, isKeyFree } from '../../config/billing';

interface StudioControlBarProps {
  keyRoot: PitchClass;
  onChangeKey: (k: PitchClass) => void;
  progressionMode: ProgressionMode;
  onChangeProgressionMode: (m: ProgressionMode) => void;
  hasDetectedChords: boolean;
  soloConcept: SoloConceptId;
  onChangeSoloConcept: (c: SoloConceptId) => void;
  labelMode: LabelMode;
  onChangeLabelMode: (m: LabelMode) => void;
  stringSet: StringSetFilter;
  onChangeStringSet: (s: StringSetFilter) => void;
  cagedBox: CagedPosition;
  onChangeCagedBox: (b: CagedPosition) => void;
  fretMax: FretRangeMax;
  onChangeFretMax: (f: FretRangeMax) => void;
  isPro?: boolean;
}

const CATEGORY_LABELS: Record<SoloCategory, string> = {
  triads: 'Category A · Triads & Triad Pairs',
  scales: 'Category B · Scales & Modes',
  arpeggios: 'Category C · Arpeggios & Substitutions',
  altered: 'Category D · Jazz & Altered Tension',
  intervals: 'Category E · Guide Tones & Double-Stops',
};

export const StudioControlBar: React.FC<StudioControlBarProps> = ({
  keyRoot,
  onChangeKey,
  progressionMode,
  onChangeProgressionMode,
  hasDetectedChords,
  soloConcept,
  onChangeSoloConcept,
  labelMode,
  onChangeLabelMode,
  stringSet,
  onChangeStringSet,
  cagedBox,
  onChangeCagedBox,
  fretMax,
  onChangeFretMax,
  isPro = true,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{
    openUp: boolean;
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({
    openUp: true,
    bottom: 80,
    left: 20,
    width: 340,
    maxHeight: 380,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const activeConceptObj =
    SOLO_CONCEPT_OPTIONS.find((c) => c.id === soloConcept) ?? SOLO_CONCEPT_OPTIONS[0];

  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceAbove = rect.top - 16;
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const openUp = spaceAbove >= spaceBelow || spaceBelow < 240;
    const maxHeight = Math.max(200, Math.min(440, openUp ? spaceAbove : spaceBelow));
    const width = Math.max(rect.width, 340);
    const left = Math.min(rect.left, window.innerWidth - width - 12);

    setMenuPos({
      openUp,
      top: openUp ? undefined : rect.bottom + 8,
      bottom: openUp ? window.innerHeight - rect.top + 8 : undefined,
      left: Math.max(12, left),
      width,
      maxHeight,
    });
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    updateMenuPosition();

    const handleScrollOrResize = () => updateMenuPosition();
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [dropdownOpen, updateMenuPosition]);

  const categories: SoloCategory[] = ['triads', 'scales', 'arpeggios', 'altered', 'intervals'];

  const dropdownPortal =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: menuPos.openUp ? 8 : -8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: menuPos.openUp ? 6 : -6, scale: 0.985 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                role="listbox"
                aria-label="Soloing Concepts"
                style={{
                  position: 'fixed',
                  top: menuPos.top,
                  bottom: menuPos.bottom,
                  left: menuPos.left,
                  width: menuPos.width,
                  maxHeight: menuPos.maxHeight,
                  zIndex: 9999,
                }}
                className="bg-white/95 backdrop-blur-2xl text-[#181A20] rounded-2xl border border-black/[0.1] shadow-[0_24px_64px_rgba(0,0,0,0.22)] overflow-y-auto p-2"
              >
                {categories.map((cat) => {
                  const items = SOLO_CONCEPT_OPTIONS.filter((o) => o.category === cat);
                  return (
                    <div key={cat} className="mb-2 last:mb-0">
                      <div className="px-3 py-1.5 text-[11px] font-semibold text-[#6E6E6B] border-b border-black/[0.06]">
                        {CATEGORY_LABELS[cat]}
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {items.map((item) => {
                          const isSelected = item.id === soloConcept;
                          const isLocked = !isPro && !isConceptFree(item.id);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                onChangeSoloConcept(item.id);
                                if (!isLocked) {
                                  setDropdownOpen(false);
                                }
                              }}
                              className={`w-full flex items-start justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#181A20] text-[#F2F1EC] ring-1 ring-[#2EFF66]/60'
                                  : 'hover:bg-[#EAEAE4] text-[#181A20]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-semibold leading-snug">
                                  <span>{item.name}</span>
                                  {isLocked && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#181A20]/10 text-[#181A20] text-[9px] font-bold uppercase tracking-wide shrink-0">
                                      <Lock size={9} />
                                      Pro
                                    </span>
                                  )}
                                </div>
                                <div
                                  className={`text-[11px] mt-0.5 ${
                                    isSelected ? 'text-[#C8C7C2]' : 'text-[#646462]'
                                  }`}
                                >
                                  {item.subtitle}
                                </div>
                              </div>
                              {isSelected && <Check size={15} className="shrink-0 mt-0.5 text-[#2EFF66]" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <nav
      id="controls"
      aria-label="Bottom Studio Toggle Bar"
      className="md:sticky md:bottom-3 z-40 bg-white/82 backdrop-blur-2xl text-[#181A20] rounded-3xl px-4 py-3 border border-white/90 shadow-[0_18px_50px_rgba(0,0,0,0.12)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* 1. Key Selector */}
        <div className="relative shrink-0">
          <select
            id="key-selector"
            aria-label="Musical Key"
            value={keyRoot}
            onChange={(e) => onChangeKey(Number(e.target.value) as PitchClass)}
            className="appearance-none bg-[#EDEDEA]/90 hover:bg-[#E2E2DC] text-[#181A20] font-semibold text-xs rounded-xl px-3 py-2 pr-7 border border-black/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2EFF66] transition-colors cursor-pointer"
          >
            {KEY_OPTIONS.map((k) => {
              const locked = !isPro && !isKeyFree(k.pitchClass);
              return (
                <option key={k.pitchClass} value={k.pitchClass}>
                  Key: {k.label}{locked ? ' (Pro)' : ''}
                </option>
              );
            })}
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#525250]"
          />
        </div>

        {/* 2. Progression Mode */}
        <div
          role="tablist"
          aria-label="Progression Mode"
          className="flex items-center gap-0.5 p-1 bg-[#EDEDEA]/90 rounded-xl border border-black/[0.06]"
        >
          {(
            [
              { id: '12-bar', label: '12-Bar' },
              { id: 'quick-change', label: 'Quick' },
              { id: 'jazz-blues', label: 'Jazz' },
              { id: 'detected', label: 'Detected' },
            ] as Array<{ id: ProgressionMode; label: string }>
          ).map((opt) => {
            const active = progressionMode === opt.id;
            const disabled = opt.id === 'detected' && !hasDetectedChords;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={disabled}
                onClick={() => onChangeProgressionMode(opt.id)}
                className={`relative px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  active ? 'text-[#2EFF66]' : 'text-[#4A4A48] hover:text-[#181A20]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="progression-mode-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 bg-[#181A20] rounded-lg shadow-xs"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3. Dynamic Soloing Concept Dropdown (opens upward) */}
        <div className="relative flex-1 min-w-[210px] max-w-[330px]">
          <button
            ref={triggerRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={dropdownOpen}
            aria-label="Dynamic Soloing Concept"
            onClick={() => setDropdownOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 bg-[#181A20] text-white hover:bg-[#272A33] rounded-xl px-3.5 py-2 text-left transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2EFF66]"
          >
            <span className="inline-flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full bg-[#2EFF66] shadow-[0_0_8px_#2EFF66] shrink-0"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold truncate">{activeConceptObj.shortName}</span>
            </span>
            <ChevronUp
              size={15}
              className={`shrink-0 text-[#2EFF66] transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
          {dropdownPortal}
        </div>

        {/* 4. Labels Toggle */}
        <div
          aria-label="Label Display Mode"
          className="flex items-center gap-0.5 p-1 bg-[#EDEDEA]/90 rounded-xl border border-black/[0.06]"
        >
          {(
            [
              { id: 'degrees', label: 'Degrees' },
              { id: 'notes', label: 'Notes' },
            ] as Array<{ id: LabelMode; label: string }>
          ).map((opt) => {
            const active = labelMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLabelMode(opt.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-[#181A20] text-[#2EFF66]' : 'text-[#4A4A48] hover:text-[#181A20]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* 5. Numbered String Sets & CAGED Box */}
        <div id="tour-string-sets" className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="String Set Filter"
            className="flex items-center gap-0.5 p-1 bg-[#EDEDEA]/90 rounded-xl border border-black/[0.06]"
          >
            {(
              [
                { id: 'all', label: '1–6', title: 'All 6 Strings (1 e – 6 E)' },
                { id: '1-3', label: '1–3', title: 'Strings 1–3 (e–B–G)' },
                { id: '2-4', label: '2–4', title: 'Strings 2–4 (B–G–D)' },
                { id: '3-5', label: '3–5', title: 'Strings 3–5 (G–D–A)' },
                { id: '4-6', label: '4–6', title: 'Strings 4–6 (D–A–E)' },
                { id: 'caged', label: 'CAGED', title: 'CAGED Position Box (1–5)' },
              ] as Array<{ id: StringSetFilter; label: string; title: string }>
            ).map((opt) => {
              const active = stringSet === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.title}
                  aria-label={opt.title}
                  aria-pressed={active}
                  onClick={() => onChangeStringSet(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'bg-[#181A20] text-[#2EFF66]' : 'text-[#4A4A48] hover:text-[#181A20]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {stringSet === 'caged' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-0.5 p-1 bg-[#EDEDEA]/90 rounded-xl border border-black/[0.06]"
              >
                {([1, 2, 3, 4, 5] as CagedPosition[]).map((box) => (
                  <button
                    key={box}
                    type="button"
                    title={getCagedBoxName(box)}
                    onClick={() => onChangeCagedBox(box)}
                    className={`px-2 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg transition-colors cursor-pointer ${
                      cagedBox === box
                        ? 'bg-[#181A20] text-[#2EFF66]'
                        : 'text-[#4A4A48] hover:text-[#181A20]'
                    }`}
                  >
                    {box}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 6. Fret Range */}
        <div className="flex items-center gap-0.5 p-1 bg-[#EDEDEA]/90 rounded-xl border border-black/[0.06]">
          {([15, 22] as FretRangeMax[]).map((range) => {
            const active = fretMax === range;
            return (
              <button
                key={range}
                type="button"
                onClick={() => onChangeFretMax(range)}
                className={`px-2.5 py-1.5 text-xs font-mono-tabular font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'bg-[#181A20] text-[#2EFF66]' : 'text-[#4A4A48] hover:text-[#181A20]'
                }`}
              >
                0–{range}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

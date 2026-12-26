import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  AlertTriangle,
  MousePointerClick,
} from 'lucide-react';
import {
  FretPathBox,
  FretPathLayoutMode,
  FretPathNote,
  FretPathRole,
  FretPathSection,
  FretPathSheet,
  FretPathTechnique,
} from '../../types/fretPath';
import { FRET_PATH_PRESETS } from '../../data/fretPathPresets';
import {
  renumberPathBoxNotes,
  validateFretPathSheet,
} from '../../engine/fretPathValidator';
import {
  exportPosterPdfPrint,
  exportPosterPng2x,
  getExportCount,
  incrementExportCount,
  loadSavedSheets,
  markSoftSignupCompleted,
  persistSavedSheets,
  readSoftSignupCompleted,
} from '../../engine/fretPathExport';
import { FretPathPosterSvg } from './FretPathPosterSvg';
import { FretCheatLogo } from '../shared/FretCheatLogo';
import { SoftSignupModal, SoftSignupReason } from '../shared/SoftSignupModal';
import { YouTubeSongImport } from './YouTubeSongImport';
import { SimilarSongsPanel } from './SimilarSongsPanel';
import { SimilarSong } from '../../data/similarSongs';
import { YouTubeSongAnalysis, YouTubeSongResponse } from '../../engine/youtubeSongSheet';

interface CheatSheetPageProps {
  initialSheet?: FretPathSheet | null;
  onNavigateHome: () => void;
  onOpenStudio: () => void;
}

const TECHNIQUES: Array<{ id: FretPathTechnique | 'none'; label: string; title: string }> = [
  { id: 'none', label: 'None', title: 'Plain note' },
  { id: 'h', label: 'h', title: 'Hammer-on' },
  { id: 'p', label: 'p', title: 'Pull-off' },
  { id: 'b', label: 'b', title: 'Bend' },
  { id: '/', label: '/', title: 'Slide' },
];

const LAYOUT_MODES: Array<{ id: FretPathLayoutMode; label: string; title: string }> = [
  { id: 'path-only', label: 'Path Only', title: 'Clean fretboard boxes only' },
  { id: 'path-tab', label: 'Path + TAB', title: 'Fretboard boxes + synced 6-string TAB strip' },
  { id: 'step-cards', label: 'Step Cards', title: 'Fretboard boxes + numbered step sequence pills' },
];

export const CheatSheetPage: React.FC<CheatSheetPageProps> = ({
  initialSheet,
  onNavigateHome,
  onOpenStudio,
}) => {
  const [sheet, setSheet] = useState<FretPathSheet>(() => {
    if (initialSheet) return structuredClone(initialSheet);
    return structuredClone(FRET_PATH_PRESETS[0]);
  });
  const [songAnalysis, setSongAnalysis] = useState<YouTubeSongAnalysis | null>(null);
  const [similarSongs, setSimilarSongs] = useState<SimilarSong[]>([]);

  const [savedSheets, setSavedSheets] = useState<FretPathSheet[]>(() =>
    loadSavedSheets<FretPathSheet>()
  );

  // Active selection for click-to-plot editing
  const [selectedSectionIdx, setSelectedSectionIdx] = useState(0);
  const [selectedBoxIdx, setSelectedBoxIdx] = useState(0);

  // Brush settings for plotting notes directly on SVG mini-boxes
  const [brushRole, setBrushRole] = useState<FretPathRole>('tone');
  const [brushTech, setBrushTech] = useState<FretPathTechnique | 'none'>('none');
  const [brushTechLabel, setBrushTechLabel] = useState('');
  const [brushFinger, setBrushFinger] = useState<1 | 2 | 3 | 4>(1);
  const [layoutMode, setLayoutMode] = useState<FretPathLayoutMode>('path-tab');
  const [showWatermark, setShowWatermark] = useState(true);
  const [interactiveEdit, setInteractiveEdit] = useState(true);

  // Account & Soft-gate state
  const [signedUp, setSignedUp] = useState<boolean>(() => readSoftSignupCompleted());
  const [signupReason, setSignupReason] = useState<SoftSignupReason | null>(null);
  const [pendingAction, setPendingAction] = useState<'remove-watermark' | 'save-sheet' | null>(null);

  // Export UI state
  const [exporting, setExporting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const posterSvgRef = useRef<SVGSVGElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const validation = useMemo(() => validateFretPathSheet(sheet), [sheet]);

  const safeSectionIdx = Math.min(selectedSectionIdx, Math.max(0, sheet.sections.length - 1));
  const activeSection = sheet.sections[safeSectionIdx];
  const safeBoxIdx = Math.min(selectedBoxIdx, Math.max(0, (activeSection?.boxes.length ?? 1) - 1));
  const activeBox = activeSection?.boxes[safeBoxIdx];

  // Helper to update a specific box cleanly
  const updateBox = (
    secIdx: number,
    bIdx: number,
    updater: (box: FretPathBox, section: FretPathSection) => FretPathBox
  ) => {
    setSheet((prev) => ({
      ...prev,
      sections: prev.sections.map((sec, s) => {
        if (s !== secIdx) return sec;
        return {
          ...sec,
          boxes: sec.boxes.map((box, b) => (b === bIdx ? updater(box, sec) : box)),
        };
      }),
    }));
  };

  // Click-to-plot directly on the SVG poster mini-box
  const handlePlotNote = (
    secIdx: number,
    bIdx: number,
    stringNum: 1 | 2 | 3 | 4 | 5 | 6,
    fret: number
  ) => {
    setSelectedSectionIdx(secIdx);
    setSelectedBoxIdx(bIdx);

    updateBox(secIdx, bIdx, (box, section) => {
      if (box.type === 'chord') {
        // Toggle dot on/off in chord mode
        const existingIdx = box.notes.findIndex(
          (n) => n.string === stringNum && n.fret === fret
        );
        if (existingIdx >= 0) {
          return {
            ...box,
            notes: box.notes.filter((_, idx) => idx !== existingIdx),
          };
        }
        const nextNote: FretPathNote = {
          finger: brushFinger,
          string: stringNum,
          fret,
          role: brushRole,
        };
        return {
          ...box,
          notes: [...box.notes.filter((n) => n.string !== stringNum), nextNote],
        };
      }

      // Path mode: append strictly sequential next step
      // Determine starting step if previous box in this section ends with a continuous sequence
      let startBase = 1;
      if (box.notes.length === 0 && bIdx > 0) {
        const prevBox = section.boxes[bIdx - 1];
        if (prevBox.type === 'path' && prevBox.notes.length > 0) {
          const prevMax = Math.max(...prevBox.notes.map((n) => n.step ?? 0));
          if (prevMax > 0) startBase = prevMax + 1;
        }
      } else if (box.notes.length > 0) {
        startBase = Math.max(...box.notes.map((n) => n.step ?? 0)) + 1;
      }

      const prevNote = box.notes[box.notes.length - 1];
      let autoLabel = brushTechLabel.trim() || undefined;
      if (!autoLabel && brushTech !== 'none') {
        if (brushTech === 'h' && prevNote && prevNote.string === stringNum && prevNote.fret < fret) {
          autoLabel = `${prevNote.fret}h${fret}`;
        } else if (brushTech === 'p' && prevNote && prevNote.string === stringNum && prevNote.fret > fret) {
          autoLabel = `${prevNote.fret}p${fret}`;
        } else if (brushTech === '/' && prevNote && prevNote.string === stringNum) {
          autoLabel = `${prevNote.fret}/${fret}`;
        } else if (brushTech === 'b') {
          autoLabel = `${fret}b${fret + 2}`;
        }
      }

      const newNote: FretPathNote = {
        step: startBase,
        string: stringNum,
        fret,
        role: brushRole,
        ...(brushTech !== 'none' ? { technique: brushTech } : {}),
        ...(autoLabel ? { techLabel: autoLabel } : {}),
      };

      const nextOpenStrings =
        fret === 0
          ? Array.from(new Set([...(box.openStrings ?? []), stringNum]))
          : box.openStrings;

      return {
        ...box,
        openStrings: nextOpenStrings,
        notes: [...box.notes, newNote],
      };
    });

    if (brushTechLabel.trim()) setBrushTechLabel('');
    showToast(`Plotted string ${stringNum} · fret ${fret}`);
  };

  // Cycle open (○) -> muted (×) -> clear above the nut line
  const handleToggleHeaderString = (
    secIdx: number,
    bIdx: number,
    stringNum: 1 | 2 | 3 | 4 | 5 | 6
  ) => {
    setSelectedSectionIdx(secIdx);
    setSelectedBoxIdx(bIdx);
    updateBox(secIdx, bIdx, (box) => {
      const open = new Set(box.openStrings ?? []);
      const muted = new Set(box.mutedStrings ?? []);
      if (open.has(stringNum)) {
        open.delete(stringNum);
        muted.add(stringNum);
      } else if (muted.has(stringNum)) {
        muted.delete(stringNum);
      } else {
        open.add(stringNum);
      }
      return {
        ...box,
        openStrings: open.size > 0 ? Array.from(open).sort((a, b) => b - a) : undefined,
        mutedStrings: muted.size > 0 ? Array.from(muted).sort((a, b) => b - a) : undefined,
      };
    });
  };

  const handleUndoStep = () => {
    if (!activeBox || activeBox.notes.length === 0) return;
    updateBox(safeSectionIdx, safeBoxIdx, (box) => {
      const trimmed = box.notes.slice(0, -1);
      return box.type === 'path' && trimmed.length > 0
        ? { ...box, notes: trimmed }
        : { ...box, notes: trimmed };
    });
    showToast('Removed last note');
  };

  const handleClearBox = () => {
    if (!activeBox) return;
    updateBox(safeSectionIdx, safeBoxIdx, (box) => ({
      ...box,
      notes: [],
      openStrings: undefined,
      mutedStrings: undefined,
    }));
    showToast(`Cleared "${activeBox.label}"`);
  };

  const handleFixStepNumbers = () => {
    setSheet((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => ({
        ...sec,
        boxes: sec.boxes.map((box) => renumberPathBoxNotes(box, 1)),
      })),
    }));
    showToast('Renumbered path steps sequentially');
  };

  const handleAddBox = () => {
    if (!activeSection || activeSection.boxes.length >= 4) {
      showToast('Max 4 mini-boxes per section for clean poster print');
      return;
    }
    const newBox: FretPathBox = {
      label: `Box ${activeSection.boxes.length + 1}`,
      startFret: activeBox?.startFret ?? 0,
      fretCount: 4,
      type: 'path',
      notes: [],
    };
    setSheet((prev) => ({
      ...prev,
      sections: prev.sections.map((sec, idx) =>
        idx === safeSectionIdx ? { ...sec, boxes: [...sec.boxes, newBox] } : sec
      ),
    }));
    setSelectedBoxIdx(activeSection.boxes.length);
  };

  const handleDeleteBox = (bIdx: number) => {
    if (!activeSection || activeSection.boxes.length <= 1) return;
    setSheet((prev) => ({
      ...prev,
      sections: prev.sections.map((sec, idx) =>
        idx === safeSectionIdx
          ? { ...sec, boxes: sec.boxes.filter((_, i) => i !== bIdx) }
          : sec
      ),
    }));
    setSelectedBoxIdx(Math.max(0, bIdx - 1));
  };

  const handleAddSection = () => {
    if (sheet.sections.length >= 4) {
      showToast('Poster layout supports up to 4 sections cleanly');
      return;
    }
    const nextNum = sheet.sections.length + 1;
    const newSec: FretPathSection = {
      number: nextNum,
      title: `NEW SECTION ${nextNum}`,
      caption: 'Click strings and frets on the mini-box to build your path:',
      boxes: [
        {
          label: 'New Fret Path',
          startFret: 0,
          fretCount: 4,
          type: 'path',
          notes: [],
        },
      ],
    };
    setSheet((prev) => ({ ...prev, sections: [...prev.sections, newSec] }));
    setSelectedSectionIdx(sheet.sections.length);
    setSelectedBoxIdx(0);
  };

  const handleDeleteSection = (sIdx: number) => {
    if (sheet.sections.length <= 1) return;
    setSheet((prev) => ({
      ...prev,
      sections: prev.sections
        .filter((_, idx) => idx !== sIdx)
        .map((sec, i) => ({ ...sec, number: i + 1 })),
    }));
    setSelectedSectionIdx(Math.max(0, sIdx - 1));
    setSelectedBoxIdx(0);
  };

  const performSaveSheet = () => {
    const entry: FretPathSheet = {
      ...structuredClone(sheet),
      id: sheet.id || `sheet-${Date.now()}`,
    };
    const next = [entry, ...savedSheets.filter((s) => s.id !== entry.id)].slice(0, 12);
    setSavedSheets(next);
    persistSavedSheets(next);
    showToast(`Saved "${entry.title}"`);
  };

  const handleClickSave = () => {
    if (!signedUp) {
      setPendingAction('save-sheet');
      setSignupReason('save-sheet');
      return;
    }
    performSaveSheet();
  };

  const handleToggleWatermark = () => {
    if (showWatermark && !signedUp) {
      setPendingAction('remove-watermark');
      setSignupReason('remove-watermark');
      return;
    }
    setShowWatermark((v) => !v);
  };

  const handleDownloadPng = async () => {
    const svgEl = posterSvgRef.current;
    if (!svgEl) return;

    // First export is completely instant (no signup)!
    const count = getExportCount();
    if (count > 0 && !showWatermark && !signedUp) {
      setPendingAction('remove-watermark');
      setSignupReason('remove-watermark');
      return;
    }

    setExporting(true);
    try {
      // Wait two animation frames so React renders with isExporting={true} (stripping selection borders)
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      const { filename, pixelWidth, pixelHeight } = await exportPosterPng2x(
        svgEl,
        sheet.title || sheet.id
      );
      incrementExportCount();
      showToast(`Downloaded ${filename} (${pixelWidth}×${pixelHeight} HD)`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPdf = () => {
    setIsPrinting(true);
    incrementExportCount();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        exportPosterPdfPrint(sheet.title || sheet.id);
        window.setTimeout(() => setIsPrinting(false), 300);
      });
    });
  };

  const handleAuthenticated = (email?: string) => {
    markSoftSignupCompleted(email);
    setSignedUp(true);
    if (pendingAction === 'remove-watermark') {
      setShowWatermark(false);
      showToast('Watermark removed — ready for clean HD export!');
    } else if (pendingAction === 'save-sheet') {
      performSaveSheet();
    }
    setPendingAction(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#ECECE8] text-[#181A20]">
      {/* Top Toolbar (Hidden in Print) */}
      <header className="print:hidden sticky top-0 z-40 w-full border-b border-black/[0.08] bg-white/80 backdrop-blur-xl">
        <div className="max-w-[1520px] mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Logo + Navigation */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              aria-label="FretCheat Home"
              className="inline-flex items-center shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
            >
              <FretCheatLogo size="sm" />
            </button>
            <span className="text-black/15 hidden sm:inline">/</span>
            <span className="hidden sm:inline text-xs font-bold tracking-tight text-[#181A20] truncate">
              Visual Fret-Path Generator
            </span>
            <button
              type="button"
              onClick={onOpenStudio}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft size={12} />
              <span>Studio</span>
            </button>
          </div>

          {/* Right: Layout Mode, Theme, Save & Export */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Layout Mode Segmented Control */}
            <div
              role="group"
              aria-label="Poster Layout Mode"
              className="hidden sm:flex items-center p-1 rounded-full bg-[#EDEDEA] border border-black/[0.06]"
            >
              {LAYOUT_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  title={m.title}
                  onClick={() => setLayoutMode(m.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    layoutMode === m.id
                      ? 'bg-[#181A20] text-[#2EFF66] shadow-xs'
                      : 'text-[#525250] hover:text-[#181A20]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Theme Toggle */}
            <div className="flex items-center p-1 rounded-full bg-[#EDEDEA] border border-black/[0.06]">
              <button
                type="button"
                onClick={() => setSheet((p) => ({ ...p, theme: 'editorial-cream' }))}
                title="Editorial Cream (Print & Share)"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  sheet.theme === 'editorial-cream'
                    ? 'bg-[#F7F3EA] text-[#1D3549] shadow-xs'
                    : 'text-[#646462] hover:text-[#181A20]'
                }`}
              >
                <Sun size={12} />
                <span className="hidden lg:inline">Cream</span>
              </button>
              <button
                type="button"
                onClick={() => setSheet((p) => ({ ...p, theme: 'studio-dark' }))}
                title="Studio Dark (TikTok / IG Reels)"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                  sheet.theme === 'studio-dark'
                    ? 'bg-[#181A20] text-[#2EFF66] shadow-xs'
                    : 'text-[#646462] hover:text-[#181A20]'
                }`}
              >
                <Moon size={12} />
                <span className="hidden lg:inline">Dark</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleClickSave}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white hover:bg-[#F5F5F2] border border-black/[0.1] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
            >
              <Bookmark size={13} />
              <span className="hidden sm:inline">Save</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F5F5F2] border border-black/[0.1] text-[#181A20] text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileText size={13} />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exporting || !validation.valid}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#181A20] hover:bg-[#2C2F38] disabled:opacity-50 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
            >
              <Download size={13} className="text-[#2EFF66]" />
              <span>{exporting ? 'Rendering…' : 'PNG (HD 2×)'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex-1 max-w-[1520px] w-full mx-auto px-4 md:px-6 py-5 grid grid-cols-1 xl:grid-cols-[400px_1fr] gap-5 items-start">
        {/* LEFT SIDEBAR: Interactive Builder & Controls (Hidden in Print) */}
        <aside className="print:hidden space-y-4">
          <YouTubeSongImport
            onSongLoaded={(response: YouTubeSongResponse, generatedSheet, suggestions) => {
              setSongAnalysis(response.analysis);
              setSimilarSongs(suggestions);
              setSheet(generatedSheet);
              setSelectedSectionIdx(0);
              setSelectedBoxIdx(0);
              showToast(`Generada: ${response.analysis.title}`);
            }}
          />

          {/* Mobile Layout Mode Toggle */}
          <div
            role="group"
            aria-label="Poster Layout Mode"
            className="flex sm:hidden items-center p-1 rounded-2xl bg-white/85 border border-black/[0.08] gap-1"
          >
            {LAYOUT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setLayoutMode(m.id)}
                className={`flex-1 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  layoutMode === m.id
                    ? 'bg-[#181A20] text-[#2EFF66]'
                    : 'text-[#525250]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Validation Guardrail Status */}
          <div
            className={`rounded-2xl p-3.5 border ${
              validation.valid
                ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                : 'bg-amber-50/95 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                {validation.valid ? (
                  <>
                    <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                    <span>Zero-Hallucination Schema Verified</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                    <span>{validation.issues.length} Validation Issue(s)</span>
                  </>
                )}
              </div>
              {!validation.valid && (
                <button
                  type="button"
                  onClick={handleFixStepNumbers}
                  className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[10px] font-bold hover:bg-amber-700 cursor-pointer"
                >
                  Auto-Renumber
                </button>
              )}
            </div>
            {!validation.valid && (
              <ul className="mt-2 space-y-1 text-[11px] leading-snug text-amber-900">
                {validation.issues.slice(0, 4).map((iss, idx) => (
                  <li key={idx}>
                    • Sec {iss.sectionNumber} ({iss.boxLabel}): {iss.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 1. Presets & Saved Sheets */}
          <section className="rounded-2xl bg-white/85 backdrop-blur-xl border border-black/[0.08] p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#646462] flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#C85A32]" />
                <span>Presets &amp; Poster Meta</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setSheet(structuredClone(FRET_PATH_PRESETS[0]));
                  setSelectedSectionIdx(0);
                  setSelectedBoxIdx(0);
                  showToast('Loaded default E Blues Boogie preset');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#646462] hover:text-[#181A20] cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>Reset</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {FRET_PATH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSheet(structuredClone(preset));
                    setSelectedSectionIdx(0);
                    setSelectedBoxIdx(0);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                    sheet.id === preset.id
                      ? 'bg-[#181A20] text-white border-[#181A20]'
                      : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08] hover:bg-[#EAEAE4]'
                  }`}
                >
                  {preset.id === 'e-blues-boogie-vamp-01' ? 'E Blues Boogie' : 'A Minor Pentatonic'}
                </button>
              ))}
              {savedSheets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSheet(structuredClone(s));
                    setSelectedSectionIdx(0);
                    setSelectedBoxIdx(0);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 cursor-pointer"
                >
                  ★ {s.title.slice(0, 18)}
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-1">
              <label className="block">
                <span className="text-[10.5px] font-semibold text-[#646462]">Poster Title</span>
                <input
                  type="text"
                  value={sheet.title}
                  onChange={(e) => setSheet((p) => ({ ...p, title: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F5F5F2] border border-black/[0.08] text-xs font-semibold focus:outline-none focus:border-[#C85A32]"
                />
              </label>
              <label className="block">
                <span className="text-[10.5px] font-semibold text-[#646462]">Subtitle (Key | Tuning)</span>
                <input
                  type="text"
                  value={sheet.subtitle}
                  onChange={(e) => setSheet((p) => ({ ...p, subtitle: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F5F5F2] border border-black/[0.08] text-xs focus:outline-none focus:border-[#C85A32]"
                />
              </label>
              <label className="block">
                <span className="text-[10.5px] font-semibold text-[#646462]">QR Studio Link</span>
                <input
                  type="url"
                  value={sheet.studioUrl}
                  onChange={(e) => setSheet((p) => ({ ...p, studioUrl: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[#F5F5F2] border border-black/[0.08] text-[11px] font-mono-tabular focus:outline-none focus:border-[#C85A32]"
                />
              </label>
            </div>
          </section>

          {/* 2. Click-to-Plot Tool Palette */}
          <section className="rounded-2xl bg-white/85 backdrop-blur-xl border border-black/[0.08] p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#646462] flex items-center gap-1.5">
                <MousePointerClick size={13} className="text-[#3D6E82]" />
                <span>Click-to-Plot Brush</span>
              </h2>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#424240] cursor-pointer">
                <input
                  type="checkbox"
                  checked={interactiveEdit}
                  onChange={(e) => setInteractiveEdit(e.target.checked)}
                  className="accent-[#C85A32]"
                />
                <span>Interactive</span>
              </label>
            </div>

            <p className="text-[11px] text-[#646462] leading-snug">
              Click any string/fret inside a mini-box on the poster to append the next step. Click above the nut to cycle <span className="font-mono-tabular font-bold">○ / ×</span>.
            </p>

            {/* Note Role */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setBrushRole('root')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  brushRole === 'root'
                    ? 'bg-[#C85A32] text-white border-[#C85A32]'
                    : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08]'
                }`}
              >
                ● Root Note
              </button>
              <button
                type="button"
                onClick={() => setBrushRole('tone')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  brushRole === 'tone'
                    ? 'bg-[#3D6E82] text-white border-[#3D6E82]'
                    : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08]'
                }`}
              >
                ● Scale Tone
              </button>
            </div>

            {/* Technique Toggle */}
            <div>
              <span className="text-[10.5px] font-semibold text-[#646462]">
                {activeBox?.type === 'chord' ? 'Chord Finger (1–4)' : 'Technique on Next Step'}
              </span>
              {activeBox?.type === 'chord' ? (
                <div className="mt-1 grid grid-cols-4 gap-1.5">
                  {([1, 2, 3, 4] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setBrushFinger(f)}
                      className={`py-1.5 rounded-xl text-xs font-mono-tabular font-bold border cursor-pointer ${
                        brushFinger === f
                          ? 'bg-[#181A20] text-[#2EFF66] border-[#181A20]'
                          : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  <div className="mt-1 grid grid-cols-5 gap-1">
                    {TECHNIQUES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        title={t.title}
                        onClick={() => setBrushTech(t.id)}
                        className={`py-1.5 rounded-xl text-xs font-mono-tabular font-bold border cursor-pointer ${
                          brushTech === t.id
                            ? 'bg-[#181A20] text-[#2EFF66] border-[#181A20]'
                            : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={brushTechLabel}
                    onChange={(e) => setBrushTechLabel(e.target.value)}
                    placeholder="Optional label e.g. 0h2, ¼b, 14b16"
                    className="mt-1.5 w-full px-3 py-1.5 rounded-xl bg-[#F5F5F2] border border-black/[0.08] text-[11px] font-mono-tabular focus:outline-none focus:border-[#C85A32]"
                  />
                </>
              )}
            </div>

            {/* Undo / Clear */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleUndoStep}
                disabled={!activeBox || activeBox.notes.length === 0}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#EDEDEA] hover:bg-[#E0E0DA] disabled:opacity-40 text-xs font-semibold cursor-pointer"
              >
                <Undo2 size={13} />
                <span>Undo Last Step</span>
              </button>
              <button
                type="button"
                onClick={handleClearBox}
                disabled={!activeBox || activeBox.notes.length === 0}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 disabled:opacity-40 text-red-700 text-xs font-semibold cursor-pointer"
              >
                <Trash2 size={13} />
                <span>Clear Box</span>
              </button>
            </div>
          </section>

          {/* 3. Sections & Mini-Boxes Editor */}
          <section className="rounded-2xl bg-white/85 backdrop-blur-xl border border-black/[0.08] p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#646462] flex items-center gap-1.5">
                <Layers size={13} className="text-[#1D3549]" />
                <span>Sections &amp; Boxes</span>
              </h2>
              <button
                type="button"
                onClick={handleAddSection}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181A20] text-white text-[10.5px] font-bold hover:bg-[#2C2F38] cursor-pointer"
              >
                <Plus size={11} />
                <span>Section</span>
              </button>
            </div>

            {/* Section Selector Pills */}
            <div className="flex flex-wrap gap-1.5">
              {sheet.sections.map((sec, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedSectionIdx(idx);
                    setSelectedBoxIdx(0);
                  }}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border cursor-pointer ${
                    safeSectionIdx === idx
                      ? 'bg-[#C85A32] text-white border-[#C85A32]'
                      : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08]'
                  }`}
                >
                  Sec {sec.number}
                </button>
              ))}
            </div>

            {activeSection && (
              <div className="space-y-2.5 pt-1 border-t border-black/[0.06]">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={activeSection.title}
                    onChange={(e) =>
                      setSheet((p) => ({
                        ...p,
                        sections: p.sections.map((s, i) =>
                          i === safeSectionIdx ? { ...s, title: e.target.value } : s
                        ),
                      }))
                    }
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#F5F5F2] border border-black/[0.08] text-xs font-bold"
                  />
                  {sheet.sections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteSection(safeSectionIdx)}
                      title="Delete Section"
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={activeSection.caption}
                  onChange={(e) =>
                    setSheet((p) => ({
                      ...p,
                      sections: p.sections.map((s, i) =>
                        i === safeSectionIdx ? { ...s, caption: e.target.value } : s
                      ),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-xl bg-[#F5F5F2] border border-black/[0.08] text-[11px]"
                />

                {/* Box Selector */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex flex-wrap gap-1">
                    {activeSection.boxes.map((b, bIdx) => (
                      <button
                        key={bIdx}
                        type="button"
                        onClick={() => setSelectedBoxIdx(bIdx)}
                        className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
                          safeBoxIdx === bIdx
                            ? 'bg-[#1D3549] text-white border-[#1D3549]'
                            : 'bg-[#F5F5F2] text-[#424240] border-black/[0.08]'
                        }`}
                      >
                        Box {bIdx + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddBox}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EDEDEA] hover:bg-[#E0E0DA] text-[10.5px] font-bold cursor-pointer"
                  >
                    <Plus size={11} />
                    <span>Box</span>
                  </button>
                </div>

                {/* Active Box Properties */}
                {activeBox && (
                  <div className="rounded-xl bg-[#F7F7F4] border border-black/[0.07] p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={activeBox.label}
                        onChange={(e) =>
                          updateBox(safeSectionIdx, safeBoxIdx, (box) => ({
                            ...box,
                            label: e.target.value,
                          }))
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-black/[0.08] text-xs font-semibold"
                      />
                      {activeSection.boxes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteBox(safeBoxIdx)}
                          title="Delete Box"
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <label className="block">
                        <span className="text-[10px] font-semibold text-[#646462]">Mode</span>
                        <select
                          value={activeBox.type}
                          onChange={(e) =>
                            updateBox(safeSectionIdx, safeBoxIdx, (box) => ({
                              ...box,
                              type: e.target.value as 'path' | 'chord',
                            }))
                          }
                          className="mt-0.5 w-full px-2 py-1 rounded-lg bg-white border border-black/[0.08] text-[11px] font-semibold"
                        >
                          <option value="path">Path</option>
                          <option value="chord">Chord</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-[10px] font-semibold text-[#646462]">Start Fret</span>
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={activeBox.startFret}
                          onChange={(e) =>
                            updateBox(safeSectionIdx, safeBoxIdx, (box) => ({
                              ...box,
                              startFret: Math.max(0, Math.min(20, Number(e.target.value) || 0)),
                            }))
                          }
                          className="mt-0.5 w-full px-2 py-1 rounded-lg bg-white border border-black/[0.08] text-[11px] font-mono-tabular"
                        />
                      </label>
                      <label className="block">
                        <span className="text-[10px] font-semibold text-[#646462]">Frets</span>
                        <input
                          type="number"
                          min={3}
                          max={8}
                          value={activeBox.fretCount}
                          onChange={(e) =>
                            updateBox(safeSectionIdx, safeBoxIdx, (box) => ({
                              ...box,
                              fretCount: Math.max(3, Math.min(8, Number(e.target.value) || 4)),
                            }))
                          }
                          className="mt-0.5 w-full px-2 py-1 rounded-lg bg-white border border-black/[0.08] text-[11px] font-mono-tabular"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 4. Watermark & Soft-Gate Export Option */}
          <section className="rounded-2xl bg-white/85 backdrop-blur-xl border border-black/[0.08] p-4 flex items-center justify-between gap-3 shadow-xs">
            <div>
              <div className="text-xs font-bold text-[#181A20]">Footer Watermark</div>
              <div className="text-[10.5px] text-[#646462]">
                {signedUp
                  ? 'Free account active — toggle freely'
                  : 'First export instant • Remove free with account'}
              </div>
            </div>
            <button
              type="button"
              onClick={handleToggleWatermark}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                !showWatermark
                  ? 'bg-[#2EFF66] text-[#181A20]'
                  : 'bg-[#181A20] text-white hover:bg-[#2C2F38]'
              }`}
            >
              {showWatermark ? 'Remove' : 'Removed ✓'}
            </button>
          </section>
        </aside>

        {/* RIGHT STAGE: Live Pure SVG 3:4 Poster Preview (Print Root) */}
        <main className="flex flex-col items-center">
          <div className="fretpath-print-root w-full max-w-[780px] rounded-[22px] overflow-hidden shadow-[0_28px_80px_rgba(24,26,32,0.18)] border border-black/[0.08] bg-[#F7F3EA]">
            <FretPathPosterSvg
              sheet={sheet}
              svgRef={posterSvgRef}
              layoutMode={layoutMode}
              showWatermark={showWatermark}
              interactive={interactiveEdit}
              isExporting={exporting || isPrinting}
              selectedSectionIndex={safeSectionIdx}
              selectedBoxIndex={safeBoxIdx}
              onSelectBox={(sIdx, bIdx) => {
                setSelectedSectionIdx(sIdx);
                setSelectedBoxIdx(bIdx);
              }}
              onPlotNote={handlePlotNote}
              onToggleHeaderString={handleToggleHeaderString}
            />
          </div>
          <p className="print:hidden mt-3 text-[11px] font-mono-tabular text-[#646462]">
            Dynamic vector SVG ({LAYOUT_MODES.find((m) => m.id === layoutMode)?.label}) • Exports at 2× HD PNG or lossless print PDF
          </p>
          <SimilarSongsPanel
            songs={similarSongs}
            analysis={songAnalysis}
            onLoadSong={(suggestedSheet) => {
              setSheet(suggestedSheet);
              setSelectedSectionIdx(0);
              setSelectedBoxIdx(0);
              showToast(`Cargada referencia: ${suggestedSheet.title}`);
            }}
          />
        </main>
      </div>

      {/* Floating Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="print:hidden fixed bottom-5 left-1/2 -translate-x-1/2 z-[10000] px-4 py-2.5 rounded-full bg-[#181A20] text-white text-xs font-semibold shadow-xl border border-white/10"
        >
          {toast}
        </div>
      )}

      {/* Soft Signup Modal (watermark-free export / saving sheets) */}
      <SoftSignupModal
        isOpen={signupReason !== null}
        reason={signupReason ?? 'remove-watermark'}
        onClose={() => {
          setSignupReason(null);
          setPendingAction(null);
        }}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
};

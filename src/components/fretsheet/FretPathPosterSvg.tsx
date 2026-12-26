import React, { useMemo, useState } from 'react';
import {
  FretPathBox,
  FretPathLayoutMode,
  FretPathNote,
  FretPathSection,
  FretPathSheet,
  FretPathTheme,
} from '../../types/fretPath';
import { generateQrCode } from '../../engine/qrSvg';

export interface FretPathThemePalette {
  paper: string;
  surface: string;
  surfaceBorder: string;
  ink: string;
  inkMuted: string;
  root: string;
  tone: string;
  grid: string;
  gridStrong: string;
  nut: string;
  inlay: string;
  badgeText: string;
  pillBg: string;
  pillStroke: string;
  qrBg: string;
  qrInk: string;
  accentGlow: string;
}

export const FRET_PATH_PALETTES: Record<FretPathTheme, FretPathThemePalette> = {
  'editorial-cream': {
    paper: '#F7F3EA',
    surface: '#FCF9F2',
    surfaceBorder: '#D8D1C4',
    ink: '#1D3549',
    inkMuted: '#5B6D7C',
    root: '#C85A32',
    tone: '#3D6E82',
    grid: '#C9C2B5',
    gridStrong: '#8E99A2',
    nut: '#1D3549',
    inlay: '#DDD6C7',
    badgeText: '#FFFFFF',
    pillBg: '#F7F3EA',
    pillStroke: '#C85A32',
    qrBg: '#FFFFFF',
    qrInk: '#1D3549',
    accentGlow: '#C85A32',
  },
  'studio-dark': {
    paper: '#0F131A',
    surface: '#161C26',
    surfaceBorder: '#2A3342',
    ink: '#F2F5F8',
    inkMuted: '#98A4B3',
    root: '#E0683E',
    tone: '#4A9BB8',
    grid: '#344052',
    gridStrong: '#64748B',
    nut: '#2EFF66',
    inlay: '#242E3D',
    badgeText: '#FFFFFF',
    pillBg: '#161C26',
    pillStroke: '#2EFF66',
    qrBg: '#FFFFFF',
    qrInk: '#0F131A',
    accentGlow: '#2EFF66',
  },
};

// Strict vertical rhythm constants inside every mini-box card
export const BOX_TITLE_OFFSET_Y = 24;
export const BOX_STRING_LABELS_OFFSET_Y = 48;
export const BOX_OPEN_MARKERS_OFFSET_Y = 68;
export const BOX_GRID_TOP_OFFSET_Y = 86;
export const BOX_BOTTOM_PAD_Y = 24;

const SECTION_HEADER_H = 44;
const TAB_TOP_GAP = 20;
const TAB_STRIP_H = 126; // step badge row + 6 string lines + top/bottom padding
const TAB_LINE_GAP = 14;
const STEP_STRIP_TOP_GAP = 18;
const FOOTER_HEIGHT = 154;

const INLAY_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
const FONT_SANS = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const FONT_MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

export interface Point2D {
  x: number;
  y: number;
}

export interface BoxGridMetrics {
  cardW: number;
  cardH: number;
  gridOffsetX: number;
  gridOffsetY: number;
  gridW: number;
  gridH: number;
  colGap: number;
  fretHeight: number;
  rowCount: number;
  firstRowFret: number;
  nodeRadius: number;
}

export interface ComputedNoteRender {
  note: FretPathNote;
  noteIndex: number;
  x: number;
  y: number;
  offsetX: number;
  radius: number;
  isDuplicateSpot: boolean;
  boxIndex: number;
  sectionIndex: number;
}

interface ComputedArrowRender {
  key: string;
  d: string;
  midX: number;
  midY: number;
  label?: string;
  accent: boolean;
}

interface ComputedBadgeRender {
  key: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  accent: boolean;
}

interface PathSequenceItem {
  note: FretPathNote;
  step: number;
  boxIndex: number;
  isBoxBreakBefore: boolean;
}

interface ObstacleCircle {
  x: number;
  y: number;
  r: number;
}

interface PlacedRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface ComputedTabStrip {
  sectionIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  items: PathSequenceItem[];
}

interface ComputedStepCardPanel {
  sectionIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  columns: number;
  items: PathSequenceItem[];
}

interface ComputedBoxLayout {
  sectionIndex: number;
  boxIndex: number;
  box: FretPathBox;
  sectionOrigin: Point2D;
  boxOrigin: Point2D;
  metrics: BoxGridMetrics;
  noteRenders: ComputedNoteRender[];
}

export interface FretPathPosterSvgProps {
  sheet: FretPathSheet;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  layoutMode?: FretPathLayoutMode;
  showWatermark?: boolean;
  interactive?: boolean;
  isExporting?: boolean;
  selectedSectionIndex?: number;
  selectedBoxIndex?: number;
  onSelectBox?: (sectionIndex: number, boxIndex: number) => void;
  onPlotNote?: (
    sectionIndex: number,
    boxIndex: number,
    stringNum: 1 | 2 | 3 | 4 | 5 | 6,
    fret: number
  ) => void;
  onToggleHeaderString?: (
    sectionIndex: number,
    boxIndex: number,
    stringNum: 1 | 2 | 3 | 4 | 5 | 6
  ) => void;
  className?: string;
}

function getBoxRowSpec(box: FretPathBox): { firstRowFret: number; rowCount: number } {
  const fretted = box.notes.map((n) => n.fret).filter((f) => f > 0);
  const maxNoteFret = fretted.length > 0 ? Math.max(...fretted) : box.startFret + box.fretCount;
  if (box.startFret === 0) {
    return {
      firstRowFret: 1,
      rowCount: Math.max(box.fretCount, Math.min(12, maxNoteFret)),
    };
  }
  const needed = maxNoteFret - box.startFret + 1;
  return {
    firstRowFret: box.startFret,
    rowCount: Math.max(box.fretCount, Math.min(12, needed)),
  };
}

/**
 * SINGLE SOURCE OF TRUTH for global SVG note center coordinates.
 * Used identically for both <circle> markers AND arrow endpoint routing.
 */
export function getNoteGlobalCenter(
  sectionOrigin: Point2D,
  boxOrigin: Point2D,
  box: FretPathBox,
  note: Pick<FretPathNote, 'string' | 'fret'>,
  metrics: Pick<BoxGridMetrics, 'gridOffsetX' | 'colGap' | 'fretHeight' | 'firstRowFret'>,
  offset: Point2D = { x: 0, y: 0 }
): Point2D {
  void sectionOrigin;
  void box;
  const col = 6 - note.string; // 6 = Low E (leftmost col 0), 1 = High e (rightmost col 5)
  const baseX = boxOrigin.x + metrics.gridOffsetX + col * metrics.colGap;
  const baseY =
    note.fret === 0
      ? boxOrigin.y + BOX_OPEN_MARKERS_OFFSET_Y
      : boxOrigin.y + BOX_GRID_TOP_OFFSET_Y + (note.fret - metrics.firstRowFret + 0.5) * metrics.fretHeight;

  return {
    x: baseX + offset.x,
    y: baseY + offset.y,
  };
}

/**
 * Computes clean side-by-side offsets when multiple steps in a path box share
 * the exact same (string, fret) coordinate so every step number stays legible.
 */
function computeDuplicateOffsets(box: FretPathBox): {
  offsets: Point2D[];
  isDuplicate: boolean[];
} {
  const offsets: Point2D[] = box.notes.map(() => ({ x: 0, y: 0 }));
  const isDuplicate: boolean[] = box.notes.map(() => false);
  if (box.type !== 'path') return { offsets, isDuplicate };

  const groups = new Map<string, number[]>();
  box.notes.forEach((n, idx) => {
    const key = `${n.string}:${n.fret}`;
    const list = groups.get(key) ?? [];
    list.push(idx);
    groups.set(key, list);
  });

  for (const indices of groups.values()) {
    if (indices.length <= 1) continue;
    // Order slots by step number so earlier step sits left, later return step sits right
    const ordered = [...indices].sort(
      (a, b) => (box.notes[a].step ?? a) - (box.notes[b].step ?? b)
    );
    const spacing = ordered.length === 2 ? 26 : 22;
    ordered.forEach((noteIdx, slot) => {
      const dx = (slot - (ordered.length - 1) / 2) * spacing;
      offsets[noteIdx] = { x: dx, y: 0 };
      isDuplicate[noteIdx] = true;
    });
  }

  return { offsets, isDuplicate };
}

/**
 * Builds a clamped quadratic Bezier arrow strictly from unit-vector trimmed
 * endpoints (P0 -> P1) with perpendicular offset <= Math.min(24, dist * 0.22).
 * Uses `biasX` so duplicate-spot departure & return legs bow cleanly on opposite sides.
 */
function buildQuadraticArrow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r1: number,
  r2: number,
  refCenterX: number,
  refCenterY: number,
  crossBox = false,
  biasX = 0
): { d: string; midX: number; midY: number } | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  const startTrim = r1 + 4;
  const endTrim = r2 + 4;

  if (dist <= startTrim + endTrim + 2) return null;

  const ux = dx / dist;
  const uy = dy / dist;

  const sx = x1 + ux * startTrim;
  const sy = y1 + uy * startTrim;
  const ex = x2 - ux * endTrim;
  const ey = y2 - uy * endTrim;

  let nx = -uy;
  let ny = ux;
  const mx = (sx + ex) * 0.5;
  const my = (sy + ey) * 0.5;

  if (crossBox) {
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
  } else if (Math.abs(biasX) > 0.5 && Math.abs(nx) > 0.15) {
    // Route duplicate-spot arrows cleanly to their own side of the string column
    if (nx * biasX < 0) {
      nx = -nx;
      ny = -ny;
    }
  } else {
    const outX = mx - refCenterX;
    const outY = my - refCenterY;
    if (nx * outX + ny * outY < 0) {
      nx = -nx;
      ny = -ny;
    }
  }

  // Strictly clamp perpendicular Bezier offset to <= 24px
  const perpOffset = Math.min(24, dist * 0.22);
  const cx = mx + nx * perpOffset;
  const cy = my + ny * perpOffset;

  // Exact quadratic Bezier midpoint at t = 0.5
  const midX = 0.25 * sx + 0.5 * cx + 0.25 * ex;
  const midY = 0.25 * sy + 0.5 * cy + 0.25 * ey;

  return {
    d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    midX,
    midY,
  };
}

function getTitleFontSize(title: string): number {
  if (title.length > 44) return 30;
  if (title.length > 34) return 35;
  if (title.length > 26) return 40;
  return 44;
}

function estimatePillWidth(label: string, fontSize = 10): number {
  return Math.max(26, Math.round(label.length * fontSize * 0.68 + 14));
}

function formatTabTechnique(note: FretPathNote): string {
  if (note.techLabel && note.techLabel.trim()) return note.techLabel.trim();
  if (note.technique) return `${note.fret}${note.technique}`;
  return String(note.fret);
}

function collectSectionPathItems(section: FretPathSection): PathSequenceItem[] {
  const items: PathSequenceItem[] = [];
  let prevBoxIdx = -1;
  section.boxes.forEach((box, boxIndex) => {
    if (box.type !== 'path') return;
    const sorted = [...box.notes].sort((a, b) => (a.step ?? 0) - (b.step ?? 0));
    sorted.forEach((note, idx) => {
      items.push({
        note,
        step: note.step ?? items.length + 1,
        boxIndex,
        isBoxBreakBefore: prevBoxIdx !== -1 && prevBoxIdx !== boxIndex && idx === 0,
      });
    });
    if (sorted.length > 0) prevBoxIdx = boxIndex;
  });
  return items;
}

function rectIntersectsCircle(
  x: number,
  y: number,
  w: number,
  h: number,
  circle: ObstacleCircle,
  pad: number
): boolean {
  const halfW = w * 0.5;
  const halfH = h * 0.5;
  const rx1 = x - halfW;
  const rx2 = x + halfW;
  const ry1 = y - halfH;
  const ry2 = y + halfH;

  // Closest point on pill rect to circle center
  const closestX = Math.max(rx1, Math.min(circle.x, rx2));
  const closestY = Math.max(ry1, Math.min(circle.y, ry2));
  const distRect = Math.hypot(circle.x - closestX, circle.y - closestY);
  if (distRect < circle.r + pad) return true;

  // Also ensure pill center keeps generous breathing room from note circle centers
  const distCenter = Math.hypot(circle.x - x, circle.y - y);
  return distCenter < circle.r + halfH + pad;
}

function rectsOverlap(a: PlacedRect, b: PlacedRect, gap = 4): boolean {
  return !(
    a.x2 + gap < b.x1 ||
    a.x1 - gap > b.x2 ||
    a.y2 + gap < b.y1 ||
    a.y1 - gap > b.y2
  );
}

/**
 * Automatic collision-avoidance solver for technique pills (`4p2`, `0h3`, `7b9`, `14b16`, `15b17`).
 * Nudges horizontally (+24px right, or -24px left near string 1) away from any note circle,
 * fret inlay dot, or already-placed badge pill.
 */
function resolveBadgePosition(
  baseX: number,
  baseY: number,
  width: number,
  height: number,
  obstacles: ObstacleCircle[],
  inlays: ObstacleCircle[],
  placed: PlacedRect[],
  nearRightEdge: boolean,
  minX: number,
  maxX: number
): Point2D {
  const hasCollision = (cx: number, cy: number): boolean => {
    if (cx - width * 0.5 < minX || cx + width * 0.5 > maxX) return true;
    for (const obs of obstacles) {
      if (rectIntersectsCircle(cx, cy, width, height, obs, 6)) return true;
    }
    for (const dot of inlays) {
      if (rectIntersectsCircle(cx, cy, width, height, dot, 3)) return true;
    }
    const candidate: PlacedRect = {
      x1: cx - width * 0.5,
      y1: cy - height * 0.5,
      x2: cx + width * 0.5,
      y2: cy + height * 0.5,
    };
    for (const prev of placed) {
      if (rectsOverlap(candidate, prev, 4)) return true;
    }
    return false;
  };

  if (!hasCollision(baseX, baseY)) {
    return { x: baseX, y: baseY };
  }

  const primaryDir = nearRightEdge ? -1 : 1;
  const secondaryDir = -primaryDir;

  const candidates: Point2D[] = [
    { x: baseX + primaryDir * 24, y: baseY },
    { x: baseX + secondaryDir * 24, y: baseY },
    { x: baseX + primaryDir * 36, y: baseY },
    { x: baseX + secondaryDir * 36, y: baseY },
    { x: baseX + primaryDir * 28, y: baseY - 14 },
    { x: baseX + primaryDir * 28, y: baseY + 14 },
    { x: baseX + secondaryDir * 28, y: baseY - 14 },
    { x: baseX + secondaryDir * 28, y: baseY + 14 },
    { x: baseX + primaryDir * 48, y: baseY },
    { x: baseX + secondaryDir * 48, y: baseY },
    { x: baseX, y: baseY - 22 },
    { x: baseX, y: baseY + 22 },
  ];

  for (const pt of candidates) {
    if (!hasCollision(pt.x, pt.y)) {
      return pt;
    }
  }

  // Fallback: clamp cleanly inside horizontal safe range with primary 24px nudge
  const clampedX = Math.max(
    minX + width * 0.5,
    Math.min(maxX - width * 0.5, baseX + primaryDir * 24)
  );
  return { x: clampedX, y: baseY };
}

export const FretPathPosterSvg: React.FC<FretPathPosterSvgProps> = ({
  sheet,
  svgRef,
  layoutMode = 'path-tab',
  showWatermark = true,
  interactive = false,
  isExporting = false,
  selectedSectionIndex,
  selectedBoxIndex,
  onSelectBox,
  onPlotNote,
  onToggleHeaderString,
  className = '',
}) => {
  const [hoverTarget, setHoverTarget] = useState<{
    sIdx: number;
    bIdx: number;
    stringNum: number;
    fret: number;
  } | null>(null);

  const allowInteractive = interactive && !isExporting;
  const palette = FRET_PATH_PALETTES[sheet.theme];
  const qr = useMemo(
    () => generateQrCode(sheet.studioUrl || 'https://www.fretcheat.app'),
    [sheet.studioUrl]
  );

  const markerId = `fp-arrow-${sheet.theme}`;
  const markerAccentId = `fp-arrow-accent-${sheet.theme}`;

  const W = 1200;
  const padX = 64;
  const contentW = W - padX * 2; // 1072
  const headerBottomY = 178;
  const bodyTopY = 198;

  const sections = sheet.sections.slice(0, 4);
  const firstSecHasWideBoxes = (sections[0]?.boxes.length ?? 0) >= 3;
  const floatingLegendSide = !firstSecHasWideBoxes && sections.length > 0;

  const legendCardW = 286;
  const legendCardH = 228;
  const legendCardX = W - padX - legendCardW;
  const legendCardY = bodyTopY + 8;

  const inlineLegendH = floatingLegendSide ? 0 : 60;
  const sectionsStartY = bodyTopY + (floatingLegendSide ? 0 : inlineLegendH + 16);

  // Comfortable fret row height so notes, arrows, and pills breathe generously
  const maxSectionRows = sections.map((sec) =>
    Math.max(4, ...sec.boxes.map((b) => getBoxRowSpec(b).rowCount))
  );
  const baseSectionGap = layoutMode === 'path-only' ? (sections.length >= 4 ? 16 : 24) : 24;

  // Dynamic fretHeight: classic 36-46px when path-only to fit cleanly in 1600px,
  // crisp 38-42px in Path + TAB / Step Cards so total height scales naturally!
  const computedFretHeight = useMemo(() => {
    if (layoutMode === 'path-only') {
      const targetAvail = 1600 - FOOTER_HEIGHT - sectionsStartY - 22;
      const totalFixed =
        sections.length * (SECTION_HEADER_H + BOX_GRID_TOP_OFFSET_Y + BOX_BOTTOM_PAD_Y) +
        Math.max(0, sections.length - 1) * baseSectionGap;
      const totalRows = maxSectionRows.reduce((a, b) => a + b, 0) || 1;
      return Math.max(28, Math.min(48, Math.floor((targetAvail - totalFixed) / totalRows)));
    }
    return 38;
  }, [layoutMode, sectionsStartY, sections.length, baseSectionGap, maxSectionRows]);

  // Precompute ALL sections, boxes, arrows, collision-free badges, TAB strips, step cards, and dynamic viewBox height
  const {
    posterHeight,
    footerTopY,
    sectionMeta,
    allBoxes,
    allArrows,
    allBadges,
    allTabStrips,
    allStepPanels,
  } = useMemo(() => {
    const secMeta: Array<{ section: FretPathSection; sIdx: number; origin: Point2D; height: number }> = [];
    const boxesOut: ComputedBoxLayout[] = [];
    const arrowsOut: ComputedArrowRender[] = [];
    const badgesOut: ComputedBadgeRender[] = [];
    const tabStripsOut: ComputedTabStrip[] = [];
    const stepPanelsOut: ComputedStepCardPanel[] = [];

    let cursorY = sectionsStartY;

    sections.forEach((section, sIdx) => {
      const secRows = maxSectionRows[sIdx];
      const cardH = BOX_GRID_TOP_OFFSET_Y + secRows * computedFretHeight + BOX_BOTTOM_PAD_Y;
      const secOrigin: Point2D = { x: padX, y: cursorY };
      const boxTopY = secOrigin.y + SECTION_HEADER_H;

      const secW = floatingLegendSide && sIdx === 0 ? contentW - legendCardW - 30 : contentW;
      const pathItems = collectSectionPathItems(section);
      const isPathSection = pathItems.length > 0;
      const isSingleBoxSection = section.boxes.length === 1;

      // In Step Cards mode on 1-box path sections, place the sequence pills beside the fretboard!
      const placeStepCardsBeside =
        layoutMode === 'step-cards' && isPathSection && isSingleBoxSection;
      const stepSideW = placeStepCardsBeside ? (floatingLegendSide && sIdx === 0 ? 310 : 380) : 0;
      const stepSideGap = placeStepCardsBeside ? 28 : 0;
      const boxesAvailW = secW - stepSideW - stepSideGap;

      const count = Math.max(1, section.boxes.length);
      const gap = count >= 4 ? 22 : count === 3 ? 28 : count === 2 ? 48 : 0;
      const cardW =
        count === 1 ? Math.min(boxesAvailW, 430) : (boxesAvailW - gap * (count - 1)) / count;
      const totalBoxesW = cardW * count + gap * (count - 1);
      const startBoxX =
        count === 1
          ? placeStepCardsBeside
            ? secOrigin.x
            : secOrigin.x + Math.min(28, (boxesAvailW - cardW) * 0.1)
          : secOrigin.x + (boxesAvailW - totalBoxesW) * 0.5;

      const sectionBoxes: ComputedBoxLayout[] = section.boxes.map((box, boxIndex) => {
        const { firstRowFret, rowCount } = getBoxRowSpec(box);
        const boxOrigin: Point2D = {
          x: startBoxX + boxIndex * (cardW + gap),
          y: boxTopY,
        };

        const leftFretCol = count >= 4 ? 32 : 40;
        const rightPad = count >= 4 ? 20 : 26;
        const availW = cardW - leftFretCol - rightPad;
        const colGap = Math.min(count === 1 ? 54 : count === 2 ? 44 : 34, availW / 5);
        const gridW = colGap * 5;
        const gridOffsetX = leftFretCol + (availW - gridW) * 0.5;
        const gridH = rowCount * computedFretHeight;

        const baseNodeRadius = Math.max(
          10.5,
          Math.min(12.5, Math.min(colGap * 0.34, computedFretHeight * 0.34))
        );

        const metrics: BoxGridMetrics = {
          cardW,
          cardH,
          gridOffsetX,
          gridOffsetY: BOX_GRID_TOP_OFFSET_Y,
          gridW,
          gridH,
          colGap,
          fretHeight: computedFretHeight,
          rowCount,
          firstRowFret,
          nodeRadius: baseNodeRadius,
        };

        const { offsets, isDuplicate } = computeDuplicateOffsets(box);

        const noteRenders: ComputedNoteRender[] = box.notes.map((note, noteIndex) => {
          const center = getNoteGlobalCenter(
            secOrigin,
            boxOrigin,
            box,
            note,
            metrics,
            offsets[noteIndex]
          );
          const dup = isDuplicate[noteIndex];
          const radius = dup
            ? Math.min(9.5, baseNodeRadius)
            : note.fret === 0
              ? Math.min(10.5, baseNodeRadius)
              : baseNodeRadius;

          return {
            note,
            noteIndex,
            x: center.x,
            y: center.y,
            offsetX: offsets[noteIndex].x,
            radius,
            isDuplicateSpot: dup,
            boxIndex,
            sectionIndex: sIdx,
          };
        });

        return {
          sectionIndex: sIdx,
          boxIndex,
          box,
          sectionOrigin: secOrigin,
          boxOrigin,
          metrics,
          noteRenders,
        };
      });

      boxesOut.push(...sectionBoxes);

      // Collect ALL note circles & inlay dots in this section as collision obstacles
      const noteObstacles: ObstacleCircle[] = [];
      const inlayObstacles: ObstacleCircle[] = [];
      sectionBoxes.forEach((layout) => {
        layout.noteRenders.forEach((nr) => {
          noteObstacles.push({ x: nr.x, y: nr.y, r: nr.radius });
        });
        const gridX = layout.boxOrigin.x + layout.metrics.gridOffsetX;
        const gridTopY = layout.boxOrigin.y + BOX_GRID_TOP_OFFSET_Y;
        for (let rIdx = 0; rIdx < layout.metrics.rowCount; rIdx++) {
          const fretNum = layout.metrics.firstRowFret + rIdx;
          const cy = gridTopY + (rIdx + 0.5) * layout.metrics.fretHeight;
          if (fretNum === 12) {
            inlayObstacles.push({ x: gridX + layout.metrics.colGap * 1.5, y: cy, r: 5.5 });
            inlayObstacles.push({ x: gridX + layout.metrics.colGap * 3.5, y: cy, r: 5.5 });
          } else if (INLAY_FRETS.has(fretNum)) {
            inlayObstacles.push({ x: gridX + layout.metrics.gridW * 0.5, y: cy, r: 5.5 });
          }
        }
      });
      const placedBadgeRects: PlacedRect[] = [];

      // Identify cross-box arrow origins inside this section
      const crossOriginKeys = new Set<string>();
      for (let b = 0; b < sectionBoxes.length - 1; b++) {
        const cur = sectionBoxes[b];
        const next = sectionBoxes[b + 1];
        if (cur.box.type !== 'path' || next.box.type !== 'path') continue;
        const curSorted = [...cur.noteRenders].sort(
          (a, z) => (a.note.step ?? 0) - (z.note.step ?? 0)
        );
        const nextSorted = [...next.noteRenders].sort(
          (a, z) => (a.note.step ?? 0) - (z.note.step ?? 0)
        );
        const last = curSorted[curSorted.length - 1];
        const first = nextSorted[0];
        if (last && first && (first.note.step ?? -1) === (last.note.step ?? -2) + 1) {
          crossOriginKeys.add(`${b}:${last.note.step}`);
        }
      }

      const registerBadge = (
        key: string,
        label: string,
        baseX: number,
        baseY: number,
        nearRightEdge: boolean,
        minX: number,
        maxX: number
      ) => {
        const width = estimatePillWidth(label, 10);
        const height = 18;
        const pos = resolveBadgePosition(
          baseX,
          baseY,
          width,
          height,
          noteObstacles,
          inlayObstacles,
          placedBadgeRects,
          nearRightEdge,
          minX,
          maxX
        );
        placedBadgeRects.push({
          x1: pos.x - width * 0.5,
          y1: pos.y - height * 0.5,
          x2: pos.x + width * 0.5,
          y2: pos.y + height * 0.5,
        });
        badgesOut.push({
          key,
          label,
          x: pos.x,
          y: pos.y,
          width,
          height,
          accent: true,
        });
      };

      // Intra-box arrows & badges
      sectionBoxes.forEach((layout) => {
        if (layout.box.type !== 'path') return;
        const sorted = [...layout.noteRenders].sort(
          (a, z) => (a.note.step ?? 0) - (z.note.step ?? 0)
        );
        const gridX = layout.boxOrigin.x + layout.metrics.gridOffsetX;
        const centerX = gridX + layout.metrics.gridW * 0.5;
        const centerY = layout.boxOrigin.y + BOX_GRID_TOP_OFFSET_Y + layout.metrics.gridH * 0.5;
        const boxMinX = layout.boxOrigin.x + 8;
        const boxMaxX = layout.boxOrigin.x + layout.metrics.cardW - 8;

        for (let i = 0; i < sorted.length - 1; i++) {
          const from = sorted[i];
          const to = sorted[i + 1];
          // Duplicate-spot side bias: left duplicate departs left, right duplicate returns right!
          const biasX =
            Math.abs(to.offsetX) > 0.5
              ? to.offsetX
              : Math.abs(from.offsetX) > 0.5
                ? from.offsetX
                : 0;
          const arrow = buildQuadraticArrow(
            from.x,
            from.y,
            to.x,
            to.y,
            from.radius,
            to.radius,
            centerX,
            centerY,
            false,
            biasX
          );
          if (!arrow) continue;

          const isToCrossOrigin = crossOriginKeys.has(`${layout.boxIndex}:${to.note.step}`);
          const rawLabel = isToCrossOrigin ? undefined : to.note.techLabel || to.note.technique;
          arrowsOut.push({
            key: `arrow-${sIdx}-${layout.boxIndex}-${i}`,
            d: arrow.d,
            midX: arrow.midX,
            midY: arrow.midY,
            label: rawLabel,
            accent: Boolean(rawLabel),
          });
          if (rawLabel) {
            const nearRightEdge = to.note.string <= 2 || arrow.midX > gridX + layout.metrics.gridW * 0.72;
            registerBadge(
              `badge-${sIdx}-${layout.boxIndex}-${i}`,
              rawLabel,
              arrow.midX,
              arrow.midY,
              nearRightEdge,
              boxMinX,
              boxMaxX
            );
          }
        }

        // First note standalone technique pill (e.g. "14b16" on step 1)
        if (sorted.length > 0) {
          const first = sorted[0];
          const lbl = first.note.techLabel || first.note.technique;
          const isCross = crossOriginKeys.has(`${layout.boxIndex}:${first.note.step}`);
          if (lbl && !isCross) {
            const nearRightEdge = first.note.string <= 2;
            const pillW = estimatePillWidth(lbl, 10);
            const initialX = nearRightEdge
              ? first.x - first.radius - pillW * 0.5 - 8
              : first.x + first.radius + pillW * 0.5 + 8;
            registerBadge(
              `solo-badge-${sIdx}-${layout.boxIndex}`,
              lbl,
              initialX,
              first.y - 4,
              nearRightEdge,
              boxMinX,
              boxMaxX
            );
          }
        }
      });

      // Same-section cross-box arrows & badges
      for (let b = 0; b < sectionBoxes.length - 1; b++) {
        const cur = sectionBoxes[b];
        const next = sectionBoxes[b + 1];
        if (cur.box.type !== 'path' || next.box.type !== 'path') continue;
        const curSorted = [...cur.noteRenders].sort(
          (a, z) => (a.note.step ?? 0) - (z.note.step ?? 0)
        );
        const nextSorted = [...next.noteRenders].sort(
          (a, z) => (a.note.step ?? 0) - (z.note.step ?? 0)
        );
        const last = curSorted[curSorted.length - 1];
        const first = nextSorted[0];
        if (!last || !first || (first.note.step ?? -1) !== (last.note.step ?? -2) + 1) continue;

        const arrow = buildQuadraticArrow(
          last.x,
          last.y,
          first.x,
          first.y,
          last.radius,
          first.radius,
          (cur.boxOrigin.x + next.boxOrigin.x + next.metrics.cardW) * 0.5,
          boxTopY + cardH * 0.5,
          true
        );
        if (!arrow) continue;

        const lbl = last.note.techLabel || last.note.technique;
        arrowsOut.push({
          key: `cross-${sIdx}-${b}`,
          d: arrow.d,
          midX: arrow.midX,
          midY: arrow.midY,
          label: lbl,
          accent: true,
        });
        if (lbl) {
          registerBadge(
            `cross-badge-${sIdx}-${b}`,
            lbl,
            arrow.midX,
            arrow.midY,
            false,
            padX,
            W - padX
          );
        }
      }

      // Compute extra paired strip height for Path + TAB or Step Cards modes
      let extraH = 0;
      if (layoutMode === 'path-tab' && isPathSection) {
        const stripY = boxTopY + cardH + TAB_TOP_GAP;
        tabStripsOut.push({
          sectionIndex: sIdx,
          x: secOrigin.x,
          y: stripY,
          w: secW,
          h: TAB_STRIP_H,
          items: pathItems,
        });
        extraH = TAB_TOP_GAP + TAB_STRIP_H;
      } else if (layoutMode === 'step-cards' && isPathSection) {
        if (placeStepCardsBeside) {
          stepPanelsOut.push({
            sectionIndex: sIdx,
            x: startBoxX + cardW + stepSideGap,
            y: boxTopY,
            w: stepSideW,
            h: cardH,
            columns: pathItems.length > 5 ? 2 : 1,
            items: pathItems,
          });
        } else {
          const cols = Math.min(4, Math.max(2, Math.ceil(pathItems.length / 2)));
          const rows = Math.ceil(pathItems.length / cols);
          const panelH = 38 + rows * 44 + 14;
          stepPanelsOut.push({
            sectionIndex: sIdx,
            x: secOrigin.x,
            y: boxTopY + cardH + STEP_STRIP_TOP_GAP,
            w: secW,
            h: panelH,
            columns: cols,
            items: pathItems,
          });
          extraH = STEP_STRIP_TOP_GAP + panelH;
        }
      }

      const secHeight = SECTION_HEADER_H + cardH + extraH;
      secMeta.push({ section, sIdx, origin: secOrigin, height: secHeight });
      cursorY += secHeight + baseSectionGap;
    });

    const contentBottomY = cursorY - baseSectionGap + 24;
    const computedFooterTopY = Math.max(1600 - FOOTER_HEIGHT, contentBottomY);
    const computedPosterHeight = computedFooterTopY + FOOTER_HEIGHT;

    return {
      posterHeight: computedPosterHeight,
      footerTopY: computedFooterTopY,
      sectionMeta: secMeta,
      allBoxes: boxesOut,
      allArrows: arrowsOut,
      allBadges: badgesOut,
      allTabStrips: tabStripsOut,
      allStepPanels: stepPanelsOut,
    };
  }, [
    sections,
    maxSectionRows,
    computedFretHeight,
    sectionsStartY,
    baseSectionGap,
    floatingLegendSide,
    contentW,
    layoutMode,
  ]);

  const titleFontSize = getTitleFontSize(sheet.title);
  const shortId = sheet.id.slice(0, 28);
  // Standard TAB order: top line = string 1 (High e), bottom line = string 6 (Low E)
  const tabStringLabels = [...sheet.tuning].reverse();

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${W} ${posterHeight}`}
      width={W}
      height={posterHeight}
      className={`block w-full h-auto select-none ${className}`}
      role="img"
      aria-label={`${sheet.title} — Visual Fret-Path Infographic`}
      style={{ fontFamily: FONT_SANS }}
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto"
        >
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={palette.ink} />
        </marker>
        <marker
          id={markerAccentId}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto"
        >
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill={palette.root} />
        </marker>
      </defs>

      {/* ==================== LAYER 1: CARDS, GRIDS, TAB STRIPS, STEP CARDS & FOOTER ==================== */}
      <g id="layer-cards-and-grids">
        <rect x={0} y={0} width={W} height={posterHeight} fill={palette.paper} />

        {/* Subtle Editorial Hairline Frame */}
        <rect
          x={28}
          y={28}
          width={W - 56}
          height={posterHeight - 56}
          rx={18}
          fill="none"
          stroke={palette.grid}
          strokeWidth={1.5}
        />

        {/* Corner Registration Accents */}
        <g fill={palette.root} opacity={sheet.theme === 'studio-dark' ? 0.85 : 0.72}>
          <circle cx={42} cy={42} r={2.5} />
          <circle cx={W - 42} cy={42} r={2.5} />
          <circle cx={42} cy={posterHeight - 42} r={2.5} />
          <circle cx={W - 42} cy={posterHeight - 42} r={2.5} />
        </g>

        {/* HEADER */}
        <text
          x={W / 2}
          y={62}
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          letterSpacing={3.2}
          fill={palette.root}
          style={{ fontFamily: FONT_MONO }}
        >
          FRETCHEAT VISUAL FRET-PATH
        </text>
        <text
          x={W / 2}
          y={110}
          textAnchor="middle"
          fontSize={titleFontSize}
          fontWeight={800}
          letterSpacing={1.2}
          fill={palette.ink}
          style={{ fontFamily: FONT_SANS }}
        >
          {sheet.title.toUpperCase()}
        </text>
        <text
          x={W / 2}
          y={146}
          textAnchor="middle"
          fontSize={17}
          fontWeight={500}
          fill={palette.inkMuted}
          style={{ fontFamily: FONT_SANS }}
        >
          {sheet.subtitle}
        </text>
        <line x1={padX} y1={headerBottomY} x2={W / 2 - 18} y2={headerBottomY} stroke={palette.grid} strokeWidth={1.5} />
        <polygon
          points={`${W / 2},${headerBottomY - 5} ${W / 2 + 7},${headerBottomY} ${W / 2},${headerBottomY + 5} ${W / 2 - 7},${headerBottomY}`}
          fill={palette.root}
        />
        <line x1={W / 2 + 18} y1={headerBottomY} x2={W - padX} y2={headerBottomY} stroke={palette.grid} strokeWidth={1.5} />

        {/* FLOATING LEGEND CARD (HOW TO READ) */}
        {floatingLegendSide ? (
          <g>
            <rect
              x={legendCardX}
              y={legendCardY}
              width={legendCardW}
              height={legendCardH}
              rx={14}
              fill={palette.surface}
              stroke={palette.surfaceBorder}
              strokeWidth={1.5}
            />
            <rect x={legendCardX + 18} y={legendCardY + 14} width={118} height={22} rx={6} fill={palette.ink} />
            <text
              x={legendCardX + 77}
              y={legendCardY + 29}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              letterSpacing={1.4}
              fill={palette.paper}
              style={{ fontFamily: FONT_MONO }}
            >
              HOW TO READ
            </text>

            <g transform={`translate(${legendCardX + 20}, ${legendCardY + 56})`}>
              <circle cx={9} cy={0} r={9} fill={palette.root} />
              <text x={9} y={3.8} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#FFFFFF" style={{ fontFamily: FONT_MONO }}>
                1
              </text>
              <circle cx={30} cy={0} r={9} fill={palette.tone} />
              <text x={30} y={3.8} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#FFFFFF" style={{ fontFamily: FONT_MONO }}>
                2
              </text>
              <text x={48} y={4} fontSize={12.5} fontWeight={600} fill={palette.ink}>
                Play order (Root / Tone)
              </text>
            </g>

            <g transform={`translate(${legendCardX + 20}, ${legendCardY + 88})`}>
              <circle cx={9} cy={0} r={6.5} fill="none" stroke={palette.ink} strokeWidth={2} />
              <text x={24} y={4} fontSize={12.5} fontWeight={600} fill={palette.ink}>
                Open string
              </text>
              <g transform="translate(120, 0)" stroke={palette.inkMuted} strokeWidth={2} strokeLinecap="round">
                <line x1={-5} y1={-5} x2={5} y2={5} />
                <line x1={5} y1={-5} x2={-5} y2={5} />
              </g>
              <text x={135} y={4} fontSize={12.5} fontWeight={600} fill={palette.ink}>
                Muted
              </text>
            </g>

            <g transform={`translate(${legendCardX + 20}, ${legendCardY + 120})`}>
              <path
                d="M 2 2 Q 20 -9 38 1"
                fill="none"
                stroke={palette.ink}
                strokeWidth={1.9}
                strokeDasharray="4 3"
                markerEnd={`url(#${markerId})`}
              />
              <text x={50} y={4} fontSize={12.5} fontWeight={600} fill={palette.ink}>
                Path to next note
              </text>
            </g>

            <line
              x1={legendCardX + 18}
              y1={legendCardY + 142}
              x2={legendCardX + legendCardW - 18}
              y2={legendCardY + 142}
              stroke={palette.grid}
              strokeWidth={1}
            />

            <g transform={`translate(${legendCardX + 20}, ${legendCardY + 165})`} fontSize={12} fill={palette.ink}>
              <text x={0} y={0} fontWeight={800} fill={palette.root} style={{ fontFamily: FONT_MONO }}>h</text>
              <text x={18} y={0} fontWeight={500}>Hammer-on</text>
              <text x={132} y={0} fontWeight={800} fill={palette.root} style={{ fontFamily: FONT_MONO }}>p</text>
              <text x={148} y={0} fontWeight={500}>Pull-off</text>
            </g>
            <g transform={`translate(${legendCardX + 20}, ${legendCardY + 193})`} fontSize={12} fill={palette.ink}>
              <text x={0} y={0} fontWeight={800} fill={palette.root} style={{ fontFamily: FONT_MONO }}>b</text>
              <text x={18} y={0} fontWeight={500}>String bend</text>
              <text x={132} y={0} fontWeight={800} fill={palette.root} style={{ fontFamily: FONT_MONO }}>/</text>
              <text x={148} y={0} fontWeight={500}>Slide up</text>
            </g>
          </g>
        ) : (
          <g>
            <rect
              x={padX}
              y={bodyTopY}
              width={contentW}
              height={inlineLegendH}
              rx={12}
              fill={palette.surface}
              stroke={palette.surfaceBorder}
              strokeWidth={1.4}
            />
            <rect x={padX + 16} y={bodyTopY + 17} width={114} height={26} rx={6} fill={palette.ink} />
            <text
              x={padX + 73}
              y={bodyTopY + 34}
              textAnchor="middle"
              fontSize={11}
              fontWeight={700}
              letterSpacing={1.4}
              fill={palette.paper}
              style={{ fontFamily: FONT_MONO }}
            >
              HOW TO READ
            </text>
            <g transform={`translate(${padX + 150}, ${bodyTopY + 30})`} fontSize={12.5} fontWeight={600} fill={palette.ink}>
              <circle cx={9} cy={0} r={9} fill={palette.root} />
              <text x={9} y={3.8} textAnchor="middle" fontSize={10} fontWeight={800} fill="#FFFFFF" style={{ fontFamily: FONT_MONO }}>1</text>
              <text x={24} y={4}>Root</text>
              <circle cx={78} cy={0} r={9} fill={palette.tone} />
              <text x={78} y={3.8} textAnchor="middle" fontSize={10} fontWeight={800} fill="#FFFFFF" style={{ fontFamily: FONT_MONO }}>2</text>
              <text x={93} y={4}>Tone</text>
              <circle cx={150} cy={0} r={6} fill="none" stroke={palette.ink} strokeWidth={1.8} />
              <text x={163} y={4}>Open</text>
              <path
                d="M 218 2 Q 236 -8 254 1"
                fill="none"
                stroke={palette.ink}
                strokeWidth={1.7}
                strokeDasharray="4 3"
                markerEnd={`url(#${markerId})`}
              />
              <text x={265} y={4}>Path</text>
              <text x={330} y={4} fontFamily={FONT_MONO} fill={palette.root} fontWeight={800}>h</text>
              <text x={344} y={4} fontWeight={500}>Hammer</text>
              <text x={418} y={4} fontFamily={FONT_MONO} fill={palette.root} fontWeight={800}>p</text>
              <text x={432} y={4} fontWeight={500}>Pull-off</text>
              <text x={500} y={4} fontFamily={FONT_MONO} fill={palette.root} fontWeight={800}>b</text>
              <text x={514} y={4} fontWeight={500}>Bend</text>
              <text x={568} y={4} fontFamily={FONT_MONO} fill={palette.root} fontWeight={800}>/</text>
              <text x={582} y={4} fontWeight={500}>Slide</text>
            </g>
          </g>
        )}

        {/* SECTION HEADERS */}
        {sectionMeta.map(({ section, sIdx, origin }) => (
          <g key={`sec-hdr-${sIdx}`}>
            <circle cx={origin.x + 15} cy={origin.y + 18} r={15} fill={palette.root} />
            <text
              x={origin.x + 15}
              y={origin.y + 23.5}
              textAnchor="middle"
              fontSize={15}
              fontWeight={800}
              fill="#FFFFFF"
              style={{ fontFamily: FONT_MONO }}
            >
              {section.number}
            </text>
            <text
              x={origin.x + 40}
              y={origin.y + 17}
              fontSize={18}
              fontWeight={800}
              letterSpacing={0.5}
              fill={palette.ink}
            >
              {section.title.toUpperCase()}
            </text>
            <text
              x={origin.x + 40}
              y={origin.y + 35}
              fontSize={13}
              fontWeight={500}
              fill={palette.inkMuted}
            >
              {section.caption}
            </text>
          </g>
        ))}

        {/* BOX CARDS, HEADERS, STRINGS & GRIDS */}
        {allBoxes.map((layout) => {
          const { sectionIndex, boxIndex, box, boxOrigin, metrics } = layout;
          const isSelected =
            allowInteractive &&
            selectedSectionIndex === sectionIndex &&
            selectedBoxIndex === boxIndex;

          const gridX = boxOrigin.x + metrics.gridOffsetX;
          const gridTopY = boxOrigin.y + BOX_GRID_TOP_OFFSET_Y;
          const boxTitleY = boxOrigin.y + BOX_TITLE_OFFSET_Y;
          const stringLabelsY = boxOrigin.y + BOX_STRING_LABELS_OFFSET_Y;
          const openMarkersY = boxOrigin.y + BOX_OPEN_MARKERS_OFFSET_Y;

          const openSet = new Set(box.openStrings ?? []);
          const mutedSet = new Set(box.mutedStrings ?? []);
          const openNoteStrings = new Set(
            box.notes.filter((n) => n.fret === 0).map((n) => n.string)
          );

          return (
            <g
              key={`box-card-${sectionIndex}-${boxIndex}`}
              onClick={() => allowInteractive && onSelectBox?.(sectionIndex, boxIndex)}
              style={{ cursor: allowInteractive ? 'pointer' : 'default' }}
            >
              <rect
                x={boxOrigin.x}
                y={boxOrigin.y}
                width={metrics.cardW}
                height={metrics.cardH}
                rx={14}
                fill={palette.surface}
                stroke={isSelected ? palette.root : palette.surfaceBorder}
                strokeWidth={isSelected ? 2.5 : 1.4}
                data-box-frame="true"
                data-default-stroke={palette.surfaceBorder}
              />

              <text
                x={boxOrigin.x + metrics.cardW * 0.5}
                y={boxTitleY}
                textAnchor="middle"
                fontSize={box.label.length > 22 ? 12 : 13.5}
                fontWeight={700}
                fill={palette.ink}
              >
                {box.label}
              </text>

              {box.startFret > 0 && (
                <g>
                  <rect
                    x={boxOrigin.x + 12}
                    y={boxOrigin.y + 10}
                    width={40}
                    height={19}
                    rx={5}
                    fill={palette.paper}
                    stroke={palette.grid}
                    strokeWidth={1}
                  />
                  <text
                    x={boxOrigin.x + 32}
                    y={boxOrigin.y + 23.5}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={700}
                    fill={palette.inkMuted}
                    style={{ fontFamily: FONT_MONO }}
                  >
                    {box.startFret}fr
                  </text>
                </g>
              )}

              {sheet.tuning.map((tLabel, col) => {
                const strNum = (6 - col) as 1 | 2 | 3 | 4 | 5 | 6;
                const sx = gridX + col * metrics.colGap;
                const hasOpenBadge = openSet.has(strNum) && !openNoteStrings.has(strNum);
                const hasMutedBadge =
                  mutedSet.has(strNum) && !hasOpenBadge && !openNoteStrings.has(strNum);

                return (
                  <g key={`hdr-str-${col}`}>
                    <text
                      x={sx}
                      y={stringLabelsY}
                      textAnchor="middle"
                      fontSize={11.5}
                      fontWeight={700}
                      fill={palette.inkMuted}
                      style={{ fontFamily: FONT_MONO }}
                    >
                      {tLabel}
                    </text>

                    {hasOpenBadge && (
                      <circle
                        cx={sx}
                        cy={openMarkersY}
                        r={6.2}
                        fill="none"
                        stroke={palette.ink}
                        strokeWidth={2}
                      />
                    )}

                    {hasMutedBadge && (
                      <g
                        transform={`translate(${sx}, ${openMarkersY})`}
                        stroke={palette.inkMuted}
                        strokeWidth={2}
                        strokeLinecap="round"
                      >
                        <line x1={-5.2} y1={-5.2} x2={5.2} y2={5.2} />
                        <line x1={5.2} y1={-5.2} x2={-5.2} y2={5.2} />
                      </g>
                    )}

                    {allowInteractive && (
                      <circle
                        data-ui-only="true"
                        cx={sx}
                        cy={openMarkersY}
                        r={10}
                        fill="transparent"
                        style={{ cursor: 'pointer' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleHeaderString?.(sectionIndex, boxIndex, strNum);
                        }}
                      />
                    )}
                  </g>
                );
              })}

              {Array.from({ length: metrics.rowCount }, (_, rIdx) => {
                const fretNum = metrics.firstRowFret + rIdx;
                const cy = gridTopY + (rIdx + 0.5) * metrics.fretHeight;
                if (fretNum === 12) {
                  return (
                    <g key={`inlay-${fretNum}`} fill={palette.inlay}>
                      <circle cx={gridX + metrics.colGap * 1.5} cy={cy} r={5.5} />
                      <circle cx={gridX + metrics.colGap * 3.5} cy={cy} r={5.5} />
                    </g>
                  );
                }
                if (INLAY_FRETS.has(fretNum)) {
                  return (
                    <circle
                      key={`inlay-${fretNum}`}
                      cx={gridX + metrics.gridW * 0.5}
                      cy={cy}
                      r={5.5}
                      fill={palette.inlay}
                    />
                  );
                }
                return null;
              })}

              {Array.from({ length: metrics.rowCount + 1 }, (_, rIdx) => {
                const fy = gridTopY + rIdx * metrics.fretHeight;
                const isNut = rIdx === 0 && box.startFret === 0;
                return (
                  <line
                    key={`fw-${rIdx}`}
                    x1={gridX - (isNut ? 1.5 : 0)}
                    y1={fy}
                    x2={gridX + metrics.gridW + (isNut ? 1.5 : 0)}
                    y2={fy}
                    stroke={isNut ? palette.nut : palette.grid}
                    strokeWidth={isNut ? 6 : 1.65}
                    strokeLinecap={isNut ? 'round' : 'butt'}
                  />
                );
              })}

              {Array.from({ length: metrics.rowCount }, (_, rIdx) => {
                const fretNum = metrics.firstRowFret + rIdx;
                const cy = gridTopY + (rIdx + 0.5) * metrics.fretHeight + 4;
                return (
                  <text
                    key={`fnum-${rIdx}`}
                    x={gridX - 14}
                    y={cy}
                    textAnchor="end"
                    fontSize={11}
                    fontWeight={600}
                    fill={palette.inkMuted}
                    style={{ fontFamily: FONT_MONO }}
                  >
                    {fretNum}
                  </text>
                );
              })}

              {[0, 1, 2, 3, 4, 5].map((col) => {
                const sx = gridX + col * metrics.colGap;
                const thickness = 2.5 - col * 0.26;
                return (
                  <line
                    key={`str-${col}`}
                    x1={sx}
                    y1={gridTopY}
                    x2={sx}
                    y2={gridTopY + metrics.gridH}
                    stroke={palette.gridStrong}
                    strokeWidth={thickness}
                  />
                );
              })}

              {allowInteractive &&
                [0, 1, 2, 3, 4, 5].map((col) => {
                  const strNum = (6 - col) as 1 | 2 | 3 | 4 | 5 | 6;
                  const fretList = [
                    ...(box.startFret === 0 ? [0] : []),
                    ...Array.from({ length: metrics.rowCount }, (_, r) => metrics.firstRowFret + r),
                  ];
                  return fretList.map((f) => {
                    const pt = getNoteGlobalCenter(
                      layout.sectionOrigin,
                      boxOrigin,
                      box,
                      { string: strNum, fret: f },
                      metrics
                    );
                    const isHov =
                      hoverTarget?.sIdx === sectionIndex &&
                      hoverTarget?.bIdx === boxIndex &&
                      hoverTarget?.stringNum === strNum &&
                      hoverTarget?.fret === f;
                    return (
                      <circle
                        key={`hit-${col}-${f}`}
                        data-ui-only="true"
                        cx={pt.x}
                        cy={pt.y}
                        r={Math.min(metrics.colGap * 0.42, metrics.fretHeight * 0.42)}
                        fill={isHov ? palette.root : 'transparent'}
                        fillOpacity={isHov ? 0.2 : 0}
                        stroke={isHov ? palette.root : 'none'}
                        strokeWidth={isHov ? 1.5 : 0}
                        strokeDasharray={isHov ? '3 2' : undefined}
                        style={{ cursor: 'crosshair' }}
                        onMouseEnter={() =>
                          setHoverTarget({
                            sIdx: sectionIndex,
                            bIdx: boxIndex,
                            stringNum: strNum,
                            fret: f,
                          })
                        }
                        onMouseLeave={() => setHoverTarget(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlotNote?.(sectionIndex, boxIndex, strNum, f);
                        }}
                      />
                    );
                  });
                })}
            </g>
          );
        })}

        {/* PAIRED MINI-TAB STRIPS (Path + TAB mode) */}
        {allTabStrips.map((strip) => {
          const staffLeft = strip.x + 58;
          const staffRight = strip.x + strip.w - 28;
          const staffTop = strip.y + 38;
          const staffW = staffRight - staffLeft;
          const itemCount = strip.items.length;
          const slotW = staffW / Math.max(1, itemCount);

          return (
            <g key={`tab-strip-${strip.sectionIndex}`} data-tab-strip="true">
              <rect
                x={strip.x}
                y={strip.y}
                width={strip.w}
                height={strip.h}
                rx={12}
                fill={palette.surface}
                stroke={palette.surfaceBorder}
                strokeWidth={1.3}
              />

              {/* Subtle "TAB" vertical label badge on far left */}
              <text
                x={strip.x + 20}
                y={staffTop + TAB_LINE_GAP * 1.15}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={800}
                fill={palette.root}
                style={{ fontFamily: FONT_MONO }}
              >
                T
              </text>
              <text
                x={strip.x + 20}
                y={staffTop + TAB_LINE_GAP * 2.6}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={800}
                fill={palette.root}
                style={{ fontFamily: FONT_MONO }}
              >
                A
              </text>
              <text
                x={strip.x + 20}
                y={staffTop + TAB_LINE_GAP * 4.05}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={800}
                fill={palette.root}
                style={{ fontFamily: FONT_MONO }}
              >
                B
              </text>

              {/* Left & right staff barlines */}
              <line
                x1={staffLeft}
                y1={staffTop}
                x2={staffLeft}
                y2={staffTop + TAB_LINE_GAP * 5}
                stroke={palette.gridStrong}
                strokeWidth={1.6}
              />
              <line
                x1={staffRight}
                y1={staffTop}
                x2={staffRight}
                y2={staffTop + TAB_LINE_GAP * 5}
                stroke={palette.ink}
                strokeWidth={2}
              />

              {/* 6 horizontal TAB string lines (top = e, bottom = E) */}
              {tabStringLabels.map((lbl, rIdx) => {
                const ly = staffTop + rIdx * TAB_LINE_GAP;
                return (
                  <g key={`tab-line-${strip.sectionIndex}-${rIdx}`}>
                    <text
                      x={staffLeft - 14}
                      y={ly + 3.5}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={700}
                      fill={palette.inkMuted}
                      style={{ fontFamily: FONT_MONO }}
                    >
                      {lbl}
                    </text>
                    <line
                      x1={staffLeft}
                      y1={ly}
                      x2={staffRight}
                      y2={ly}
                      stroke={palette.grid}
                      strokeWidth={1.15}
                    />
                  </g>
                );
              })}

              {/* Step badges aligned vertically over each fret/technique token */}
              {strip.items.map((item, idx) => {
                const cx = staffLeft + (idx + 0.5) * slotW;
                const rowIdx = item.note.string - 1; // string 1 = row 0 (e), string 6 = row 5 (E)
                const ly = staffTop + rowIdx * TAB_LINE_GAP;
                const token = formatTabTechnique(item.note);
                const pillW = Math.max(22, token.length * 7.4 + 10);
                const isRoot = item.note.role === 'root';
                const badgeColor = isRoot ? palette.root : palette.tone;

                return (
                  <g key={`tab-item-${strip.sectionIndex}-${idx}`}>
                    {/* Dashed box boundary divider for multi-box licks */}
                    {item.isBoxBreakBefore && (
                      <line
                        x1={staffLeft + idx * slotW}
                        y1={strip.y + 10}
                        x2={staffLeft + idx * slotW}
                        y2={staffTop + TAB_LINE_GAP * 5 + 4}
                        stroke={palette.grid}
                        strokeWidth={1.25}
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* Step indicator circle above TAB line */}
                    <circle cx={cx} cy={strip.y + 19} r={9.5} fill={badgeColor} />
                    <text
                      x={cx}
                      y={strip.y + 22.8}
                      textAnchor="middle"
                      fontSize={10}
                      fontWeight={800}
                      fill="#FFFFFF"
                      style={{ fontFamily: FONT_MONO }}
                    >
                      {item.step}
                    </text>

                    {/* Fret / technique token breaking the string line cleanly */}
                    <rect
                      x={cx - pillW * 0.5}
                      y={ly - 7.5}
                      width={pillW}
                      height={15}
                      rx={4}
                      fill={palette.surface}
                    />
                    <text
                      x={cx}
                      y={ly + 3.8}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={700}
                      fill={isRoot ? palette.root : palette.ink}
                      style={{ fontFamily: FONT_MONO }}
                    >
                      {token}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* STEP CARDS PANEL (Step Cards mode) */}
        {allStepPanels.map((panel) => {
          const pad = 14;
          const headerH = 26;
          const cols = panel.columns;
          const gapX = 10;
          const gapY = 8;
          const rows = Math.ceil(panel.items.length / cols);
          const itemW = (panel.w - pad * 2 - gapX * (cols - 1)) / cols;
          const itemH = Math.min(38, Math.max(30, (panel.h - pad * 2 - headerH - gapY * (rows - 1)) / Math.max(1, rows)));

          return (
            <g key={`step-panel-${panel.sectionIndex}`} data-step-cards="true">
              <rect
                x={panel.x}
                y={panel.y}
                width={panel.w}
                height={panel.h}
                rx={14}
                fill={palette.surface}
                stroke={palette.surfaceBorder}
                strokeWidth={1.4}
              />
              <text
                x={panel.x + pad}
                y={panel.y + 22}
                fontSize={10.5}
                fontWeight={800}
                letterSpacing={1.4}
                fill={palette.inkMuted}
                style={{ fontFamily: FONT_MONO }}
              >
                STEP-BY-STEP SEQUENCE
              </text>

              {panel.items.map((item, idx) => {
                const col = idx % cols;
                const row = Math.floor(idx / cols);
                const ix = panel.x + pad + col * (itemW + gapX);
                const iy = panel.y + headerH + 8 + row * (itemH + gapY);
                const stringLetter = sheet.tuning[6 - item.note.string] ?? 'E';
                const noteText = `${stringLetter}${item.note.fret}`;
                const techHint = item.note.techLabel
                  ? `(${item.note.techLabel})`
                  : item.note.technique
                    ? `(${item.note.technique})`
                    : '';
                const isRoot = item.note.role === 'root';
                const color = isRoot ? palette.root : palette.tone;

                return (
                  <g key={`sc-${panel.sectionIndex}-${idx}`}>
                    <rect
                      x={ix}
                      y={iy}
                      width={itemW}
                      height={itemH}
                      rx={10}
                      fill={palette.paper}
                      stroke={palette.grid}
                      strokeWidth={1.1}
                    />
                    <circle cx={ix + 18} cy={iy + itemH * 0.5} r={10} fill={color} />
                    <text
                      x={ix + 18}
                      y={iy + itemH * 0.5 + 3.6}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={800}
                      fill="#FFFFFF"
                      style={{ fontFamily: FONT_MONO }}
                    >
                      {item.step}
                    </text>
                    <text
                      x={ix + 36}
                      y={iy + itemH * 0.5 + 4}
                      fontSize={12.5}
                      fontWeight={800}
                      fill={palette.ink}
                      style={{ fontFamily: FONT_MONO }}
                    >
                      · {noteText}
                    </text>
                    {techHint && (
                      <text
                        x={ix + itemW - 10}
                        y={iy + itemH * 0.5 + 3.8}
                        textAnchor="end"
                        fontSize={10.5}
                        fontWeight={700}
                        fill={palette.root}
                        style={{ fontFamily: FONT_MONO }}
                      >
                        {techHint}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* FOOTER GROWTH LOOP */}
        <line x1={padX} y1={footerTopY} x2={W - padX} y2={footerTopY} stroke={palette.grid} strokeWidth={1.5} />

        <g transform={`translate(${padX}, ${footerTopY + 54})`}>
          <rect x={0} y={-24} width={44} height={44} rx={12} fill={palette.ink} />
          <path
            d="M22 -14 L25.5 -5.5 L34 -2 L25.5 1.5 L22 10 L18.5 1.5 L10 -2 L18.5 -5.5 Z"
            fill={sheet.theme === 'studio-dark' ? '#2EFF66' : palette.root}
          />
          <text x={58} y={-5} fontSize={21} fontWeight={800} fill={palette.ink} letterSpacing={-0.3}>
            Made with fretcheat.app
          </text>
          <text
            x={58}
            y={18}
            fontSize={12.5}
            fontWeight={500}
            fill={palette.inkMuted}
            style={{ fontFamily: FONT_MONO }}
          >
            {showWatermark
              ? `FREE TIER POSTER • ${shortId}`
              : `STUDIO EDITION • ${shortId}`}
          </text>
        </g>

        <g transform={`translate(${W - padX - 108}, ${footerTopY + 14})`}>
          <text x={-16} y={36} textAnchor="end" fontSize={14} fontWeight={700} fill={palette.ink}>
            Scan to hear &amp; jam
          </text>
          <text
            x={-16}
            y={56}
            textAnchor="end"
            fontSize={13.5}
            fontWeight={600}
            fill={palette.root}
            style={{ fontFamily: FONT_MONO }}
          >
            at 0.75× speed
          </text>
          <text x={-16} y={75} textAnchor="end" fontSize={11} fontWeight={500} fill={palette.inkMuted}>
            Interactive fretboard + backing loop
          </text>

          <rect
            x={0}
            y={0}
            width={108}
            height={108}
            rx={10}
            fill={palette.qrBg}
            stroke={palette.grid}
            strokeWidth={1.4}
          />
          <g transform={`translate(9, 9) scale(${90 / qr.size})`}>
            <path d={qr.pathData} fill={palette.qrInk} />
          </g>
        </g>

        {showWatermark && (
          <text
            x={W / 2}
            y={footerTopY + 124}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={600}
            letterSpacing={1.8}
            fill={palette.inkMuted}
            opacity={0.7}
            style={{ fontFamily: FONT_MONO }}
          >
            INTERACTIVE GUITAR THEORY &amp; FRET-PATH STUDIO • FRETCHEAT.APP
          </text>
        )}
      </g>

      {/* ==================== LAYER 2: DASHED BEZIER ARROWS ==================== */}
      <g id="layer-arrows" pointerEvents="none">
        {allArrows.map((arrow) => (
          <path
            key={arrow.key}
            d={arrow.d}
            fill="none"
            stroke={arrow.accent ? palette.root : palette.ink}
            strokeWidth={1.9}
            strokeDasharray="4 3"
            markerEnd={`url(#${arrow.accent ? markerAccentId : markerId})`}
          />
        ))}
      </g>

      {/* ==================== LAYER 3: NOTE CIRCLES & STEP/FINGER NUMBERS ==================== */}
      <g id="layer-notes" pointerEvents="none">
        {allBoxes.flatMap((layout) =>
          layout.noteRenders.map((nr) => {
            const isRoot = nr.note.role === 'root';
            const fill = isRoot ? palette.root : palette.tone;
            const badge =
              layout.box.type === 'path'
                ? nr.note.step !== undefined
                  ? String(nr.note.step)
                  : ''
                : nr.note.finger !== undefined
                  ? String(nr.note.finger)
                  : '';
            const isOpen = nr.note.fret === 0;
            const fontSize = nr.isDuplicateSpot ? 10 : nr.radius >= 12 ? 12 : 10.5;

            return isOpen ? (
              <g key={`note-${layout.sectionIndex}-${layout.boxIndex}-${nr.noteIndex}`}>
                <circle
                  cx={nr.x}
                  cy={nr.y}
                  r={nr.radius}
                  fill={palette.paper}
                  stroke={fill}
                  strokeWidth={2.8}
                />
                <text
                  x={nr.x}
                  y={nr.y + fontSize * 0.35}
                  textAnchor="middle"
                  fontSize={fontSize}
                  fontWeight={800}
                  fill={fill}
                  style={{ fontFamily: FONT_MONO }}
                >
                  {badge}
                </text>
              </g>
            ) : (
              <g key={`note-${layout.sectionIndex}-${layout.boxIndex}-${nr.noteIndex}`}>
                <circle
                  cx={nr.x}
                  cy={nr.y}
                  r={nr.radius}
                  fill={fill}
                  stroke={palette.surface}
                  strokeWidth={2}
                />
                <text
                  x={nr.x}
                  y={nr.y + fontSize * 0.35}
                  textAnchor="middle"
                  fontSize={fontSize}
                  fontWeight={800}
                  fill={palette.badgeText}
                  style={{ fontFamily: FONT_MONO }}
                >
                  {badge}
                </text>
              </g>
            );
          })
        )}
      </g>

      {/* ==================== LAYER 4: COLLISION-FREE TECHNIQUE PILLS (TOP MOST) ==================== */}
      <g id="layer-badges" pointerEvents="none">
        {allBadges.map((b) => (
          <g key={b.key}>
            <rect
              x={b.x - b.width * 0.5}
              y={b.y - b.height * 0.5}
              width={b.width}
              height={b.height}
              rx={b.height * 0.5}
              fill={palette.pillBg}
              stroke={b.accent ? palette.root : palette.ink}
              strokeWidth={1.35}
            />
            <text
              x={b.x}
              y={b.y + 3.5}
              textAnchor="middle"
              fontSize={10}
              fontWeight={800}
              fill={b.accent ? palette.root : palette.ink}
              style={{ fontFamily: FONT_MONO }}
            >
              {b.label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
};

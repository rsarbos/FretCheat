/**
 * Minimalist Black & White 9:16 Canvas Frame Renderer.
 * Faithful geometry & projection of chordwalk/renderer.py + textures.py,
 * redesigned in an architectural monochrome palette with modern typography.
 */

import { PerformanceEvent, PlayPattern } from './audio';
import { StepState, clamp01, lerp } from './easing';
import { ChordWalk, Voicing, createSeededRng } from './music';

export type CanvasTheme = 'noir' | 'paper';
export type DotLabelMode = 'notes' | 'roles';

export interface RenderStyleOptions {
  theme: CanvasTheme;
  labelMode: DotLabelMode;
  angleDeg: number;
  showChordCard: boolean;
  showFretNumbers: boolean;
  showVoiceLeading: boolean;
}

export interface FramePerformanceContext {
  events?: PerformanceEvent[];
  pattern?: PlayPattern;
  animateArpeggio?: boolean;
}

interface MonochromePalette {
  bgCenter: string;
  bgEdge: string;
  boardFill: string;
  headstockFill: string;
  grainLight: string;
  grainDark: string;
  bindingTop: string;
  bindingBottom: string;
  shadowColor: string;
  inlayFill: string;
  inlayHighlight: string;
  fretWire: string;
  fretHighlight: string;
  fretShadow: string;
  nutFill: string;
  nutHighlight: string;
  stringBase: [string, string, string, string, string, string];
  stringHighlight: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  ruleColor: string;
  dotIdle: string;
  dotVisited: string;
  rootFill: string;
  rootText: string;
  rootStroke: string;
  toneFill: string;
  toneText: string;
  toneStroke: string;
  cardBg: string;
  cardBorder: string;
  cardDivider: string;
  gridNut: string;
  gridFret: string;
  gridString: string;
  progressTrack: string;
  progressFill: string;
  fretNumActive: string;
  fretNumMuted: string;
}

const PALETTES: Record<CanvasTheme, MonochromePalette> = {
  noir: {
    bgCenter: '#141417',
    bgEdge: '#070709',
    boardFill: '#111114',
    headstockFill: '#0B0B0D',
    grainLight: 'rgba(255, 255, 255, 0.032)',
    grainDark: 'rgba(0, 0, 0, 0.30)',
    bindingTop: '#52525B',
    bindingBottom: '#3F3F46',
    shadowColor: 'rgba(0, 0, 0, 0.65)',
    inlayFill: '#2C2C32',
    inlayHighlight: '#484852',
    fretWire: '#63636E',
    fretHighlight: '#B4B4BE',
    fretShadow: 'rgba(0, 0, 0, 0.55)',
    nutFill: '#F4F4F5',
    nutHighlight: '#FFFFFF',
    stringBase: ['#8E8E96', '#9A9AA2', '#A6A6AE', '#B6B6BE', '#C6C6CE', '#D4D4DC'],
    stringHighlight: 'rgba(255, 255, 255, 0.55)',
    textPrimary: '#FAFAFA',
    textSecondary: '#D4D4D8',
    textMuted: '#8E8E98',
    ruleColor: '#FAFAFA',
    dotIdle: 'rgba(255, 255, 255, 0.22)',
    dotVisited: 'rgba(255, 255, 255, 0.55)',
    rootFill: '#FFFFFF',
    rootText: '#09090B',
    rootStroke: '#FFFFFF',
    toneFill: '#121215',
    toneText: '#FAFAFA',
    toneStroke: '#FFFFFF',
    cardBg: 'rgba(12, 12, 15, 0.90)',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    cardDivider: 'rgba(255, 255, 255, 0.10)',
    gridNut: '#FAFAFA',
    gridFret: 'rgba(255, 255, 255, 0.22)',
    gridString: 'rgba(255, 255, 255, 0.34)',
    progressTrack: 'rgba(255, 255, 255, 0.12)',
    progressFill: '#FFFFFF',
    fretNumActive: '#FFFFFF',
    fretNumMuted: 'rgba(255, 255, 255, 0.36)',
  },
  paper: {
    bgCenter: '#FFFFFF',
    bgEdge: '#F1F1F3',
    boardFill: '#EFEFF2',
    headstockFill: '#E4E4E8',
    grainLight: 'rgba(255, 255, 255, 0.55)',
    grainDark: 'rgba(9, 9, 11, 0.035)',
    bindingTop: '#18181B',
    bindingBottom: '#27272A',
    shadowColor: 'rgba(9, 9, 11, 0.12)',
    inlayFill: '#D4D4DA',
    inlayHighlight: '#E4E4EA',
    fretWire: '#9A9AA6',
    fretHighlight: '#D4D4DC',
    fretShadow: 'rgba(9, 9, 11, 0.14)',
    nutFill: '#09090B',
    nutHighlight: '#3F3F46',
    stringBase: ['#27272A', '#323238', '#3F3F46', '#52525B', '#62626C', '#71717A'],
    stringHighlight: 'rgba(255, 255, 255, 0.45)',
    textPrimary: '#09090B',
    textSecondary: '#27272A',
    textMuted: '#71717A',
    ruleColor: '#09090B',
    dotIdle: 'rgba(9, 9, 11, 0.18)',
    dotVisited: 'rgba(9, 9, 11, 0.48)',
    rootFill: '#09090B',
    rootText: '#FFFFFF',
    rootStroke: '#09090B',
    toneFill: '#FFFFFF',
    toneText: '#09090B',
    toneStroke: '#09090B',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    cardBorder: 'rgba(9, 9, 11, 0.15)',
    cardDivider: 'rgba(9, 9, 11, 0.09)',
    gridNut: '#09090B',
    gridFret: 'rgba(9, 9, 11, 0.18)',
    gridString: 'rgba(9, 9, 11, 0.28)',
    progressTrack: 'rgba(9, 9, 11, 0.10)',
    progressFill: '#09090B',
    fretNumActive: '#09090B',
    fretNumMuted: 'rgba(9, 9, 11, 0.36)',
  },
};

const DISPLAY_FONT = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
const MONO_FONT = '"IBM Plex Mono", ui-monospace, monospace';

interface NeckGeometry {
  numFrets: number;
  marginLeft: number;
  marginRight: number;
  fretSpacing: number;
  stringSpacing: number;
  bindingPad: number;
  shadowPad: number;
  numStrings: number;
  boardTop: number;
  boardHeight: number;
  boardBottom: number;
  width: number;
  height: number;
}

function createNeckGeometry(scale: number, numFrets = 24): NeckGeometry {
  const marginLeft = 240 * scale;
  const marginRight = 260 * scale;
  const fretSpacing = 152 * scale;
  const stringSpacing = 58 * scale;
  const bindingPad = 38 * scale;
  const shadowPad = 84 * scale;
  const numStrings = 6;
  const boardTop = shadowPad;
  const boardHeight = 2 * bindingPad + (numStrings - 1) * stringSpacing;
  const boardBottom = boardTop + boardHeight;
  const stripWidth = Math.round(marginLeft + numFrets * fretSpacing + marginRight);
  const stripHeight = Math.round(boardHeight + 2 * shadowPad);

  return {
    numFrets,
    marginLeft,
    marginRight,
    fretSpacing,
    stringSpacing,
    bindingPad,
    shadowPad,
    numStrings,
    boardTop,
    boardHeight,
    boardBottom,
    width: stripWidth,
    height: stripHeight,
  };
}

function fretX(geom: NeckGeometry, fretPos: number): number {
  return geom.marginLeft + fretPos * geom.fretSpacing;
}

function stringY(geom: NeckGeometry, stringIdx: number): number {
  return geom.boardTop + geom.bindingPad + (geom.numStrings - 1 - stringIdx) * geom.stringSpacing;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export class ChordWalkCanvasRenderer {
  readonly width: number;
  readonly height: number;
  readonly isLandscape: boolean;
  readonly scale: number;
  readonly neckScale: number;
  readonly geom: NeckGeometry;
  private walk: ChordWalk;
  private style: RenderStyleOptions;
  private neckCanvas: HTMLCanvasElement;
  private neckCacheKey = '';

  constructor(walk: ChordWalk, width: number, height: number, style: RenderStyleOptions) {
    this.walk = walk;
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));
    this.isLandscape = this.width > this.height;
    this.scale = this.isLandscape ? this.height / 1180 : this.width / 1080;
    this.neckScale = this.isLandscape ? this.height / 1000 : this.width / 1080;
    this.style = { ...style };
    this.geom = createNeckGeometry(this.neckScale, 24);
    this.neckCanvas = document.createElement('canvas');
    this.ensureNeckStrip();
  }

  update(walk: ChordWalk, style: RenderStyleOptions): void {
    this.walk = walk;
    this.style = { ...style };
    this.ensureNeckStrip();
  }

  private get palette(): MonochromePalette {
    return PALETTES[this.style.theme];
  }

  private ensureNeckStrip(): void {
    const key = `${this.width}x${this.height}:${this.style.theme}:${this.walk.seed}`;
    if (key === this.neckCacheKey) return;
    this.neckCacheKey = key;

    const geom = this.geom;
    const p = this.palette;
    const s = this.neckScale;
    const dpr = 2; // 2x supersampled neck texture for razor-sharp angled rotation
    this.neckCanvas.width = Math.round(geom.width * dpr);
    this.neckCanvas.height = Math.round(geom.height * dpr);
    const ctx = this.neckCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, geom.width, geom.height);

    const top = geom.boardTop;
    const bot = geom.boardBottom;
    const boardH = geom.boardHeight;
    const nutX = fretX(geom, 0);
    const endX = fretX(geom, geom.numFrets + 0.35);

    // Subtle elevation shadow beneath fretboard
    ctx.save();
    ctx.shadowColor = p.shadowColor;
    ctx.shadowBlur = 32 * s;
    ctx.shadowOffsetY = 14 * s;
    ctx.fillStyle = p.boardFill;
    ctx.fillRect(0, top, endX, boardH);
    ctx.restore();

    // Headstock region left of nut
    ctx.fillStyle = p.headstockFill;
    ctx.fillRect(0, top, nutX, boardH);

    // Fretboard base
    ctx.fillStyle = p.boardFill;
    ctx.fillRect(nutX, top, endX - nutX, boardH);

    // Subtle procedural architectural wood-grain lines (monochrome)
    const rng = createSeededRng(this.walk.seed + 101);
    ctx.save();
    ctx.beginPath();
    ctx.rect(nutX, top, endX - nutX, boardH);
    ctx.clip();
    const grainLines = 28;
    for (let i = 0; i < grainLines; i++) {
      const gy = top + (i / grainLines) * boardH + (rng() - 0.5) * 8 * s;
      ctx.beginPath();
      ctx.moveTo(nutX, gy);
      const amp = (2 + rng() * 5) * s;
      const freq = 0.002 + rng() * 0.003;
      const phase = rng() * Math.PI * 2;
      for (let gx = nutX; gx <= endX; gx += 48 * s) {
        const yOff = Math.sin(gx * freq + phase) * amp;
        ctx.lineTo(gx, gy + yOff);
      }
      ctx.strokeStyle = i % 2 === 0 ? p.grainLight : p.grainDark;
      ctx.lineWidth = (1 + rng() * 2.5) * s;
      ctx.stroke();
    }
    ctx.restore();

    // Subtle fretboard crown shading
    const crownGrad = ctx.createLinearGradient(0, top, 0, bot);
    if (this.style.theme === 'noir') {
      crownGrad.addColorStop(0, 'rgba(0,0,0,0.34)');
      crownGrad.addColorStop(0.38, 'rgba(255,255,255,0.035)');
      crownGrad.addColorStop(1, 'rgba(0,0,0,0.42)');
    } else {
      crownGrad.addColorStop(0, 'rgba(9,9,11,0.06)');
      crownGrad.addColorStop(0.4, 'rgba(255,255,255,0.28)');
      crownGrad.addColorStop(1, 'rgba(9,9,11,0.08)');
    }
    ctx.fillStyle = crownGrad;
    ctx.fillRect(nutX, top, endX - nutX, boardH);

    // Top & bottom crisp binding
    const bindH = Math.max(2, 4.5 * s);
    ctx.fillStyle = p.bindingTop;
    ctx.fillRect(0, top, endX, bindH);
    ctx.fillStyle = p.bindingBottom;
    ctx.fillRect(0, bot - bindH, endX, bindH);
    ctx.fillStyle = p.bindingTop;
    ctx.fillRect(endX - 3 * s, top, 3 * s, boardH);

    // Minimalist monochrome inlays
    const singleInlays = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
    const doubleInlays = new Set([12, 24]);
    const inlayR = 13.5 * s;
    const midY = (top + bot) * 0.5;
    const doubleOff = geom.stringSpacing * 1.48;

    const drawInlay = (cx: number, cy: number, r: number) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = p.inlayFill;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - r * 0.14, cy - r * 0.14, r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = p.inlayHighlight;
      ctx.fill();
    };

    for (let f = 1; f <= geom.numFrets; f++) {
      const cx = fretX(geom, f - 0.5);
      if (singleInlays.has(f)) {
        drawInlay(cx, midY, inlayR);
      } else if (doubleInlays.has(f)) {
        drawInlay(cx, midY - doubleOff, inlayR * 0.94);
        drawInlay(cx, midY + doubleOff, inlayR * 0.94);
      }
    }

    // Precision fret wires
    const wireHalf = 2.6 * s;
    for (let f = 1; f <= geom.numFrets; f++) {
      const fx = fretX(geom, f);
      ctx.fillStyle = p.fretShadow;
      ctx.fillRect(fx - wireHalf, top + bindH, wireHalf * 2 + 2.5 * s, boardH - bindH * 2);
      ctx.fillStyle = p.fretWire;
      ctx.fillRect(fx - wireHalf, top + bindH, wireHalf * 2, boardH - bindH * 2);
      ctx.fillStyle = p.fretHighlight;
      ctx.fillRect(fx - wireHalf * 0.55, top + bindH, wireHalf * 0.75, boardH - bindH * 2);
    }

    // Crisp Nut
    const nutHalf = 8 * s;
    ctx.fillStyle = p.fretShadow;
    ctx.fillRect(nutX - nutHalf, top + bindH * 0.5, nutHalf * 2 + 3 * s, boardH - bindH);
    ctx.fillStyle = p.nutFill;
    ctx.fillRect(nutX - nutHalf, top + bindH * 0.5, nutHalf * 2, boardH - bindH);
    ctx.fillStyle = p.nutHighlight;
    ctx.fillRect(nutX - nutHalf * 0.3, top + bindH * 0.5, nutHalf * 0.55, boardH - bindH);

    // 6 Graduated Strings
    const stringWidths = [6.6, 5.4, 4.4, 3.4, 2.5, 1.9];
    for (let idx = 0; idx < geom.numStrings; idx++) {
      const sy = stringY(geom, idx);
      const halfW = (stringWidths[idx] * s) * 0.5;
      ctx.fillStyle = p.fretShadow;
      ctx.fillRect(0, sy + halfW + 1 * s, endX, Math.max(1, 3.2 * s));
      ctx.fillStyle = p.stringBase[idx];
      ctx.fillRect(0, sy - halfW, endX, halfW * 2);
      ctx.fillStyle = p.stringHighlight;
      ctx.fillRect(0, sy - halfW * 0.65, endX, Math.max(0.7, halfW * 0.5));
    }

    ctx.restore();
  }

  private neckToScreen(
    fretPos: number,
    neckYLocal: number,
    camFret: number,
    cosT: number,
    sinT: number,
  ): [number, number] {
    const anchorX = this.width * 0.5;
    const anchorY = this.height * 0.5;
    const dx = fretX(this.geom, fretPos) - fretX(this.geom, camFret);
    const dy = neckYLocal - this.geom.height * 0.5;
    const sx = anchorX + (dx * cosT - dy * sinT);
    const sy = anchorY + (dx * sinT + dy * cosT);
    return [sx, sy];
  }

  renderFrame(
    ctx: CanvasRenderingContext2D,
    state: StepState,
    perf?: FramePerformanceContext,
  ): void {
    const prevV = this.walk.steps[state.prevIndex] ?? this.walk.steps[0];
    const currV = this.walk.steps[state.stepIndex] ?? this.walk.steps[0];
    const p = this.palette;
    const s = this.scale;

    const effectiveAngleDeg = this.isLandscape ? this.style.angleDeg * 0.45 : this.style.angleDeg;
    const angleRad = (effectiveAngleDeg * Math.PI) / 180;
    const cosT = Math.cos(angleRad);
    const sinT = Math.sin(angleRad);

    const camFret = lerp(prevV.centerFretPos, currV.centerFretPos, state.easedT);
    const activeMin = lerp(prevV.minFret, currV.minFret, state.easedT);
    const activeMax = lerp(prevV.maxFret, currV.maxFret, state.easedT);

    // 1. Monochrome Backdrop
    const bgGrad = ctx.createRadialGradient(
      this.width * 0.52,
      this.height * 0.46,
      Math.min(this.width, this.height) * 0.05,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72,
    );
    bgGrad.addColorStop(0, p.bgCenter);
    bgGrad.addColorStop(1, p.bgEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle architectural hairline framing rule inside canvas (very quiet)
    ctx.save();
    ctx.strokeStyle = this.style.theme === 'noir' ? 'rgba(255,255,255,0.045)' : 'rgba(9,9,11,0.045)';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.strokeRect(24 * s, 24 * s, this.width - 48 * s, this.height - 48 * s);
    ctx.restore();

    // 2. Angled Scrolling Fretboard Strip
    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.rotate(angleRad);
    ctx.translate(-fretX(this.geom, camFret), -this.geom.height * 0.5);
    ctx.drawImage(this.neckCanvas, 0, 0, this.geom.width, this.geom.height);
    ctx.restore();

    // 3. Upright Fret Numbers
    if (this.style.showFretNumbers) {
      this.drawFretNumbers(ctx, camFret, activeMin, activeMax, cosT, sinT);
    }

    // 3b. Voice-Leading Trail Lines between shapes
    if (this.style.showVoiceLeading) {
      this.drawVoiceLeadingTrails(ctx, prevV, currV, state, camFret, cosT, sinT, perf);
    }

    // Compute per-voice arpeggio / scale-box pluck illumination state
    const activePluckVoice = this.getMostRecentPluckedVoice(state, currV, perf);

    // 4. Gliding Active Notes, Plucked String Shimmer & Pulse Rings
    this.drawActiveNotes(ctx, prevV, currV, state, camFret, cosT, sinT, perf);

    // 5. Top-Right Chord Header (with smooth vertical crossfade)
    this.drawHeaderWithCrossfade(ctx, state);

    // 6. Bottom-Left Chord-Grid Box (with smooth vertical crossfade & arpeggio spotlight)
    if (this.style.showChordCard) {
      this.drawChordCardWithCrossfade(ctx, state, activePluckVoice);
    }

    // 7. Hairline Progress Bar at Bottom Edge
    const barH = Math.max(3, 6 * s);
    ctx.fillStyle = p.progressTrack;
    ctx.fillRect(0, this.height - barH, this.width, barH);
    const fillW = Math.round(this.width * clamp01(state.globalT));
    if (fillW > 0) {
      ctx.fillStyle = p.progressFill;
      ctx.fillRect(0, this.height - barH, fillW, barH);
    }
  }

  private drawFretNumbers(
    ctx: CanvasRenderingContext2D,
    camFret: number,
    activeMin: number,
    activeMax: number,
    cosT: number,
    sinT: number,
  ): void {
    const p = this.palette;
    const s = this.neckScale;
    const labelYLocal = this.geom.boardBottom + 50 * s;

    ctx.save();
    ctx.font = `600 ${Math.round(29 * s)}px ${MONO_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let fret = 1; fret <= this.geom.numFrets; fret++) {
      const [sx, sy] = this.neckToScreen(fret - 0.5, labelYLocal, camFret, cosT, sinT);
      if (sx < -50 * s || sx > this.width + 50 * s || sy < -50 * s || sy > this.height + 50 * s) {
        continue;
      }
      const inChord = fret >= activeMin - 0.45 && fret <= activeMax + 0.45;
      ctx.fillStyle = inChord ? p.fretNumActive : p.fretNumMuted;
      ctx.fillText(String(fret), sx, sy);
    }
    ctx.restore();
  }

  private getMostRecentPluckedVoice(
    state: StepState,
    currV: Voicing,
    perf?: FramePerformanceContext,
  ): number | null {
    const isSeqAnimated =
      Boolean(perf?.animateArpeggio) && (perf?.pattern === 'arpeggio' || Boolean(currV.isScaleBox));
    if (!perf?.events || !isSeqAnimated) {
      return null;
    }
    const targetStep = state.inTransition ? state.prevIndex : state.stepIndex;
    let bestVoice: number | null = null;
    let bestTime = -1;
    for (const ev of perf.events) {
      if (
        ev.kind === 'pluck' &&
        ev.stepIndex === targetStep &&
        ev.voiceIndex !== undefined &&
        state.currentTime + 0.012 >= ev.timeSec &&
        ev.timeSec >= bestTime
      ) {
        bestTime = ev.timeSec;
        bestVoice = ev.voiceIndex;
      }
    }
    return bestVoice;
  }

  /**
   * Pair voices between prevV and currV along matching guitar strings so
   * variable-string CAGED chords and multi-note scale boxes glide smoothly.
   */
  private pairVoicesByString(
    prevV: Voicing,
    currV: Voicing,
  ): {
    pairs: { stringIdx: number; prevIdx: number; currIdx: number }[];
    entering: { stringIdx: number; currIdx: number }[];
    exiting: { stringIdx: number; prevIdx: number }[];
  } {
    const prevByStr: number[][] = Array.from({ length: this.geom.numStrings }, () => []);
    const currByStr: number[][] = Array.from({ length: this.geom.numStrings }, () => []);

    for (let i = 0; i < prevV.strings.length; i++) {
      prevByStr[prevV.strings[i]]?.push(i);
    }
    for (let i = 0; i < currV.strings.length; i++) {
      currByStr[currV.strings[i]]?.push(i);
    }

    const pairs: { stringIdx: number; prevIdx: number; currIdx: number }[] = [];
    const entering: { stringIdx: number; currIdx: number }[] = [];
    const exiting: { stringIdx: number; prevIdx: number }[] = [];

    for (let sIdx = 0; sIdx < this.geom.numStrings; sIdx++) {
      const pList = prevByStr[sIdx];
      const cList = currByStr[sIdx];
      const shared = Math.min(pList.length, cList.length);
      for (let k = 0; k < shared; k++) {
        pairs.push({ stringIdx: sIdx, prevIdx: pList[k], currIdx: cList[k] });
      }
      for (let k = shared; k < cList.length; k++) {
        entering.push({ stringIdx: sIdx, currIdx: cList[k] });
      }
      for (let k = shared; k < pList.length; k++) {
        exiting.push({ stringIdx: sIdx, prevIdx: pList[k] });
      }
    }

    return { pairs, entering, exiting };
  }

  private drawVoiceLeadingTrails(
    ctx: CanvasRenderingContext2D,
    prevV: Voicing,
    currV: Voicing,
    state: StepState,
    camFret: number,
    cosT: number,
    sinT: number,
    perf?: FramePerformanceContext,
  ): void {
    if (state.stepIndex === state.prevIndex) return;
    if (!state.inTransition && (!perf?.animateArpeggio || state.holdT >= 0.5)) return;

    const s = this.neckScale;
    const isBox = Boolean(currV.isScaleBox || prevV.isScaleBox);
    const baseR = (isBox ? 24 : 30) * s;
    const isNoir = this.style.theme === 'noir';
    const rgb = isNoir ? '255, 255, 255' : '9, 9, 11';

    // Full presence while gliding, smooth architectural fade-out after arrival
    const trailFade = state.inTransition
      ? 1
      : clamp01(1 - state.holdT / 0.5);
    if (trailFade <= 0.01) return;

    const t = state.easedT;
    const { pairs } = this.pairVoicesByString(prevV, currV);
    const showDeltaLabels = !isBox && pairs.length <= 6;

    ctx.save();
    for (const pair of pairs) {
      const yLocal = stringY(this.geom, pair.stringIdx);
      const pFret = prevV.frets[pair.prevIdx];
      const cFret = currV.frets[pair.currIdx];
      const pPos = pFret === 0 ? -0.35 : pFret - 0.5;
      const cPos = cFret === 0 ? -0.35 : cFret - 0.5;
      const curPos = lerp(pPos, cPos, t);

      const [px, py] = this.neckToScreen(pPos, yLocal, camFret, cosT, sinT);
      const [cx, cy] = this.neckToScreen(curPos, yLocal, camFret, cosT, sinT);
      const [dx, dy] = this.neckToScreen(cPos, yLocal, camFret, cosT, sinT);

      // Common tone anchor (finger stays on the exact same fret)
      if (pFret === cFret) {
        ctx.save();
        ctx.strokeStyle = `rgba(${rgb}, ${(0.44 * trailFade).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, 2 * s);
        ctx.setLineDash([4 * s, 4 * s]);
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + 9 * s, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      // Delicate dashed destination preview guide while in motion
      if (state.inTransition && t < 0.92) {
        ctx.save();
        ctx.strokeStyle = `rgba(${rgb}, ${((isBox ? 0.14 : 0.22) * (1 - t * 0.65)).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, (isBox ? 1.4 : 1.8) * s);
        ctx.setLineDash([6 * s, 6 * s]);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(dx, dy);
        ctx.stroke();
        ctx.restore();
      }

      // Luminous tapered motion trail behind the sliding dot
      const grad = ctx.createLinearGradient(px, py, cx, cy);
      const peakAlpha = isBox ? 0.36 : 0.68;
      grad.addColorStop(0, `rgba(${rgb}, ${(0.03 * trailFade).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(${rgb}, ${(peakAlpha * 0.5 * trailFade).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, ${(peakAlpha * trailFade).toFixed(3)})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.5, (isBox ? 3.5 : 5.5) * s);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Subtle origin pin dot at the departure fret
      if (!isBox) {
        ctx.fillStyle = `rgba(${rgb}, ${(0.38 * trailFade).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, 4 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Upright semitone delta label (e.g. +2, -1) near midpoint while sliding
      const delta = cFret - pFret;
      if (showDeltaLabels && Math.abs(delta) > 0 && Math.abs(delta) <= 12) {
        const midX = (px + cx) * 0.5;
        const midY = (py + cy) * 0.5 - 16 * s;
        ctx.font = `600 ${Math.round(16 * s)}px ${MONO_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = `rgba(${rgb}, ${(0.62 * trailFade).toFixed(3)})`;
        ctx.fillText(delta > 0 ? `+${delta}` : `${delta}`, midX, midY);
      }
    }
    ctx.restore();
  }

  private drawActiveNotes(
    ctx: CanvasRenderingContext2D,
    prevV: Voicing,
    currV: Voicing,
    state: StepState,
    camFret: number,
    cosT: number,
    sinT: number,
    perf?: FramePerformanceContext,
  ): void {
    const p = this.palette;
    const s = this.neckScale;
    const isBox = Boolean(currV.isScaleBox);
    const baseR = (isBox ? 24 : 30) * s;
    const baseFont = isBox ? 22 : 28;
    const isNoir = this.style.theme === 'noir';
    const rgb = isNoir ? '255, 255, 255' : '9, 9, 11';

    const performanceEvents = perf?.events;
    const isSeqAnimated =
      Boolean(perf?.animateArpeggio) && (perf?.pattern === 'arpeggio' || isBox);

    // Track per-voice pluck timing within the currently sounding step
    const soundingStep = state.inTransition ? state.prevIndex : state.stepIndex;
    const soundingV = state.inTransition ? prevV : currV;
    const voicePlucked = new Array<boolean>(soundingV.strings.length).fill(false);
    const voiceFreshAge = new Array<number | null>(soundingV.strings.length).fill(null);
    let stepHasAnyPluckEvent = false;

    if (performanceEvents && performanceEvents.length > 0) {
      for (const ev of performanceEvents) {
        if (ev.kind !== 'pluck' || ev.stepIndex !== soundingStep || ev.voiceIndex === undefined) {
          continue;
        }
        stepHasAnyPluckEvent = true;
        const dt = state.currentTime - ev.timeSec;
        if (dt >= -0.012) {
          const clampedDt = Math.max(0, dt);
          const vIdx = ev.voiceIndex;
          if (vIdx >= 0 && vIdx < soundingV.strings.length) {
            voicePlucked[vIdx] = true;
            const prevAge = voiceFreshAge[vIdx];
            if (prevAge === null || clampedDt < prevAge) {
              voiceFreshAge[vIdx] = clampedDt;
            }
          }
        }
      }
    }

    const t = state.easedT;
    const { pairs, entering, exiting } = this.pairVoicesByString(prevV, currV);

    // Map currIdx & prevIdx -> interpolated fretPos for pulse rings & shimmer
    const currFretPos = new Array<number>(currV.strings.length);
    for (let i = 0; i < currV.strings.length; i++) {
      currFretPos[i] = currV.frets[i] === 0 ? -0.35 : currV.frets[i] - 0.5;
    }
    const prevFretPos = new Array<number>(prevV.strings.length);
    for (let i = 0; i < prevV.strings.length; i++) {
      prevFretPos[i] = prevV.frets[i] === 0 ? -0.35 : prevV.frets[i] - 0.5;
    }
    for (const pair of pairs) {
      const pPos = prevV.frets[pair.prevIdx] === 0 ? -0.35 : prevV.frets[pair.prevIdx] - 0.5;
      const cPos = currV.frets[pair.currIdx] === 0 ? -0.35 : currV.frets[pair.currIdx] - 0.5;
      const interp = lerp(pPos, cPos, t);
      currFretPos[pair.currIdx] = interp;
      prevFretPos[pair.prevIdx] = interp;
    }
    const soundingFretPos = state.inTransition ? prevFretPos : currFretPos;

    // 1. Plucked String Shimmer (illuminates active string briefly when plucked in Arpeggio or Scale Box)
    if (isSeqAnimated && stepHasAnyPluckEvent) {
      const shimmerWin = isBox ? 0.2 : 0.28;
      ctx.save();
      for (let vIdx = 0; vIdx < soundingV.strings.length; vIdx++) {
        const age = voiceFreshAge[vIdx];
        if (age === null || age > shimmerWin) continue;
        const intensity = 1 - age / shimmerWin;
        const sIdx = soundingV.strings[vIdx];
        const yLocal = stringY(this.geom, sIdx);
        const cPos = soundingFretPos[vIdx];
        const [xA, yA] = this.neckToScreen(Math.max(-0.5, cPos - 4.0), yLocal, camFret, cosT, sinT);
        const [xB, yB] = this.neckToScreen(Math.min(this.geom.numFrets + 0.3, cPos + 4.0), yLocal, camFret, cosT, sinT);

        const grad = ctx.createLinearGradient(xA, yA, xB, yB);
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(0.5, `rgba(${rgb}, ${(0.72 * intensity).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(2, 4.2 * s);
        ctx.beginPath();
        ctx.moveTo(xA, yA);
        ctx.lineTo(xB, yB);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Synchronized per-voice pluck pulse rings
    if (performanceEvents && performanceEvents.length > 0) {
      const pulseWindow = isBox ? 0.24 : 0.3;
      ctx.save();
      ctx.lineWidth = Math.max(1.4, (isBox ? 2.2 : 2.8) * s);

      for (const ev of performanceEvents) {
        if (ev.kind !== 'pluck' || ev.stepIndex !== soundingStep || ev.voiceIndex === undefined) {
          continue;
        }
        const dt = state.currentTime - ev.timeSec;
        if (dt < -0.012 || dt > pulseWindow) continue;
        const clampedDt = Math.max(0, dt);

        const vIdx = ev.voiceIndex;
        if (vIdx < 0 || vIdx >= soundingV.strings.length) continue;

        const prog = clampedDt / pulseWindow;
        const ringR = baseR + prog * (ev.accent || isSeqAnimated ? (isBox ? 24 : 34) : 24) * s;
        const alpha = (1 - prog) * (ev.accent || isSeqAnimated ? 0.7 : 0.48);

        const [sx, sy] = this.neckToScreen(
          soundingFretPos[vIdx],
          stringY(this.geom, soundingV.strings[vIdx]),
          camFret,
          cosT,
          sinT,
        );

        ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (!state.inTransition && state.holdT < 0.36) {
      const prog = state.holdT / 0.36;
      const ringR = baseR + prog * 28 * s;
      const alpha = (1 - prog) * 0.55;
      ctx.save();
      ctx.lineWidth = Math.max(1.5, 2.5 * s);
      ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      for (let i = 0; i < currV.strings.length; i++) {
        const [sx, sy] = this.neckToScreen(
          currFretPos[i],
          stringY(this.geom, currV.strings[i]),
          camFret,
          cosT,
          sinT,
        );
        ctx.beginPath();
        ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Departing ghost outlines during transition (for fixed/chord walks)
    if (state.inTransition && state.easedT < 0.72 && !isBox) {
      const ghostAlpha = (1 - state.easedT / 0.72) * 0.35;
      ctx.save();
      ctx.lineWidth = Math.max(1.5, 2 * s);
      ctx.strokeStyle = `rgba(${rgb}, ${ghostAlpha.toFixed(3)})`;
      for (let i = 0; i < prevV.strings.length; i++) {
        const fVal = prevV.frets[i];
        const fPos = fVal === 0 ? -0.35 : fVal - 0.5;
        const [sx, sy] = this.neckToScreen(fPos, stringY(this.geom, prevV.strings[i]), camFret, cosT, sinT);
        ctx.beginPath();
        ctx.arc(sx, sy, baseR * 0.88, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Helper to draw one note dot at screen coordinates
    const drawDot = (
      sx: number,
      sy: number,
      role: string,
      noteName: string,
      alpha: number,
      freshAge: number | null,
    ) => {
      if (alpha <= 0.01) return;
      const isRoot = role === 'R';
      const label = this.style.labelMode === 'roles' ? role : noteName;
      const popWin = isBox ? 0.18 : 0.24;
      const isJustPlucked = freshAge !== null && freshAge < popWin;
      const popBoost = isJustPlucked ? 1 + (isBox ? 0.18 : 0.16) * (1 - freshAge / popWin) : 1;
      const dotR = baseR * popBoost;

      ctx.save();
      ctx.globalAlpha = alpha;

      // Illuminated spotlight halo on freshly picked arpeggio / scale note
      if (isJustPlucked && isSeqAnimated) {
        const haloIntensity = 1 - freshAge / popWin;
        ctx.beginPath();
        ctx.arc(sx, sy, dotR + (isBox ? 7 : 8) * s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${(0.24 * haloIntensity).toFixed(3)})`;
        ctx.fill();
      }

      // Subtle architectural drop shadow
      ctx.save();
      ctx.shadowColor = isNoir ? 'rgba(0, 0, 0, 0.72)' : 'rgba(9, 9, 11, 0.22)';
      ctx.shadowBlur = 12 * s;
      ctx.shadowOffsetY = 3 * s;

      ctx.beginPath();
      ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = isRoot ? p.rootFill : p.toneFill;
      ctx.fill();
      ctx.restore();

      // Crisp border stroke
      ctx.beginPath();
      ctx.arc(sx, sy, dotR, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1.8, (isRoot ? 2.4 : 3.0) * s);
      ctx.strokeStyle = isRoot ? p.rootStroke : p.toneStroke;
      ctx.stroke();

      // Label inside dot
      const fontAdj = label.length >= 3 ? 0.82 : 1;
      ctx.font = `700 ${Math.round(baseFont * fontAdj * s * popBoost)}px ${DISPLAY_FONT}`;
      ctx.fillStyle = isRoot ? p.rootText : p.toneText;
      ctx.fillText(label, sx, sy + 0.8 * s);

      ctx.restore();
    };

    const computeSeqAlpha = (currIdx: number): number => {
      if (!isSeqAnimated || !stepHasAnyPluckEvent || state.inTransition) return 1;
      const age = voiceFreshAge[currIdx];
      const popWin = isBox ? 0.18 : 0.24;
      if (age !== null && age < popWin) return 1;
      if (voicePlucked[currIdx]) return 0.92;
      return isBox ? 0.34 : 0.4;
    };

    // 4. Draw exiting (fading out), gliding paired, and entering (fading in) dots
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (state.inTransition) {
      const exitAlpha = clamp01(1 - t * 1.45);
      if (exitAlpha > 0.01) {
        for (const ex of exiting) {
          const fVal = prevV.frets[ex.prevIdx];
          const fPos = fVal === 0 ? -0.35 : fVal - 0.5;
          const [sx, sy] = this.neckToScreen(fPos, stringY(this.geom, ex.stringIdx), camFret, cosT, sinT);
          drawDot(sx, sy, prevV.roles[ex.prevIdx], prevV.noteNames[ex.prevIdx], exitAlpha, null);
        }
      }
    }

    for (const pair of pairs) {
      const [sx, sy] = this.neckToScreen(
        currFretPos[pair.currIdx],
        stringY(this.geom, pair.stringIdx),
        camFret,
        cosT,
        sinT,
      );
      const useCurr = !state.inTransition || t >= 0.5;
      const role = useCurr ? currV.roles[pair.currIdx] : prevV.roles[pair.prevIdx];
      const noteName = useCurr ? currV.noteNames[pair.currIdx] : prevV.noteNames[pair.prevIdx];
      const dotFreshAge = state.inTransition
        ? (voiceFreshAge[pair.prevIdx] ?? null)
        : (voiceFreshAge[pair.currIdx] ?? null);
      drawDot(sx, sy, role, noteName, computeSeqAlpha(pair.currIdx), dotFreshAge);
    }

    const enterAlpha = state.inTransition ? clamp01((t - 0.15) / 0.85) : 1;
    for (const ent of entering) {
      const [sx, sy] = this.neckToScreen(
        currFretPos[ent.currIdx],
        stringY(this.geom, ent.stringIdx),
        camFret,
        cosT,
        sinT,
      );
      drawDot(
        sx,
        sy,
        currV.roles[ent.currIdx],
        currV.noteNames[ent.currIdx],
        enterAlpha * computeSeqAlpha(ent.currIdx),
        state.inTransition ? null : (voiceFreshAge[ent.currIdx] ?? null),
      );
    }

    ctx.restore();
  }

  private drawHeaderWithCrossfade(ctx: CanvasRenderingContext2D, state: StepState): void {
    const s = this.scale;
    const slidePx = 18 * s;

    if (!state.inTransition) {
      this.drawHeader(ctx, this.walk.steps[state.stepIndex], state.stepIndex, 1, 0);
      return;
    }

    const t = state.easedT;
    const outAlpha = clamp01(1 - t * 1.45);
    const inAlpha = clamp01((t - 0.25) / 0.75);

    if (outAlpha > 0.01) {
      this.drawHeader(ctx, this.walk.steps[state.prevIndex], state.prevIndex, outAlpha, -slidePx * t);
    }
    if (inAlpha > 0.01) {
      this.drawHeader(
        ctx,
        this.walk.steps[state.stepIndex],
        state.stepIndex,
        inAlpha,
        slidePx * (1 - t),
      );
    }
  }

  private drawHeader(
    ctx: CanvasRenderingContext2D,
    voicing: Voicing,
    stepIdx: number,
    alpha: number,
    offsetY: number,
  ): void {
    const p = this.palette;
    const s = this.scale;
    const alignLeft = this.isLandscape;
    const anchorX = alignLeft ? 64 * s : this.width - 68 * s;
    const yTop = (alignLeft ? 54 : 104) * s + offsetY;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = alignLeft ? 'left' : 'right';
    ctx.textBaseline = 'top';

    // Primary Display Chord Title (per-step chord name for diatonic & progression walks)
    const displayChord = voicing.chordName ?? this.walk.chordName;
    const titleSize = displayChord.length >= 12 ? 68 : displayChord.length >= 7 ? 88 : 108;
    ctx.font = `700 ${Math.round(titleSize * s)}px ${DISPLAY_FONT}`;
    ctx.fillStyle = p.textPrimary;
    ctx.fillText(displayChord, anchorX, yTop);

    // Shape / Roman Degree Subtitle
    const shapeY = yTop + (displayChord.length >= 12 ? 98 : 122) * s;
    ctx.font = `600 ${Math.round(36 * s)}px ${DISPLAY_FONT}`;
    ctx.fillStyle = p.textSecondary;
    ctx.fillText(voicing.shapeLabel, anchorX, shapeY);

    // Clean Hairline Horizontal Accent Bar
    const shapeWidth = ctx.measureText(voicing.shapeLabel).width;
    const barY = shapeY + 56 * s;
    const barW = Math.max(110 * s, Math.min(340 * s, shapeWidth));
    ctx.fillStyle = p.ruleColor;
    ctx.fillRect(alignLeft ? anchorX : anchorX - barW, barY, barW, Math.max(2, 3 * s));

    // Clean Unboxed Metadata Line
    const uniqueRoles = Array.from(new Set(voicing.roles)).join('–');
    const metaText =
      this.walk.category === 'diatonic' || this.walk.category === 'progression'
        ? `${this.walk.chordName}  ·  ${this.walk.voicingLabel}  ·  ${this.walk.groupDisplay}`
        : this.walk.category === 'caged'
          ? `${this.walk.voicingLabel}  ·  ${uniqueRoles}`
          : `${this.walk.voicingLabel}  ·  ${this.walk.groupDisplay}  ·  ${voicing.roles.join('–')}`;
    const metaY = barY + 22 * s;
    ctx.font = `500 ${Math.round(23 * s)}px ${MONO_FONT}`;
    ctx.fillStyle = p.textMuted;
    ctx.fillText(metaText, anchorX, metaY);

    // Minimalist Step Indicator Dots
    const dotsY = metaY + 50 * s;
    const n = this.walk.steps.length;
    const gap = 22 * s;
    const rActive = 6.5 * s;
    const rIdle = 4.5 * s;
    const startX = alignLeft ? anchorX + rActive : anchorX - (n - 1) * gap - rActive;

    for (let i = 0; i < n; i++) {
      const cx = startX + i * gap;
      ctx.beginPath();
      if (i === stepIdx) {
        ctx.arc(cx, dotsY, rActive, 0, Math.PI * 2);
        ctx.fillStyle = p.textPrimary;
      } else if (i < stepIdx) {
        ctx.arc(cx, dotsY, rIdle, 0, Math.PI * 2);
        ctx.fillStyle = p.dotVisited;
      } else {
        ctx.arc(cx, dotsY, rIdle, 0, Math.PI * 2);
        ctx.fillStyle = p.dotIdle;
      }
      ctx.fill();
    }

    ctx.restore();
  }

  private drawChordCardWithCrossfade(
    ctx: CanvasRenderingContext2D,
    state: StepState,
    activePluckVoice: number | null,
  ): void {
    const s = this.scale;
    const slidePx = 14 * s;

    if (!state.inTransition) {
      this.drawChordCard(ctx, this.walk.steps[state.stepIndex], 1, 0, activePluckVoice);
      return;
    }

    const t = state.easedT;
    const outAlpha = clamp01(1 - t * 1.45);
    const inAlpha = clamp01((t - 0.25) / 0.75);

    if (outAlpha > 0.01) {
      this.drawChordCard(ctx, this.walk.steps[state.prevIndex], outAlpha, -slidePx * t, null);
    }
    if (inAlpha > 0.01) {
      this.drawChordCard(ctx, this.walk.steps[state.stepIndex], inAlpha, slidePx * (1 - t), activePluckVoice);
    }
  }

  private drawChordCard(
    ctx: CanvasRenderingContext2D,
    voicing: Voicing,
    alpha: number,
    offsetY: number,
    activePluckVoice: number | null = null,
  ): void {
    const p = this.palette;
    const s = this.isLandscape ? this.scale * 0.85 : this.scale;
    const cardW = 420 * s;
    const cardH = 414 * s;
    const x0 = this.isLandscape ? this.width - cardW - 52 * s : 58 * s;
    const y0 = this.height - cardH - (this.isLandscape ? 46 : 58) * s + offsetY;
    const radius = 16 * s;
    const padX = 30 * s;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Card surface + 1px hairline border
    drawRoundedRect(ctx, x0, y0, cardW, cardH, radius);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.lineWidth = Math.max(1, 2 * s);
    ctx.strokeStyle = p.cardBorder;
    ctx.stroke();

    // Card header row
    const cardChord = voicing.chordName ?? this.walk.chordName;
    const cardTitlePx = cardChord.length >= 12 ? 22 : cardChord.length >= 7 ? 27 : 33;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(cardTitlePx * s)}px ${DISPLAY_FONT}`;
    ctx.fillStyle = p.textPrimary;
    ctx.fillText(cardChord, x0 + padX, y0 + (cardChord.length >= 12 ? 27 : 22) * s);

    const shapeShort = voicing.roman
      ? voicing.shapeLabel.includes('Octave Up')
        ? `${voicing.roman} · 8va`
        : voicing.roman
      : voicing.shapeLabel
          .replace(' — Octave Up', ' · 8va')
          .replace('Position', 'Pos')
          .replace('Inversion', 'Inv');
    ctx.textAlign = 'right';
    ctx.font = `500 ${Math.round(21 * s)}px ${MONO_FONT}`;
    ctx.fillStyle = p.textMuted;
    ctx.fillText(shapeShort, x0 + cardW - padX, y0 + 29 * s);

    // Hairline divider
    const divY = y0 + 72 * s;
    ctx.beginPath();
    ctx.moveTo(x0 + padX, divY);
    ctx.lineTo(x0 + cardW - padX, divY);
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.strokeStyle = p.cardDivider;
    ctx.stroke();

    // 5-to-6-fret x 6-string chord / box grid
    const isBox = Boolean(voicing.isScaleBox);
    const numRows = isBox ? Math.max(5, Math.min(6, voicing.span + 1)) : 5;
    const numStr = this.walk.tuning.numStrings;
    const fullFrets = voicing.fullStringFrets;
    const nzFrets = voicing.frets.filter((f) => f > 0);
    const baseFret = nzFrets.length === 0 || Math.max(...nzFrets) <= numRows ? 1 : Math.min(...nzFrets);

    const gridLeft = x0 + 96 * s;
    const gridRight = x0 + cardW - 48 * s;
    const gridTop = y0 + 122 * s;
    const gridBottom = y0 + 322 * s;
    const sxStep = (gridRight - gridLeft) / (numStr - 1);
    const syStep = (gridBottom - gridTop) / numRows;

    // Horizontal fret lines
    for (let r = 0; r <= numRows; r++) {
      const y = gridTop + r * syStep;
      const isNut = r === 0 && baseFret === 1;
      ctx.beginPath();
      ctx.moveTo(gridLeft, y);
      ctx.lineTo(gridRight, y);
      ctx.lineWidth = Math.max(1, (isNut ? 6 : 1.8) * s);
      ctx.strokeStyle = isNut ? p.gridNut : p.gridFret;
      ctx.stroke();
    }

    // Vertical string lines
    for (let sIdx = 0; sIdx < numStr; sIdx++) {
      const x = gridLeft + sIdx * sxStep;
      ctx.beginPath();
      ctx.moveTo(x, gridTop);
      ctx.lineTo(x, gridBottom);
      ctx.lineWidth = Math.max(1, (3 - sIdx * 0.3) * s);
      ctx.strokeStyle = p.gridString;
      ctx.stroke();
    }

    // Base fret label (e.g. 3fr)
    if (baseFret > 1) {
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${Math.round(22 * s)}px ${MONO_FONT}`;
      ctx.fillStyle = p.textSecondary;
      ctx.fillText(`${baseFret}fr`, gridLeft - 18 * s, gridTop + syStep * 0.5);
    }

    // Muted 'x' and open 'o' symbols above nut
    const symY = gridTop - 24 * s;
    const xr = 7 * s;
    for (let sIdx = 0; sIdx < numStr; sIdx++) {
      const fVal = fullFrets[sIdx];
      const cx = gridLeft + sIdx * sxStep;
      ctx.lineWidth = Math.max(1.2, 2 * s);
      if (fVal === null) {
        ctx.strokeStyle = p.textMuted;
        ctx.beginPath();
        ctx.moveTo(cx - xr, symY - xr);
        ctx.lineTo(cx + xr, symY + xr);
        ctx.moveTo(cx - xr, symY + xr);
        ctx.lineTo(cx + xr, symY - xr);
        ctx.stroke();
      } else if (fVal === 0) {
        ctx.strokeStyle = p.textPrimary;
        ctx.beginPath();
        ctx.arc(cx, symY, xr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Chord / box dots on the diagram
    const dotR = (isBox ? 13.5 : 17.5) * s;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round((isBox ? 14 : 18) * s)}px ${DISPLAY_FONT}`;

    for (let i = 0; i < voicing.strings.length; i++) {
      const sIdx = voicing.strings[i];
      const fVal = voicing.frets[i];
      if (fVal <= 0) continue;
      const rowOffset = fVal - baseFret + 0.5;
      if (rowOffset < 0 || rowOffset > numRows) continue;

      const cx = gridLeft + sIdx * sxStep;
      const cy = gridTop + rowOffset * syStep;
      const isRoot = voicing.roles[i] === 'R';
      const isSpotlight = activePluckVoice === i;
      const label = this.style.labelMode === 'roles' ? voicing.roles[i] : voicing.noteNames[i];

      if (isSpotlight) {
        ctx.beginPath();
        ctx.arc(cx, cy, dotR + 5.5 * s, 0, Math.PI * 2);
        ctx.lineWidth = Math.max(1.2, 2 * s);
        ctx.strokeStyle = p.textPrimary;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
      ctx.fillStyle = isRoot ? p.rootFill : p.toneFill;
      ctx.fill();
      ctx.lineWidth = Math.max(1.4, (isBox ? 2 : 2.4) * s);
      ctx.strokeStyle = isRoot ? p.rootStroke : p.toneStroke;
      ctx.stroke();

      ctx.fillStyle = isRoot ? p.rootText : p.toneText;
      ctx.fillText(label, cx, cy + 0.6 * s);
    }

    // Footer: Tab string & unique note names
    const uniqueNotes = Array.from(new Set(voicing.noteNames));
    const notesStr = uniqueNotes.slice(0, 7).join('–');
    const footerY = y0 + 354 * s;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `500 ${Math.round((isBox ? 19 : 23) * s)}px ${MONO_FONT}`;
    ctx.fillStyle = p.textPrimary;
    ctx.fillText(voicing.tabString, x0 + padX, footerY + (isBox ? 2 : 0) * s);

    ctx.textAlign = 'right';
    ctx.font = `500 ${Math.round((uniqueNotes.length > 5 ? 17 : 21) * s)}px ${MONO_FONT}`;
    ctx.fillStyle = p.textMuted;
    ctx.fillText(notesStr, x0 + cardW - padX, footerY + (uniqueNotes.length > 5 ? 3 : 1) * s);

    ctx.restore();
  }
}

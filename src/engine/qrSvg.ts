/**
 * Pure TypeScript, zero-dependency ISO/IEC 18004 QR Code encoder (Byte mode, EC Level M, Versions 1–10).
 * Generates mathematically valid, real scannable SVG path data completely offline.
 */

interface QrVersionSpec {
  version: number;
  size: number;
  totalCodewords: number;
  ecPerBlock: number;
  g1Blocks: number;
  g1Data: number;
  g2Blocks: number;
  g2Data: number;
  alignment: number[];
  remainderBits: number;
  maxBytes: number;
}

const VERSION_SPECS_M: QrVersionSpec[] = [
  { version: 1, size: 21, totalCodewords: 26, ecPerBlock: 10, g1Blocks: 1, g1Data: 16, g2Blocks: 0, g2Data: 0, alignment: [], remainderBits: 0, maxBytes: 14 },
  { version: 2, size: 25, totalCodewords: 44, ecPerBlock: 16, g1Blocks: 1, g1Data: 28, g2Blocks: 0, g2Data: 0, alignment: [6, 18], remainderBits: 7, maxBytes: 26 },
  { version: 3, size: 29, totalCodewords: 70, ecPerBlock: 26, g1Blocks: 1, g1Data: 44, g2Blocks: 0, g2Data: 0, alignment: [6, 22], remainderBits: 7, maxBytes: 42 },
  { version: 4, size: 33, totalCodewords: 100, ecPerBlock: 18, g1Blocks: 2, g1Data: 32, g2Blocks: 0, g2Data: 0, alignment: [6, 26], remainderBits: 7, maxBytes: 62 },
  { version: 5, size: 37, totalCodewords: 134, ecPerBlock: 24, g1Blocks: 2, g1Data: 43, g2Blocks: 0, g2Data: 0, alignment: [6, 30], remainderBits: 7, maxBytes: 84 },
  { version: 6, size: 41, totalCodewords: 172, ecPerBlock: 16, g1Blocks: 4, g1Data: 27, g2Blocks: 0, g2Data: 0, alignment: [6, 34], remainderBits: 7, maxBytes: 106 },
  { version: 7, size: 45, totalCodewords: 196, ecPerBlock: 18, g1Blocks: 4, g1Data: 31, g2Blocks: 0, g2Data: 0, alignment: [6, 22, 38], remainderBits: 0, maxBytes: 122 },
  { version: 8, size: 49, totalCodewords: 242, ecPerBlock: 22, g1Blocks: 2, g1Data: 38, g2Blocks: 2, g2Data: 39, alignment: [6, 24, 42], remainderBits: 0, maxBytes: 152 },
  { version: 9, size: 53, totalCodewords: 292, ecPerBlock: 22, g1Blocks: 3, g1Data: 36, g2Blocks: 2, g2Data: 37, alignment: [6, 26, 46], remainderBits: 0, maxBytes: 180 },
  { version: 10, size: 57, totalCodewords: 346, ecPerBlock: 26, g1Blocks: 4, g1Data: 43, g2Blocks: 1, g2Data: 44, alignment: [6, 28, 50], remainderBits: 0, maxBytes: 213 },
];

// GF(256) exp & log tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const factor = [1, GF_EXP[i]];
    const next = new Array<number>(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      for (let k = 0; k < factor.length; k++) {
        next[j + k] ^= gfMul(poly[j], factor[k]);
      }
    }
    poly = next;
  }
  return poly;
}

function rsComputeEc(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ res[0];
    res.shift();
    res.push(0);
    if (factor !== 0) {
      for (let i = 0; i < ecLen; i++) {
        res[i] ^= gfMul(gen[i + 1], factor);
      }
    }
  }
  return res;
}

function appendBits(bits: number[], value: number, length: number): void {
  for (let i = length - 1; i >= 0; i--) {
    bits.push((value >>> i) & 1);
  }
}

function encodeDataCodewords(bytes: Uint8Array, spec: QrVersionSpec): number[] {
  const totalData = spec.g1Blocks * spec.g1Data + spec.g2Blocks * spec.g2Data;
  const bits: number[] = [];

  // Mode indicator: Byte (0100)
  appendBits(bits, 0b0100, 4);

  // Character count indicator (8 bits for V1-V9, 16 bits for V10+)
  const ccBits = spec.version <= 9 ? 8 : 16;
  appendBits(bits, bytes.length, ccBits);

  for (let i = 0; i < bytes.length; i++) {
    appendBits(bits, bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const maxBits = totalData * 8;
  const terminator = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < terminator; i++) bits.push(0);

  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }

  // Pad codewords alternating 0xEC, 0x11
  const padBytes = [0xec, 0x11];
  let pIdx = 0;
  while (codewords.length < totalData) {
    codewords.push(padBytes[pIdx % 2]);
    pIdx++;
  }

  return codewords;
}

function interleaveWithEc(dataCodewords: number[], spec: QrVersionSpec): number[] {
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;

  for (let i = 0; i < spec.g1Blocks; i++) {
    const block = dataCodewords.slice(offset, offset + spec.g1Data);
    offset += spec.g1Data;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeEc(block, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i++) {
    const block = dataCodewords.slice(offset, offset + spec.g2Data);
    offset += spec.g2Data;
    dataBlocks.push(block);
    ecBlocks.push(rsComputeEc(block, spec.ecPerBlock));
  }

  const out: number[] = [];
  const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) out.push(block[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const block of ecBlocks) {
      out.push(block[i]);
    }
  }
  return out;
}

function computeFormatBits(ecLevelBits: number, mask: number): number {
  const data = (ecLevelBits << 3) | mask;
  let rem = data << 10;
  const poly = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  const poly = 0x1f25;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function computePenalty(matrix: Uint8Array[], size: number): number {
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in row or col
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (matrix[r][c] === matrix[r][c - 1]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (matrix[r][c] === matrix[r - 1][c]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = matrix[r][c];
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: finder-like pattern
  const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size - 11; c++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (matrix[r][c + k] !== p1[k]) m1 = false;
        if (matrix[r][c + k] !== p2[k]) m2 = false;
      }
      if (m1 || m2) penalty += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    for (let r = 0; r <= size - 11; r++) {
      let m1 = true;
      let m2 = true;
      for (let k = 0; k < 11; k++) {
        if (matrix[r + k][c] !== p1[k]) m1 = false;
        if (matrix[r + k][c] !== p2[k]) m2 = false;
      }
      if (m1 || m2) penalty += 40;
    }
  }

  // Rule 4: dark module ratio deviation from 50%
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) dark++;
    }
  }
  const pct = (dark * 100) / (size * size);
  const prev5 = Math.abs(Math.floor(pct / 5) * 5 - 50) / 5;
  const next5 = Math.abs(Math.ceil(pct / 5) * 5 - 50) / 5;
  penalty += Math.min(prev5, next5) * 10;

  return penalty;
}

function buildBaseMatrix(spec: QrVersionSpec): { modules: Uint8Array[]; isFunction: Uint8Array[] } {
  const size = spec.size;
  const modules = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunction = Array.from({ length: size }, () => new Uint8Array(size));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = dark ? 1 : 0;
    isFunction[r][c] = 1;
  };

  // Finder patterns + 1-module separator
  const drawFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFn(rr, cc, inOuter && (isBorder || isCenter));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns
  const align = spec.alignment;
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      // Skip corners overlapping finders
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) {
        continue;
      }
      const cr = align[i];
      const cc = align[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFn(cr + dr, cc + dc, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!isFunction[6][i]) setFn(6, i, i % 2 === 0);
    if (!isFunction[i][6]) setFn(i, 6, i % 2 === 0);
  }

  // Reserve format info areas
  for (let i = 0; i <= 8; i++) {
    if (!isFunction[8][i]) setFn(8, i, false);
    if (!isFunction[i][8]) setFn(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
  }
  for (let i = 0; i < 7; i++) {
    setFn(size - 1 - i, 8, false);
  }

  // Dark module
  setFn(size - 8, 8, true);

  // Version info for V7+
  if (spec.version >= 7) {
    const vBits = computeVersionBits(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, bit);
      setFn(b, a, bit);
    }
  }

  return { modules, isFunction };
}

function applyFormatInfo(modules: Uint8Array[], size: number, mask: number): void {
  // EC Level M indicator = 0b00
  const fmt = computeFormatBits(0b00, mask);
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >>> i) & 1) === 1 ? 1 : 0;

    // Vertical copy (left)
    if (i < 6) modules[i][8] = bit;
    else if (i < 8) modules[i + 1][8] = bit;
    else modules[size - 15 + i][8] = bit;

    // Horizontal copy (top-right / top-left)
    if (i < 8) modules[8][size - 1 - i] = bit;
    else if (i < 9) modules[8][15 - i] = bit;
    else modules[8][14 - i] = bit;
  }
}

export interface QrMatrixResult {
  size: number;
  modules: boolean[][];
  pathData: string;
}

/**
 * Generates a real, scannable QR code matrix and a compact SVG `<path d="..." />` string.
 * Falls back cleanly to a truncated URL if payload exceeds Version 10 M capacity (213 bytes).
 */
export function generateQrCode(text: string): QrMatrixResult {
  const encoder = new TextEncoder();
  let bytes = encoder.encode(text);
  if (bytes.length > VERSION_SPECS_M[VERSION_SPECS_M.length - 1].maxBytes) {
    bytes = bytes.slice(0, VERSION_SPECS_M[VERSION_SPECS_M.length - 1].maxBytes);
  }

  const spec =
    VERSION_SPECS_M.find((s) => bytes.length <= s.maxBytes) ??
    VERSION_SPECS_M[VERSION_SPECS_M.length - 1];

  const dataCodewords = encodeDataCodewords(bytes, spec);
  const finalCodewords = interleaveWithEc(dataCodewords, spec);

  const bitStream: number[] = [];
  for (const cw of finalCodewords) {
    appendBits(bitStream, cw, 8);
  }
  for (let i = 0; i < spec.remainderBits; i++) bitStream.push(0);

  const { modules: base, isFunction } = buildBaseMatrix(spec);
  const size = spec.size;

  // Place data bits in upward/downward zig-zag 2-column strips (skipping col 6)
  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = right - dc;
        if (isFunction[r][c]) continue;
        base[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
        bitIdx++;
      }
    }
    upward = !upward;
  }

  // Evaluate all 8 mask patterns and select the lowest penalty score
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestMatrix: Uint8Array[] = base;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunction[r][c] && maskBit(mask, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    applyFormatInfo(candidate, size, mask);
    const penalty = computePenalty(candidate, size);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestMatrix = candidate;
    }
  }

  // Re-ensure format info on bestMask (already applied above)
  void bestMask;

  // Build crisp merged horizontal-run SVG path for minimal DOM size and razor-sharp edges
  const parts: string[] = [];
  const boolMatrix: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const boolRow: boolean[] = [];
    let c = 0;
    while (c < size) {
      const isDark = bestMatrix[r][c] === 1;
      boolRow.push(isDark);
      if (isDark) {
        let end = c + 1;
        while (end < size && bestMatrix[r][end] === 1) {
          boolRow.push(true);
          end++;
        }
        parts.push(`M${c},${r}h${end - c}v1h-${end - c}z`);
        c = end;
      } else {
        c++;
      }
    }
    boolMatrix.push(boolRow);
  }

  return {
    size,
    modules: boolMatrix,
    pathData: parts.join(''),
  };
}

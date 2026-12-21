/**
 * Pure client-side export pipeline for Visual Fret-Path Infographic SVG posters.
 * Supports crisp 2x (2400x3200) PNG download and vector print-ready PDF via window.print().
 */

export function slugifySheetName(title: string, fallback = 'fret-path'): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || fallback;
}

/**
 * Reads the live SVG's logical viewBox dimensions so dynamically-sized posters
 * (Path Only vs Path + TAB vs Step Cards) always export at their exact aspect ratio.
 */
function readSvgViewBoxSize(svgEl: SVGSVGElement): { width: number; height: number } {
  const vb = svgEl.viewBox?.baseVal;
  if (vb && vb.width > 0 && vb.height > 0) {
    return { width: vb.width, height: vb.height };
  }
  const attr = svgEl.getAttribute('viewBox');
  if (attr) {
    const parts = attr.trim().split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
      return { width: parts[2], height: parts[3] };
    }
  }
  return { width: 1200, height: 1600 };
}

/**
 * Clones the poster SVG DOM node, strips any editor-only interactive overlays,
 * ensures explicit width/height/xmlns attributes, and returns serialized XML string.
 */
export function serializePosterSvg(svgEl: SVGSVGElement): string {
  const { width, height } = readSvgViewBoxSize(svgEl);
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll('[data-ui-only="true"]').forEach((node) => node.remove());
  // Belt-and-suspenders: ensure no active-box editor selection border leaks into exports
  clone.querySelectorAll('[data-box-frame="true"]').forEach((frame) => {
    const defaultStroke = frame.getAttribute('data-default-stroke');
    if (defaultStroke) {
      frame.setAttribute('stroke', defaultStroke);
      frame.setAttribute('stroke-width', '1.4');
    }
  });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.setAttribute('viewBox', `0 0 ${width} ${height}`);
  return new XMLSerializer().serializeToString(clone);
}

/**
 * Serializes the live SVG DOM into an offscreen 2x HTMLCanvasElement
 * and triggers a browser PNG download named `fretcheat-<slug>.png`.
 */
export async function exportPosterPng2x(
  svgEl: SVGSVGElement,
  slugSource: string
): Promise<{ filename: string; pixelWidth: number; pixelHeight: number }> {
  const scale = 2;
  const { width, height } = readSvgViewBoxSize(svgEl);
  const filename = `fretcheat-${slugifySheetName(slugSource)}.png`;

  const svgString = serializePosterSvg(svgEl);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = 'sync';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG poster.'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context.');
    }

    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, width, height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('PNG encoding failed.'))),
        'image/png',
        1.0
      );
    });

    const downloadUrl = URL.createObjectURL(pngBlob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 4000);

    return {
      filename,
      pixelWidth: canvas.width,
      pixelHeight: canvas.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Triggers clean vector A4/Letter PDF printing via @media print CSS rules.
 */
export function exportPosterPdfPrint(slugSource: string): void {
  const prevTitle = document.title;
  document.title = `fretcheat-${slugifySheetName(slugSource)}`;
  const restore = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);
  window.print();
  window.setTimeout(restore, 1500);
}

// Local storage keys for free-tier soft-gate tracking
const EXPORT_COUNT_KEY = 'fc_cheatsheet_export_count_v1';
const SIGNED_IN_KEY = 'fc_soft_signup_done_v1';
const SAVED_SHEETS_KEY = 'fc_saved_sheets_v1';

export function getExportCount(): number {
  try {
    return Number(window.localStorage.getItem(EXPORT_COUNT_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

export function incrementExportCount(): number {
  const next = getExportCount() + 1;
  try {
    window.localStorage.setItem(EXPORT_COUNT_KEY, String(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function readSoftSignupCompleted(): boolean {
  try {
    return window.localStorage.getItem(SIGNED_IN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markSoftSignupCompleted(email?: string): void {
  try {
    window.localStorage.setItem(SIGNED_IN_KEY, '1');
    if (email) {
      window.localStorage.setItem('fc_soft_signup_email_v1', email);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadSavedSheets<T>(): T[] {
  try {
    const raw = window.localStorage.getItem(SAVED_SHEETS_KEY);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

export function persistSavedSheets<T>(sheets: T[]): void {
  try {
    window.localStorage.setItem(SAVED_SHEETS_KEY, JSON.stringify(sheets));
  } catch {
    // ignore storage errors
  }
}

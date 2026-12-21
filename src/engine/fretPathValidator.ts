import {
  FretPathBox,
  FretPathSheet,
  FretPathValidationIssue,
  FretPathValidationResult,
} from '../types/fretPath';

/**
 * Validates a single FretPathBox against strict geometric and sequential rules.
 * `expectedStartStep` lets adjacent path boxes either start fresh at 1 OR
 * seamlessly continue a cross-box sequence (e.g., Box 1: 1..4, Box 2: 5..8).
 */
export function validateFretPathBox(
  box: FretPathBox,
  sectionNumber: number,
  boxIndex: number,
  previousPathEndStep: number | null
): { issues: FretPathValidationIssue[]; endStep: number | null } {
  const issues: FretPathValidationIssue[] = [];
  const label = box.label || `Box ${boxIndex + 1}`;
  const minFret = Math.max(0, box.startFret);
  const maxFret = box.startFret + Math.max(1, box.fretCount);

  if (box.fretCount < 1 || box.fretCount > 12) {
    issues.push({
      severity: 'error',
      sectionNumber,
      boxIndex,
      boxLabel: label,
      message: `fretCount (${box.fretCount}) must be between 1 and 12.`,
    });
  }

  for (const s of box.openStrings ?? []) {
    if (s < 1 || s > 6 || !Number.isInteger(s)) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `openStrings contains invalid string ${s} (expected 1..6).`,
      });
    }
  }

  for (const s of box.mutedStrings ?? []) {
    if (s < 1 || s > 6 || !Number.isInteger(s)) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `mutedStrings contains invalid string ${s} (expected 1..6).`,
      });
    }
  }

  // Validate individual note string/fret ranges
  box.notes.forEach((note, idx) => {
    if (note.string < 1 || note.string > 6 || !Number.isInteger(note.string)) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `Note #${idx + 1} has invalid string ${note.string} (expected 1..6).`,
      });
    }

    if (note.fret < 0 || note.fret > 24 || !Number.isInteger(note.fret)) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `Note #${idx + 1} has invalid fret ${note.fret} (expected 0..24).`,
      });
    } else if (note.fret !== 0 && (note.fret < minFret || note.fret > maxFret)) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `Fret ${note.fret} (string ${note.string}${
          note.step !== undefined ? `, step ${note.step}` : ''
        }) falls outside [${minFret}, ${maxFret}].`,
      });
    }
  });

  if (box.type === 'path' && box.notes.length > 0) {
    const steps: number[] = [];
    let missingCount = 0;
    for (const note of box.notes) {
      if (typeof note.step !== 'number' || !Number.isInteger(note.step) || note.step < 1) {
        missingCount += 1;
      } else {
        steps.push(note.step);
      }
    }

    if (missingCount > 0) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `${missingCount} path note(s) missing a valid positive integer step number.`,
      });
      return { issues, endStep: null };
    }

    const sorted = [...steps].sort((a, b) => a - b);
    const seen = new Set<number>();
    const duplicates = new Set<number>();
    for (const s of sorted) {
      if (seen.has(s)) duplicates.add(s);
      seen.add(s);
    }

    if (duplicates.size > 0) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `Duplicate step number(s) found: ${Array.from(duplicates).join(', ')}.`,
      });
    }

    const firstStep = sorted[0];
    const validStart =
      firstStep === 1 || (previousPathEndStep !== null && firstStep === previousPathEndStep + 1);

    if (!validStart) {
      issues.push({
        severity: 'error',
        sectionNumber,
        boxIndex,
        boxLabel: label,
        message: `Path steps must start at 1${
          previousPathEndStep !== null ? ` or continue at ${previousPathEndStep + 1}` : ''
        } (got ${firstStep}).`,
      });
    }

    // Check strict contiguity (no gaps)
    const uniqueSorted = Array.from(seen).sort((a, b) => a - b);
    for (let i = 1; i < uniqueSorted.length; i++) {
      if (uniqueSorted[i] !== uniqueSorted[i - 1] + 1) {
        issues.push({
          severity: 'error',
          sectionNumber,
          boxIndex,
          boxLabel: label,
          message: `Gap in step sequence between ${uniqueSorted[i - 1]} and ${uniqueSorted[i]}.`,
        });
      }
    }

    return { issues, endStep: uniqueSorted[uniqueSorted.length - 1] ?? null };
  }

  return { issues, endStep: null };
}

/**
 * Full-sheet validation guardrail invoked before SVG rendering.
 */
export function validateFretPathSheet(sheet: FretPathSheet): FretPathValidationResult {
  const issues: FretPathValidationIssue[] = [];

  for (const section of sheet.sections) {
    let prevEndStep: number | null = null;
    section.boxes.forEach((box, boxIdx) => {
      const res = validateFretPathBox(box, section.number, boxIdx, prevEndStep);
      issues.push(...res.issues);
      prevEndStep = box.type === 'path' ? res.endStep : null;
    });
  }

  return {
    valid: issues.every((i) => i.severity !== 'error'),
    issues,
  };
}

/**
 * Normalizes a box's path notes so steps are strictly sequential (starting at `startStep`).
 */
export function renumberPathBoxNotes(box: FretPathBox, startStep = 1): FretPathBox {
  if (box.type !== 'path') return box;
  return {
    ...box,
    notes: box.notes.map((n, idx) => ({ ...n, step: startStep + idx })),
  };
}

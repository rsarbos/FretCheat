export type FretPathTechnique = 'h' | 'p' | 'b' | '/';

export type FretPathRole = 'root' | 'tone';

export type FretPathTheme = 'editorial-cream' | 'studio-dark';

export type FretPathLayoutMode = 'path-only' | 'path-tab' | 'step-cards';

export interface FretPathNote {
  step?: number;                 // Sequential play order (1, 2, 3...) for type === "path"
  finger?: 1 | 2 | 3 | 4;        // Finger number for type === "chord"
  string: 1 | 2 | 3 | 4 | 5 | 6; // 6 = Low E, 1 = High e
  fret: number;                  // 0..24 (0 = open string)
  role: FretPathRole;            // "root" = accent terracotta, "tone" = teal-slate
  technique?: FretPathTechnique;
  techLabel?: string;            // e.g. "0h2", "¼b", "14b16"
}

export interface FretPathBox {
  label: string;
  startFret: number;             // 0 renders thick nut line
  fretCount: number;             // default 4
  type: 'path' | 'chord';
  openStrings?: number[];        // strings 1..6 to show ○ above nut
  mutedStrings?: number[];       // strings 1..6 to show × above nut
  notes: FretPathNote[];
}

export interface FretPathSection {
  number: number;
  title: string;
  caption: string;
  boxes: FretPathBox[];
}

export interface FretPathSheet {
  id: string;
  title: string;
  subtitle: string;
  tuning: [string, string, string, string, string, string];
  theme: FretPathTheme;
  studioUrl: string;
  sections: FretPathSection[];
}

export interface FretPathValidationIssue {
  severity: 'error' | 'warning';
  sectionNumber: number;
  boxIndex: number;
  boxLabel: string;
  message: string;
}

export interface FretPathValidationResult {
  valid: boolean;
  issues: FretPathValidationIssue[];
}

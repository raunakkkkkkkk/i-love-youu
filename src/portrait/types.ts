export type ReviewStatus = 'unverified' | 'verified';

export interface Translation {
  id: string;
  language: string;
  nativeName?: string;
  script: string;
  text: string;
  romanisation: string | null;
  reviewStatus: ReviewStatus;
}

export interface GridCell {
  col: number;
  row: number;
  coverage: number;
  luminance: number;
  r: number;
  g: number;
  b: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface PortraitGrid {
  cols: number;
  rows: number;
  sourceWidth: number;
  sourceHeight: number;
  bounds: Bounds;
  cells: GridCell[];
  figureCoveragePct: number;
}

export interface GlyphItem {
  id: number;
  entry: Translation;
  size: number;
  weight: 400 | 700;
  bbox: Bounds;
  rose: boolean;
}

export interface Layout {
  worldWidth: number;
  worldHeight: number;
  bounds: Bounds;
  glyphs: GlyphItem[];
  opening: GlyphItem;
  stops: GlyphItem[];
  rows: GlyphItem[][];
}

export interface LandmarkFeature {
  id: string;
  x: number;
  y: number;
  phrase: string;
  arrival: number;
  leave: number;
  zoom: number;
}

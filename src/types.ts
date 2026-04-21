/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Unit = 'mm' | 'inches';

export interface Measurement {
  value: number; // in base units (mm or inches)
  unit: Unit;
  soot?: number; // only for inches
}

export interface Sheet {
  id: string;
  width: number;
  height: number; // fluted direction
  name: string;
  count?: number; // Added Qty support for Master Sheets
}

export interface CutPiece {
  id: string;
  width: number;
  height: number; // fluted direction
  name: string;
  count: number;
}

export interface PlacedPiece {
  piece: CutPiece;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PackingResult {
  sheetId: string;
  placedPieces: PlacedPiece[];
  totalArea: number;
  usedArea: number;
  efficiency: number;
  remainingRects: FreeRect[];
}

export interface FreeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

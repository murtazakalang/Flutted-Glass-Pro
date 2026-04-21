/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CutPiece, Sheet, PlacedPiece, FreeRect, PackingResult } from '../types';

/**
 * A greedy guillotine packer that respects orientation.
 * Since fluted glass has a fixed orientation (height is along the ribs),
 * rotation is not allowed. 
 */
export function packPieces(sheets: Sheet[], pieces: CutPiece[]): PackingResult[] {
  // Flatten pieces by count
  let remainingPieces: CutPiece[] = [];
  pieces.forEach(p => {
    for (let i = 0; i < p.count; i++) {
      remainingPieces.push({ ...p, id: `${p.id}-${i}` });
    }
  });

  // Sort pieces by height (descending) to optimize fluted alignment
  // Usually, packing largest height first helps in guillotine
  remainingPieces.sort((a, b) => b.height - a.height);

  let availableSheets: Sheet[] = [];
  sheets.forEach(s => {
    const count = s.count || 1;
    for (let i = 0; i < count; i++) {
      availableSheets.push({ ...s, id: `${s.id}-${i}` });
    }
  });

  const results: PackingResult[] = [];

  for (const sheet of availableSheets) {
    if (remainingPieces.length === 0) break;

    const placedPieces: PlacedPiece[] = [];

    let freeRects: FreeRect[] = [{ x: 0, y: 0, width: sheet.width, height: sheet.height }];
    let usedArea = 0;

    // Greedy placement
    let i = 0;
    while (i < remainingPieces.length) {
      const piece = remainingPieces[i];
      let bestRectIndex = -1;
      
      // Look for the best free rect (using Best-Area-Fit here)
      let minArea = Infinity;
      
      for (let j = 0; j < freeRects.length; j++) {
        const rect = freeRects[j];
        // NO ROTATION ALLOWED
        if (piece.width <= rect.width && piece.height <= rect.height) {
          const area = rect.width * rect.height;
          if (area < minArea) {
            minArea = area;
            bestRectIndex = j;
          }
        }
      }

      if (bestRectIndex !== -1) {
        const rect = freeRects[bestRectIndex];
        
        // Place piece
        placedPieces.push({
          piece,
          x: rect.x,
          y: rect.y,
          width: piece.width,
          height: piece.height
        });

        usedArea += piece.width * piece.height;

        // Split the remaining free area of this rect (Guillotine Split)
        const newRects: FreeRect[] = [];
        
        // Horizontal split vs Vertical split
        // For glass, we prefer splitting along the longer axis to keep larger usable chunks
        const wRem = rect.width - piece.width;
        const hRem = rect.height - piece.height;

        if (wRem > hRem) {
          // split vertical first
          if (wRem > 0) {
            newRects.push({ x: rect.x + piece.width, y: rect.y, width: wRem, height: rect.height });
          }
          if (hRem > 0) {
            newRects.push({ x: rect.x, y: rect.y + piece.height, width: piece.width, height: hRem });
          }
        } else {
          // split horizontal first
          if (hRem > 0) {
            newRects.push({ x: rect.x, y: rect.y + piece.height, width: rect.width, height: hRem });
          }
          if (wRem > 0) {
            newRects.push({ x: rect.x + piece.width, y: rect.y, width: wRem, height: piece.height });
          }
        }

        // Remove the old rect and add the news ones
        freeRects.splice(bestRectIndex, 1);
        freeRects.push(...newRects);

        // Remove piece from remaining
        remainingPieces.splice(i, 1);
      } else {
        // Increment to next piece if this one didn't fit in THIS sheet
        i++;
      }
    }

    if (placedPieces.length > 0) {
      results.push({
        sheetId: sheet.id,
        placedPieces,
        totalArea: sheet.width * sheet.height,
        usedArea,
        efficiency: (usedArea / (sheet.width * sheet.height)) * 100,
        remainingRects: freeRects
      });
    }
  }

  return results;
}

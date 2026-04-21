/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function parseInches(inchesStr: string, sootStr: string): number {
  const inches = parseFloat(inchesStr) || 0;
  const soot = parseFloat(sootStr) || 0;
  return inches + soot / 8;
}

export function formatInches(totalInches: number): string {
  const inches = Math.floor(totalInches);
  const soot = Math.round((totalInches - inches) * 8);
  if (soot === 0) return `${inches}"`;
  if (inches === 0) return `${soot}s`;
  return `${inches}" ${soot}s`;
}

export function toBase(val: number, unit: 'mm' | 'inches'): number {
  return val; // We'll keep them in their own base for now or convert to mm?
  // Actually, let's store everything in a consistent internal unit? 
  // Maybe just keep it as "units" and the user chooses.
}

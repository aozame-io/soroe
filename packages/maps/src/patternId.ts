/** The tile of pattern `kind`, in a square of 8: lines and dots that tell kinds apart without color. */
export const TILES: readonly string[] = [
  '',
  'M-2 2l4-4M0 8l8-8M6 10l4-4',
  'M2 2h.01M6 6h.01',
  'M0 2h8M0 6h8',
  'M-2 6l4 4M0 0l8 8M6-2l4 4',
  'M2 0v8M6 0v8',
  'M0 0l8 8M8 0l-8 8',
  'M0 4h8M4 0v8',
];

export const patternId = (uid: string, kind: number): string => `${uid}-${kind % TILES.length}`;

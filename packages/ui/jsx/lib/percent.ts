/** Where a value is between two ends, from 0 to 100: for the lines of sliders and players. */
export const percent = (value: number, min: number, max: number): number =>
  max <= min ? 0 : (Math.min(Math.max(value, min), max) - min) / ((max - min) / 100);

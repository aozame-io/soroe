/** Which background of a story the wait for it may have (./firstCanvas.ts). Needs no DOM. */
import type { ColorMode } from '../../../theming';

/** Where the words of the wait can be read: on a light color in the light UI, on a dark one in the dark. */
export function suits(color: string, mode: ColorMode): boolean {
  const [r, g, b] = (/^rgb\((\d+), (\d+), (\d+)\)$/u.exec(color) ?? []).slice(1).map(Number);
  if (r === undefined || g === undefined || b === undefined) return false; // see-through, or none
  const light = 0.299 * r + 0.587 * g + 0.114 * b;
  return mode === 'light' ? light > 200 : light < 60;
}

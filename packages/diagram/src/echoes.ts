/**
 * Which drawings an app only gives back. An app that keeps the drawing hears of an edit and hands it in again a moment
 * later, and by then there may be another edit: that late one is not a drawing to open.
 */
import type { Diagram } from './model';

/** More than this many are on their way only in an app that never gives one back. */
const MOST = 200;

export type Echoes = {
  /** The app hears of this one. */
  told: (diagram: Diagram) => void;
  /** Whether the app gives back what it heard, rather than another drawing. Each telling is given back once. */
  isBack: (diagram: Diagram) => boolean;
};

export function createEchoes(): Echoes {
  let away: readonly Diagram[] = [];
  return {
    told(diagram) {
      away = [...away.slice(1 - MOST), diagram];
    },
    isBack(diagram) {
      const at = away.indexOf(diagram);
      // They come back in the order they went, and a framework may leave some out
      away = at === -1 ? [] : away.slice(at + 1);
      return at !== -1;
    },
  };
}

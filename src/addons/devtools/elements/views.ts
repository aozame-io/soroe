/** What the Elements panel can show, and how much of it there is room for. */
import { useLayoutEffect, useRef, useState } from '#preact';

import { t } from '../../../client/i18n';

export const PANES = ['html', 'applied', 'rules'] as const;
export type Pane = (typeof PANES)[number];

/** `columns-rows`: the first at the left, the others above each other at the right. */
export type Arrangement = 'columns' | 'columns-rows' | 'rows' | 'one';

/** In px, the least that one of them can be read in. */
const WIDTH = 280;
const HEIGHT = 140;

/** What the reader wants. `auto` goes by the room there is. */
export const LAYOUTS = ['auto', 'columns', 'rows'] as const;
export type Layout = (typeof LAYOUTS)[number];

export function arrange(
  count: number,
  width: number,
  height: number,
  layout: Layout = 'auto',
): Arrangement {
  if (count === 1) return 'one';
  if (layout === 'rows') return 'rows';
  // Two columns fit anywhere, a third one does not
  if (layout === 'columns') return count > 2 && width < WIDTH * 2 ? 'columns-rows' : 'columns';
  if (width >= WIDTH * count) return 'columns';
  if (count > 2 && width >= WIDTH * 2 && height >= HEIGHT * 2) return 'columns-rows';
  return height >= HEIGHT * count ? 'rows' : 'one';
}

/** `chosen`: the last one is the one that was asked for last, and shows where there is room for only one. */
export const inSight = (chosen: readonly Pane[], arrangement: Arrangement): readonly Pane[] =>
  arrangement === 'one' ? chosen.slice(-1) : PANES.filter((pane) => chosen.includes(pane));

/** What is chosen after a press on `pane`. One always stays. */
export function toggled(chosen: readonly Pane[], pane: Pane, isInSight: boolean): readonly Pane[] {
  const others = chosen.filter((other) => other !== pane);
  if (!isInSight) return [...others, pane];
  return others.length === 0 ? chosen : others;
}

export const titleOf = (pane: Pane): string => {
  if (pane === 'html') return 'HTML';
  return pane === 'applied' ? t('Active CSS') : t('All CSS');
};

/** In ms, as the browser keeps it. */
export const TIPS = ['off', '0', '500', '1000', '2000'] as const;
export type TipChoice = (typeof TIPS)[number];

/** In px. Below it the buttons say less, to stay in one line. */
const NARROW = 480;

/** What there is room for, as that changes. */
export function useArrangement(count: number, layout: Layout) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null) return undefined;
    const read = (): void => setSize({ width: el.clientWidth, height: el.clientHeight });
    read();
    const watcher = new ResizeObserver(read);
    watcher.observe(el);
    return () => watcher.disconnect();
  }, []);
  return {
    box,
    isNarrow: size.width < NARROW,
    arrangement: arrange(count, size.width, size.height, layout),
  };
}

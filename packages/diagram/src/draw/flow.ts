/** What moves along a line: dashes, dots or rings. All of them are dashes whose beginning moves. */
import { mark, tidy, type Mark } from '../canvas/marks';
import type { Flow } from '../model';

/** Quicker than this it only flickers. */
const QUICKEST = 100;
/** A dot is on its way for this long. */
const WHOLE_WAY = 1500;
const DASH = 8;
const MOST = 50;

type Moving = { readonly period: number; readonly time: number; readonly wait: number };
/**
 * The numbers for the rule that moves them, which is in diagram.module.css for the screen and in `FLOW_STYLE` for a file.
 */
const moving = ({ reverse }: Flow, { period, time, wait }: Moving): Mark['attrs'] => ({
  'data-flow': '',
  style: `--flow: ${String(tidy(period))}px; --time: ${String(Math.round(Math.max(QUICKEST, time)))}ms; --wait: ${String(Math.round(wait))}ms; --way: ${reverse ? 'reverse' : 'normal'}`,
});

/** For the line itself, when its dashes move: with some if it has none. */
export function flowingDashes(flow: Flow | undefined, dashes: string | undefined): Mark['attrs'] {
  if (flow?.as !== 'dash') return {};
  const lengths = (dashes ?? String(DASH)).split(' ').map(Number);
  const sum = lengths.reduce((all, one) => all + one, 0);
  // An odd number of lengths is gone through twice until dash and gap are as at first
  const period = lengths.length % 2 === 0 ? sum : sum * 2;
  return {
    'stroke-dasharray': lengths.join(' '),
    ...moving(flow, { period, time: (period / 16) * (flow.time ?? 500), wait: 0 }),
  };
}

/** The dots or rings on a line that is drawn along `d`. */
export function flowMarks(flow: Flow | undefined, d: string, ink: string, wide: number): Mark[] {
  if (flow === undefined || flow.as === 'dash') return [];
  const isRing = flow.as === 'ring';
  const count = Math.min(MOST, Math.max(1, Math.floor(flow.count ?? 1)));
  const least = isRing ? Math.max(12, wide * 4) : Math.max(8, wide * 3);
  const size = Math.min(1000, Math.max(wide * (isRing ? 3 : 2), flow.size ?? least));
  // The way counts as 100. A little more between two of them, so that one is gone before it is seen at the start
  const period = 101 / count;
  const time = flow.time ?? WHOLE_WAY;
  const dots = (width: number, stroke: string): Mark =>
    mark('path', {
      d,
      fill: 'none',
      stroke,
      'stroke-width': width,
      'stroke-linecap': 'round',
      pathLength: 100,
      'stroke-dasharray': `0 ${String(tidy(period))}`,
      // Where nothing moves they stand evenly along the way, as they do in a picture
      'stroke-dashoffset': period / -2,
      'pointer-events': 'none',
      ...moving(flow, { period, time: time / count, wait: time / count / -2 }),
    });
  return isRing ? [dots(size, ink), dots(size - 2 * wide, '#ffffff')] : [dots(size, ink)];
}

/** For a file, which has no other place for it. It stands still for whoever asked for less motion. */
export const FLOW_STYLE =
  '@keyframes soroe-flow{from{stroke-dashoffset:var(--flow)}to{stroke-dashoffset:0}}' +
  '@media (prefers-reduced-motion:no-preference){[data-flow]{animation:soroe-flow var(--time) linear var(--wait) infinite var(--way)}}';

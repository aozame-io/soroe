/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from './cx';
import type { Box, DrawnShape } from './geo/shapes';
import type { Painted } from './paint';
import { Patterns } from './parts';
import { patternId } from './patternId';

import s from './map.module.css';

export type PlotShape = Omit<DrawnShape, 'names'> & {
  /** Its name and what is known about it, as one line for screen readers. */
  said: string;
  painted: Painted | undefined;
};

export type PlotProps = {
  label: string;
  shapes: readonly PlotShape[];
  /** The frames around the parts that are drawn in another place than their own. */
  insets: readonly Box[];
  view: Box;
  /** The shapes under the pointer and in focus, which are drawn on top with a ring. */
  ringed: readonly string[];
  selected: readonly string[];
  isSelectable: boolean;
  /** The id for the patterns of the kinds; left out, kinds are told apart by color and name alone. */
  patterns: { uid: string; fills: readonly string[] } | undefined;
  markers: 'data' | 'all' | 'none';
  /** A native tooltip for each shape, for a page without script. */
  hasTitles: boolean;
};

/** A shape this small on screen, as a part of the width of the view, gets a marker. */
const SMALL = 0.012;

const fillOf = (
  painted: Painted | undefined,
  patterns: PlotProps['patterns'],
): string | undefined => {
  if (painted?.fill === undefined) return undefined;
  return patterns === undefined || painted.kind === undefined
    ? painted.fill
    : `url(#${patternId(patterns.uid, painted.kind)})`;
};

/** The middle of a shape that is too small to see or to point at, if it is to have a marker. */
function markerOf(
  shape: PlotShape,
  view: Box,
  markers: PlotProps['markers'],
): readonly [number, number] | null {
  const [largest] = shape.pieces;
  if (largest === undefined || markers === 'none') return null;
  if (markers === 'data' && shape.painted?.fill === undefined) return null;
  const isSmall = Math.hypot(largest.box.width, largest.box.height) < view.width * SMALL;
  return isSmall ? largest.middle : null;
}

/**
 * The map itself: a path for each shape, a marker on each shape that is too small to find, and a
 * ring around the shapes that are chosen, pointed at or in focus.
 */
export function Plot({
  label,
  shapes,
  insets,
  view,
  ringed,
  selected,
  isSelectable,
  patterns,
  markers,
  hasTitles,
}: PlotProps) {
  const radius = view.width * (SMALL / 2);
  const marked = shapes.flatMap((shape) => {
    const at = markerOf(shape, view, markers);
    return at === null ? [] : [{ shape, at }];
  });
  const rings = shapes.filter(({ id }) => selected.includes(id) || ringed.includes(id));
  return (
    <g role={isSelectable ? 'listbox' : 'group'} aria-label={label}>
      {patterns === undefined ? null : (
        <Patterns uid={patterns.uid} fills={patterns.fills} size={view.width / 110} />
      )}
      {insets.map(({ x, y, width, height }) => (
        <rect
          key={`${x} ${y}`}
          x={x.toFixed(1)}
          y={y.toFixed(1)}
          width={width.toFixed(1)}
          height={height.toFixed(1)}
          className={s['inset']}
          aria-hidden="true"
        />
      ))}
      {shapes.map((shape) => {
        const fill = fillOf(shape.painted, patterns);
        const isSelected = selected.includes(shape.id);
        return (
          <path
            key={shape.id}
            d={shape.path}
            className={s['shape']}
            style={fill === undefined ? undefined : { fill }}
            data-id={shape.id}
            role={isSelectable ? 'option' : 'img'}
            aria-label={shape.said}
            aria-selected={isSelectable ? (isSelected ? 'true' : 'false') : undefined}
          >
            {hasTitles ? <title>{shape.said}</title> : null}
          </path>
        );
      })}
      {marked.map(({ shape, at: [x, y] }) => {
        const fill = fillOf(shape.painted, patterns);
        return (
          <circle
            key={shape.id}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={radius.toFixed(1)}
            className={s['marker']}
            style={fill === undefined ? undefined : { fill }}
            data-id={shape.id}
            aria-hidden="true"
          />
        );
      })}
      {rings.map((shape) => {
        const at = marked.find((one) => one.shape === shape)?.at;
        const name = cx(
          s['ring'],
          selected.includes(shape.id) && s['is-selected'],
          ringed.includes(shape.id) && s['is-current'],
        );
        return at === undefined ? (
          <path
            key={shape.id}
            d={shape.path}
            className={name}
            aria-hidden="true"
            data-ring={shape.id}
          />
        ) : (
          <circle
            key={shape.id}
            cx={at[0].toFixed(1)}
            cy={at[1].toFixed(1)}
            r={radius.toFixed(1)}
            className={name}
            aria-hidden="true"
            data-ring={shape.id}
          />
        );
      })}
    </g>
  );
}

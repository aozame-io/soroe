/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useId, useRef, useState, type ReactElement } from '#jsx';

import { cx } from './cx';
import type { ChartRow } from './data';
import { inOrder, nearestOf, nextOf, type Plotted } from './points';

import chart from './chart.module.css';
import s from './scatterChart.module.css';

/** How far from a point a mouse still means it, in pixels. A finger means the nearest at any distance. */
const REACH = 24;

/** For how long a choice counts before it is drawn, in milliseconds. */
const HOLD = 400;

type PointPickerProps = {
  label: string;
  points: readonly Plotted[];
  selected: string | null | undefined;
  onSelect: ((id: string | null, row: ChartRow | undefined) => void) | undefined;
  /** All there is to say of a point: its name first, then its lines. */
  linesOf: (point: Plotted) => string[];
  /** The mark of its series. */
  markOf: (point: Plotted) => ReactElement;
};

/** The numbers of one point beside it, on the side where there is more room. */
function PointTip({
  point,
  linesOf,
  markOf,
}: { point: Plotted } & Pick<PointPickerProps, 'linesOf' | 'markOf'>) {
  const { left, bottom } = point;
  const [name = '', ...lines] = linesOf(point);
  const isLeft = left > 50;
  const side = `calc(${isLeft ? 100 - left : left}% + var(--soroe-space-l))`;
  return (
    <div
      className={cx(chart['tip'], chart['is-shown'], s['tip'])}
      aria-hidden="true"
      style={{
        left: isLeft ? 'auto' : side,
        right: isLeft ? side : 'auto',
        top: bottom > 50 ? `${100 - bottom}%` : 'auto',
        bottom: bottom > 50 ? 'auto' : `${bottom}%`,
        maxWidth: `min(260px, calc(${isLeft ? left : 100 - left}% - var(--soroe-space-l)))`,
      }}
    >
      <div className={cx(chart['tip-row'], s['tip-name'])}>
        {markOf(point)}
        {name}
      </div>
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
}

/**
 * Everything that follows the pointer and the keys, apart from the points themselves: with a thousand
 * of them, only this small part is drawn again. For screen readers it is a list of which one point is
 * there at a time.
 */
export function PointPicker({
  label,
  points,
  selected,
  onSelect,
  linesOf,
  markOf,
}: PointPickerProps) {
  const id = useId();
  // Without script there is nothing to press: the list is there once the page runs
  const [isLive, setIsLive] = useState(false);
  useEffect(() => setIsLive(true), []);
  const [own, setOwn] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const touchRef = useRef(false);

  const chosenId = selected === undefined ? own : selected;
  // Keys can come faster than the chart is drawn: for a moment, each goes on from the one before. After
  // that what is drawn counts, also when the app did not follow the choice
  const askedRef = useRef<{ id: string | null; at: number }>({ id: null, at: -HOLD });
  const last = (): string | null =>
    performance.now() - askedRef.current.at < HOLD ? askedRef.current.id : chosenId;
  const choose = (point: Plotted | undefined): void => {
    const next = point?.id ?? null;
    if (next === last()) return;
    askedRef.current = { id: next, at: performance.now() };
    setOwn(next);
    onSelect?.(next, point?.row);
  };

  // What shows on hover goes away without moving the pointer (WCAG 1.4.13)
  useEffect(() => {
    if (hovered === null) return undefined;
    const hide = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setHovered(null);
    };
    document.addEventListener('keydown', hide);
    return () => document.removeEventListener('keydown', hide);
  }, [hovered]);

  const chosen = points.find((point) => point.id === chosenId);
  const shown = points.find((point) => point.id === hovered) ?? chosen;
  const line = inOrder(points, 'x');
  const current = chosen ?? line[0];

  const pointAt = (
    event: { currentTarget: EventTarget | null; clientX: number; clientY: number },
    isTouch: boolean,
  ): Plotted | undefined => {
    const plot = event.currentTarget instanceof Element ? event.currentTarget.parentElement : null;
    if (plot === null) return undefined;
    const { width, height, left, top } = plot.getBoundingClientRect();
    const spot = { width, height, x: event.clientX - left, y: event.clientY - top };
    return nearestOf(points, spot, isTouch ? Infinity : REACH);
  };

  return (
    <>
      {[chosen, shown === chosen ? undefined : shown].map((point) =>
        point === undefined ? null : (
          <span
            key={point === chosen ? 'chosen' : 'shown'}
            className={cx(s['ring'], point === chosen && s['is-chosen'])}
            aria-hidden="true"
            style={{ left: `${point.left}%`, bottom: `${point.bottom}%` }}
          />
        ),
      )}
      {shown === undefined ? null : <PointTip point={shown} {...{ linesOf, markOf }} />}
      {isLive && current !== undefined ? (
        <div
          className={s['picker']}
          role="listbox"
          tabIndex={0}
          aria-label={label}
          aria-activedescendant={id}
          onPointerDown={(event) => {
            touchRef.current = event.pointerType === 'touch';
          }}
          onPointerMove={(event) => {
            if (event.pointerType !== 'touch') setHovered(pointAt(event, false)?.id ?? null);
          }}
          onPointerLeave={() => setHovered(null)}
          onClick={(event) => {
            const point = pointAt(event, touchRef.current);
            choose(point?.id === last() ? undefined : point);
          }}
          onKeyDown={(event) => {
            if (event.ctrlKey || event.metaKey || event.altKey) return;
            if (event.key === 'Escape' && last() !== null) {
              // It is for the chart, not for the dialog that the chart may be in
              event.preventDefault();
              event.stopPropagation();
              setHovered(null);
              choose(undefined);
              return;
            }
            const next = nextOf(points, last() ?? undefined, event.key);
            if (next === undefined) return;
            event.preventDefault();
            setHovered(null);
            choose(next);
          }}
        >
          <span
            id={id}
            className={chart['hidden']}
            role="option"
            aria-selected={current === chosen ? 'true' : 'false'}
            aria-setsize={line.length}
            aria-posinset={line.indexOf(current) + 1}
          >
            {linesOf(current).join(', ')}
          </span>
        </div>
      ) : null}
    </>
  );
}

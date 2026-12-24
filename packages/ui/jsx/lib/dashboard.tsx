/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { Card } from './card';
import { useWords } from './context';
import { sizeOf } from './dashboardPlaces';
import { Corner, WidgetTools } from './dashboardTools';
import { VisuallyHidden } from './layout';
import { useWidgets, type Pointer } from './useWidgets';

import s from './dashboard.module.css';

export type DashboardItem = {
  id: string;
  /** What it shows. A heading, and the name of its handle. */
  title: string;
  /** How many of the four columns it takes, 1 to 4. Left out, 1. */
  width?: number;
  /** How many rows it takes, 1 to 4. Left out, 1. A row grows with what is in it. */
  height?: number;
  /** For what says its title itself, such as a `Stat`: the title shows only while `editing`. */
  titleHidden?: boolean;
};

export type DashboardProps<T extends DashboardItem> = {
  /** What is on it, for screen readers. */
  label: string;
  /** The widgets, in their order. Plain data: save it, and hand it back the next time. */
  items: readonly T[];
  /** What a widget shows. */
  children: (item: T) => ReactNode;
  /** Whether the user can move, resize and remove the widgets now. */
  editing?: boolean;
  /** Called with all widgets after one was moved, resized or removed. */
  onChange?: (items: T[]) => void;
  /** At the end of the line of its title, while it is not edited: a `Menu`, a `Link`. */
  actions?: (item: T) => ReactNode;
  /** The level of the titles. */
  level?: 2 | 3 | 4;
  /** Instead of the widgets when there are none: an `Empty` that says how to add one. */
  empty?: ReactNode;
};

/**
 * Widgets side by side: numbers, charts, lists. While `editing`, the user makes it their own: drags a
 * widget by its handle or its corner, uses the arrow keys on them, or, after a press on the handle,
 * buttons. Four columns where there is room, then two, then one, always in the same order.
 */
export function Dashboard<T extends DashboardItem>(props: DashboardProps<T>) {
  const words = useWords();
  const { label, items, children, editing = false, onChange, actions, level = 2, empty } = props;
  const Title = `h${level}` as const;
  const { boardRef, ...board } = useWidgets(items, onChange);
  const { drag, sizing } = board;

  const head = (item: T, at: number): ReactNode => {
    const { title, titleHidden = false } = item;
    const isHidden = titleHidden && !editing;
    const heading = <Title className={isHidden ? s['hidden'] : s['title']}>{title}</Title>;
    if (editing)
      return (
        <WidgetTools {...{ item, at, board }} count={items.length}>
          {heading}
        </WidgetTools>
      );
    const own = actions?.(item) ?? null;
    if (isHidden && own === null) return heading;
    return (
      <div className={s['head']}>
        {heading}
        <div className={s['actions']}>{own}</div>
      </div>
    );
  };
  return (
    <div
      ref={boardRef}
      className={cx(s['dashboard'], editing && s['is-editing'])}
      role="group"
      aria-label={label}
      tabIndex={-1}
    >
      {items.length === 0 ? empty : null}
      <ul className={s['widgets']}>
        {items.map((item, at) => {
          const { id, title } = item;
          const { width, height } = sizing?.id === id ? sizing.size : sizeOf(item);
          return (
            <li
              key={id}
              data-widget={id}
              className={cx(
                s['widget'],
                width > 1 && s[`is-${width}-wide`],
                height > 1 && s[`is-${height}-high`],
                (drag?.id === id || sizing?.id === id) && s['is-dragged'],
                drag?.gap === at && s['is-before'],
                at === items.length - 1 && drag?.gap === items.length && s['is-after'],
              )}
            >
              <Card className={s['card']}>
                {head(item, at)}
                <div className={s['content']}>{children(item)}</div>
              </Card>
              {editing ? (
                <IconButton
                  className={s['corner']}
                  icon={<Corner />}
                  label={words.resizeWidget(title)}
                  data-step="corner"
                  onKeyDown={board.onCornerKey(item)}
                  onPointerDown={(e: Pointer) => board.startResize(e, item, at)}
                />
              ) : null}
            </li>
          );
        })}
      </ul>
      <VisuallyHidden status>{board.said}</VisuallyHidden>
    </div>
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  GripIcon,
} from '#icons';
import type { ReactNode } from '#jsx';

import { ariaBool } from '../aria';
import { IconButton } from '../button';
import type { IconLike } from '../icon';
import { useWords } from './context';
import type { DashboardItem } from './dashboard';
import { sizeAfter, sizeOf, type Size } from './dashboardPlaces';
import type { Pointer, Widgets } from './useWidgets';

import s from './dashboard.module.css';

type ToolsProps<T extends DashboardItem> = {
  item: T;
  at: number;
  count: number;
  board: Widgets<T>;
};

/** Two lines across the corner, as at the edge of a text field. Only a dashboard has it, so it is no icon of the set. */
export function Corner() {
  return (
    <svg
      className={s['lines']}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M13 5L5 13M13 10L10 13" />
    </svg>
  );
}

/** What a widget has at its top while it is edited: its handle, its title and the way out. */
export function WidgetTools<T extends DashboardItem>({
  children,
  ...props
}: ToolsProps<T> & { children: ReactNode }) {
  const words = useWords();
  const { item, at, board } = props;
  const isPicked = board.picked?.id === item.id;
  return (
    <>
      <div className={s['head']}>
        <IconButton
          className={s['handle']}
          icon={<GripIcon />}
          label={words.move(item.title)}
          data-step="handle"
          aria-pressed={ariaBool(isPicked)}
          onClick={(e: { detail: number }) => board.togglePicked(e, item.id)}
          onKeyDown={board.onHandleKey(at)}
          onPointerDown={(e: Pointer) => board.startMove(e, item.id, at)}
        />
        {children}
        <IconButton
          className={s['actions']}
          icon={<CloseIcon />}
          label={words.remove(item.title)}
          data-step="remove"
          onClick={() => board.remove(at)}
        />
      </div>
      {isPicked ? <WidgetButtons {...props} /> : null}
    </>
  );
}

function Step({
  step,
  label,
  icon,
  act,
}: {
  step: string;
  label: string;
  icon: IconLike;
  act: (() => void) | undefined;
}) {
  return (
    <IconButton
      className={step === 'earlier' || step === 'later' ? s['aside'] : s['size']}
      icon={icon}
      label={label}
      data-step={step}
      aria-disabled={act === undefined ? 'true' : undefined}
      onClick={act}
    />
  );
}

/** The same as dragging, for those who can neither drag nor type. */
function WidgetButtons<T extends DashboardItem>({ item, at, count, board }: ToolsProps<T>) {
  const words = useWords();
  const to = (by: Partial<Size>): (() => void) | undefined => {
    const size = sizeAfter(sizeOf(item), by, board.picked?.shown ?? 1);
    return size === undefined ? undefined : () => board.resize(item, size);
  };
  const place = (next: number, name: string): (() => void) | undefined =>
    next >= 0 && next < count ? () => board.move(at, next, name) : undefined;
  return (
    <div className={s['buttons']}>
      <Step
        step="earlier"
        label={words.moveEarlier}
        icon={<ChevronLeftIcon />}
        act={place(at - 1, 'earlier')}
      />
      <Step
        step="later"
        label={words.moveLater}
        icon={<ChevronRightIcon />}
        act={place(at + 1, 'later')}
      />
      <Step
        step="narrower"
        label={words.narrower}
        icon={<ArrowLeftIcon />}
        act={to({ width: -1 })}
      />
      <Step step="wider" label={words.wider} icon={<ArrowRightIcon />} act={to({ width: 1 })} />
      <Step step="shorter" label={words.shorter} icon={<ArrowUpIcon />} act={to({ height: -1 })} />
      <Step step="taller" label={words.taller} icon={<ArrowDownIcon />} act={to({ height: 1 })} />
    </div>
  );
}

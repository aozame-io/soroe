/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What a comparison adds to the canvas: the bar above it, the other version, and the slider. */
import { SegmentedControl, ToolSelect } from '#ui/jsx';

import type { Ref } from '../../../shared/options/refs';
import { t } from '../../common/i18n';
import { type CompareView, state } from '../state';
import { isNewer, lostArgs, nameOf, source, sources } from './compareSource';
import { canShowLines, chooseLines, showsLines, type SourceStatus } from './compareStatus';

import shell from '../shell.module.css';
import s from './compare.module.css';

const STEP = 2;
const BIG_STEP = 10;

/** Chooses the point in the past to compare with, when the config has several. */
export function Points({
  onSource,
  labelled,
}: {
  onSource: (id: string) => void;
  labelled?: boolean;
}) {
  return (
    <ToolSelect
      label={t('Compare with')}
      labelled={labelled === true}
      items={sources.map((one) => ({
        value: one.id,
        title: nameOf(one),
        ...(one.title === '' ? {} : { description: one.url }),
      }))}
      value={source()?.id}
      onChange={onSource}
    />
  );
}

/**
 * What the reader has to know before trusting the comparison: the other catalog is only reached by
 * its address, which does not carry everything.
 */
function Differs({ of }: { of: Ref }) {
  const title = nameOf(of);
  const lost = lostArgs();
  const texts = [
    ...(isNewer()
      ? [
          t(
            '“{title}” was built with a newer Soroe than this catalog, so it may not follow everything you change here.',
            { title },
          ),
        ]
      : []),
    ...(lost.length > 0
      ? [
          t(
            '“{title}” may still show its own value of {args}: an address cannot carry every value to another site.',
            { title, args: lost.join(', ') },
          ),
        ]
      : []),
  ];
  return (
    <p class={s['differs']} role="status" hidden={texts.length === 0}>
      {texts.join(' ')}
    </p>
  );
}

/** Why there is nothing to compare with. */
function Notice({ of, status }: { of: Ref; status: SourceStatus }) {
  const title = nameOf(of);
  const text = {
    loading: t('Loading “{title}”…', { title }),
    failed: t('Could not load “{title}” from {url}.', { title, url: of.url }),
    missing:
      state.viewMode === 'docs'
        ? t('This page is not in “{title}”: it is new, or was renamed.', { title })
        : t('This story is not in “{title}”: it is new, or was renamed.', { title }),
    unfit: t(
      'This comes from another catalog, so there is nothing to compare it with. Choose a story or a docs page of this catalog in the sidebar.',
    ),
    ready: '',
  }[status];
  return (
    <p class={s['notice']} role="status">
      {text}
    </p>
  );
}

/**
 * What the bar offers: the views, each version alone, which is the slider at one of its ends, and for a docs page
 * that Soroe makes its changed lines.
 */
type Choice = CompareView | 'before' | 'after' | 'lines';
const ENDS = { before: 100, after: 0 } as const;
const MIDDLE = 50;

function chosenOf(view: CompareView, position: number): Choice {
  if (showsLines()) return 'lines';
  if (view !== 'slider') return view;
  if (position === ENDS.before) return 'before';
  return position === ENDS.after ? 'after' : view;
}

type BarProps = {
  source: Ref;
  status: SourceStatus;
  view: CompareView | undefined;
  position: number;
  onPosition: (position: number) => void;
  onView: (view: CompareView) => void;
  onSource: (id: string) => void;
};

export function CompareBar({
  source: chosen,
  status,
  view = 'slider',
  position,
  onPosition,
  onView,
  onSource,
}: BarProps) {
  const several = sources.length > 1;
  const point = several ? <Points onSource={onSource} /> : null;
  // Another point may have the story: the choice stays
  if (status !== 'ready')
    return (
      <>
        {several ? <span class={s['start']}>{point}</span> : null}
        <Notice of={chosen} status={status} />
      </>
    );
  const choice = chosenOf(view, position);
  const choices = [
    ...(canShowLines() ? [{ id: 'lines', title: t('Changed lines') } as const] : []),
    { id: 'before', title: t('Before') },
    { id: 'slider', title: t('Slider') },
    { id: 'side', title: t('Side by side') },
    { id: 'diff', title: t('Difference') },
    { id: 'after', title: t('After') },
  ] as const;
  const choose = (next: Choice): void => {
    chooseLines(next === 'lines');
    if (next === 'lines') {
      onView(view);
      return;
    }
    const alone = next === 'before' || next === 'after';
    if (alone) onPosition(ENDS[next]);
    else if (next === 'slider') onPosition(MIDDLE);
    onView(alone ? 'slider' : next);
  };
  // Each name stands over its side. With several points, the list says which one, and the name says
  // which side
  const names = choice === 'slider' || choice === 'side';
  return (
    <>
      <span class={s['start']}>
        {names ? <span class={s['name']}>{several ? t('Before') : nameOf(chosen)}</span> : null}
        {point}
      </span>
      <SegmentedControl
        name="soroe-compare-view"
        label={t('Compare before and after')}
        items={choices}
        value={choice}
        onChange={choose}
      />
      {choice === 'diff' ? (
        <span class={s['hint']}>
          {t('Black: no change. A small shift lights up everything after it.')}
        </span>
      ) : (
        <span class={s['name']}>{names ? t('After') : null}</span>
      )}
      <Differs of={chosen} />
    </>
  );
}

/** The position a key asks for, or `undefined` for other keys. */
function positionForKey(e: KeyboardEvent, position: number): number | undefined {
  if (e.altKey || e.ctrlKey || e.metaKey) return undefined;
  const step = e.shiftKey ? BIG_STEP : STEP;
  const next = {
    ArrowLeft: position - step,
    ArrowDown: position - step,
    ArrowRight: position + step,
    ArrowUp: position + step,
    PageDown: position - BIG_STEP,
    PageUp: position + BIG_STEP,
    Home: 0,
    End: 100,
  }[e.key];
  return next === undefined ? undefined : Math.min(100, Math.max(0, next));
}

function startDrag(e: PointerEvent, onPosition: (position: number) => void): void {
  const handle = e.currentTarget;
  const layer = handle instanceof HTMLElement ? handle.parentElement : null;
  const area = layer?.parentElement;
  if (e.button !== 0 || !(handle instanceof HTMLElement) || !area) return;
  e.preventDefault(); // no text selection; it also keeps the focus away, so give it
  handle.focus();
  handle.setPointerCapture(e.pointerId);
  area.dataset['dragging'] = ''; // the frames would swallow the pointer
  const drag = new AbortController();
  const { signal } = drag;
  const end = (): void => {
    drag.abort();
    delete area.dataset['dragging'];
  };
  const move = (ev: PointerEvent): void => {
    const { left, width } = area.getBoundingClientRect();
    if (width > 0) onPosition(Math.min(100, Math.max(0, ((ev.clientX - left) / width) * 100)));
  };
  handle.addEventListener('pointermove', move, { signal });
  handle.addEventListener('pointerup', end, { signal });
  handle.addEventListener('pointercancel', end, { signal });
}

type SliderProps = { position: number; onPosition: (position: number) => void };

function Slider({ position, onPosition }: SliderProps) {
  return (
    <div
      class={s['slider']}
      style={{ left: `clamp(14px, ${position}%, calc(100% - 14px))` }}
      role="slider"
      tabIndex={0}
      aria-label={t('Compare before and after')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(position)}
      aria-valuetext={`${Math.round(position)}%`}
      onPointerDown={(e) => startDrag(e, onPosition)}
      onKeyDown={(e) => {
        const next = positionForKey(e, position);
        if (next === undefined) return;
        e.preventDefault();
        e.stopPropagation();
        onPosition(next);
      }}
    />
  );
}

type LayerProps = SliderProps & {
  /** What the UI calls the other catalog. */
  name: string;
  view: CompareView;
  src: string | undefined;
  onLoad: (win: Window) => void;
};

export function CompareLayer({ name, view, src, position, onPosition, onLoad }: LayerProps) {
  const slider = view === 'slider';
  return (
    <>
      <div
        class={s['before']}
        style={{ clipPath: slider ? `inset(0 ${100 - position}% 0 0)` : 'none' }}
      >
        {src === undefined ? null : (
          // A new frame for each address: changing `src` would add a step to the browser's history
          // oxlint-disable-next-line react/iframe-missing-sandbox -- カタログの持ち主が設定した自分のカタログ。sandbox を付けるとストーリーの保存領域や通信が変わり、変更前と比べられない
          <iframe
            key={src}
            class={shell['iframe']}
            src={src}
            title={`${name}: ${t('Story preview')}`}
            onLoad={(e) => {
              const win = e.currentTarget.contentWindow;
              if (win !== null) onLoad(win);
            }}
          />
        )}
      </div>
      {slider ? <Slider position={position} onPosition={onPosition} /> : null}
    </>
  );
}

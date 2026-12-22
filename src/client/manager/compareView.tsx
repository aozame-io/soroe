/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What a comparison adds to the canvas: the bar above it, the other version, and the slider. */
import { cx } from '#ui';

import type { Ref } from '../../refs';
import { t } from '../i18n';
import type { SourceStatus } from './compareSource';
import type { CompareView } from './state';

import s from './compare.module.css';
import shell from './shell.module.css';

const STEP = 2;
const BIG_STEP = 10;

const nameOf = (source: Ref): string => (source.title === '' ? t('Before') : source.title);

/** Why there is nothing to compare with. */
function Notice({ source, status }: { source: Ref; status: SourceStatus }) {
  const title = nameOf(source);
  const text = {
    loading: t('Loading “{title}”…', { title }),
    failed: t('Could not load “{title}” from {url}.', { title, url: source.url }),
    missing: t('This story is not in “{title}”: it is new, or was renamed.', { title }),
    ready: '',
  }[status];
  return (
    <p class={s['notice']} role="status">
      {text}
    </p>
  );
}

type SideProps = {
  name: string;
  /** The position at which only this version shows. */
  only: number;
  view: CompareView;
  position: number;
  onPosition: (position: number) => void;
};

/** A version's name. With the slider it is a button that shows this version alone, and then both again. */
function Side({ name, only, view, position, onPosition }: SideProps) {
  if (view !== 'slider') return <span class={s['name']}>{name}</span>;
  const alone = position === only;
  return (
    <button
      type="button"
      class={cx(s['name'], s['choice'], alone && s['is-on'])}
      aria-pressed={alone}
      title={t('Show only this version')}
      onClick={() => onPosition(alone ? 50 : only)}
    >
      {name}
    </button>
  );
}

type BarProps = {
  source: Ref;
  status: SourceStatus;
  view: CompareView | undefined;
  position: number;
  onPosition: (position: number) => void;
  onView: (view: CompareView) => void;
};

export function CompareBar({
  source,
  status,
  view = 'slider',
  position,
  onPosition,
  onView,
}: BarProps) {
  if (status !== 'ready') return <Notice source={source} status={status} />;
  const side = { view, position, onPosition };
  const views = [
    ['slider', t('Slider')],
    ['side', t('Side by side')],
    ['diff', t('Difference')],
  ] as const;
  return (
    <>
      {view === 'diff' ? <span /> : <Side name={nameOf(source)} only={100} {...side} />}
      <span class={s['views']}>
        {views.map(([value, label]) => (
          <button
            key={value}
            type="button"
            class={cx(s['choice'], view === value && s['is-on'])}
            aria-pressed={view === value}
            onClick={() => onView(value)}
          >
            {label}
          </button>
        ))}
      </span>
      {view === 'diff' ? (
        <span class={s['hint']}>
          {t('Black: no change. A small shift lights up everything after it.')}
        </span>
      ) : (
        <Side name={t('After')} only={0} {...side} />
      )}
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
  source: Ref;
  view: CompareView;
  src: string | undefined;
  onLoad: (win: Window) => void;
};

export function CompareLayer({ source, view, src, position, onPosition, onLoad }: LayerProps) {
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
            title={`${nameOf(source)}: ${t('Story preview')}`}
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

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import {
  AngleIcon,
  ArrowDownIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  FlipHorizontalIcon,
  ResetIcon,
  RotateLeftIcon,
  RotateRightIcon,
  UndoIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '#icons';
import { useEffect, useRef, useState } from '#jsx';

import { cx } from '../../src/dom';
import type { KeyEvent } from '../../src/keys';
import { Button, IconButton } from '../button';
import { Icon } from '../icon';
import { SegmentedControl } from '../toggle';
import { useLocale, useWords } from './context';
import { followFingers } from './cropFingers';
import { drawCrop } from './cropPicture';
import type { ImageCropHandle } from './imageCropTypes';
import { useKeptFocus } from './keepFocus';
import { VisuallyHidden } from './layout';
import { Slider } from './slider';

import s from './imageCrop.module.css';

export type ImageCropProps = {
  /** What `useImageCrop` gave for the picture. */
  crop: ImageCropHandle;
  /** What is being cut, for screen readers: `Profile picture`. */
  label: string;
  /** The frame is a circle, as an `Avatar` is shown. The file that is written is still a square. */
  round?: boolean;
  /** Shapes of the frame to choose from: `[{ title: 'Square', ratio: 1 }, { title: '16:9', ratio: 16 / 9 }]`. */
  ratios?: readonly ImageCropRatio[];
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

export type ImageCropRatio = {
  /** Its name: `Square`, `16:9`. */
  title: string;
  /** Width by height. */
  ratio: number;
};

/** How far a press of a button or a key moves the picture, in widths of the frame, and how much larger it gets. */
const STEP = 0.05;
const NEARER = 1.25;
/** A screen with finer points than this draws no more of them: nobody sees it, and a phone pays for it. */
const FINEST = 2;

const MOVES: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

/** Draws the part of the picture that is in the frame, as sharp as the screen shows it. */
function useView(crop: ImageCropHandle) {
  const frameRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLCanvasElement>(null);
  const [, setResized] = useState(0);
  const { source, state } = crop;
  // After every draw: the frame may have another size without anything here having changed
  useEffect(() => {
    const [frame, view] = [frameRef.current, viewRef.current];
    if (frame === null || view === null || source === undefined) return;
    const fine = Math.min(globalThis.devicePixelRatio, FINEST);
    const width = Math.max(1, Math.round(frame.clientWidth * fine));
    const height = Math.max(1, Math.round(width / state.ratio));
    // Setting a size clears the canvas, so only when it is another
    if (view.width !== width) view.width = width;
    if (view.height !== height) view.height = height;
    drawCrop(view, source, state.crop, state.ratio);
  });
  useEffect(() => {
    const frame = frameRef.current;
    if (frame === null || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(() => setResized((count) => count + 1));
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  const { controls } = crop;
  useEffect(() => {
    const frame = frameRef.current;
    return frame === null ? undefined : followFingers(frame, () => controls);
  }, [controls]);
  return { frameRef, viewRef };
}

/**
 * A picture behind a frame, to choose the part that is kept. A finger or the mouse moves it, two
 * fingers or the wheel make it larger, two fingers turn it. The buttons and sliders below do all of
 * that too, for the keyboard and for those who do not drag. `useImageCrop` reads the picture and
 * gives the new file.
 */
export function ImageCrop({ crop, label, round = false, ratios, className }: ImageCropProps) {
  const words = useWords();
  const [waitRef, keptRef] = [useKeptFocus(), useKeptFocus()];
  const locale = useLocale(undefined);
  const { state, controls } = crop;
  const { frameRef, viewRef } = useView(crop);
  const [said, setSaid] = useState('');
  const isReady = state.status === 'ready';
  const percent = new Intl.NumberFormat(locale, { style: 'percent' });
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  /** The sign is the same in every language, where the unit of `Intl` is `deg` in some. */
  const degrees = { format: (value: number): string => `${whole.format(value)}°` };
  const zoom = Math.round(state.crop.zoom * 100);
  const tilt = Math.round(state.tilt);
  /** After a button: what a slider says by itself has to be told here. */
  const tell = (act: () => void) => (): void => {
    act();
    setSaid(String(Date.now()));
  };
  const now = words.cropNow(
    percent.format(zoom / 100),
    degrees.format(Math.round(state.crop.rotation)),
    state.crop.flip,
  );
  const off = isReady ? {} : { disabled: true };
  const move = (key: string): (() => void) => {
    const [x, y] = MOVES[key] ?? [0, 0];
    return tell(() => controls.moveBy(x, y));
  };
  return (
    <div className={cx(s['crop'], className)} role="group" aria-label={label}>
      <div
        ref={frameRef}
        className={cx(s['frame'], isReady && s['is-ready'])}
        style={{ aspectRatio: String(state.ratio) }}
        aria-busy={state.status === 'loading' ? 'true' : undefined}
      >
        <canvas ref={viewRef} className={s['view']} aria-hidden="true" />
        {round ? <span className={s['ring']} /> : null}
        {state.status === 'loading' ? (
          <span ref={waitRef} className={s['wait']}>
            {words.loading}
          </span>
        ) : null}
        {state.error === undefined ? null : (
          <div ref={keptRef} className={s['failed']} role="alert">
            <span>
              {state.error.kind === 'unsupported'
                ? words.cannotOpen(state.error.format)
                : words.cannotRead}
            </span>
            {state.canRetry ? (
              <Button size="s" onClick={controls.retry}>
                {words.retry}
              </Button>
            ) : null}
          </div>
        )}
      </div>
      <div className={s['line']}>
        <IconButton
          icon={<ZoomOutIcon />}
          label={words.zoomOut}
          {...off}
          onClick={tell(() => controls.zoomBy(1 / NEARER))}
        />
        <Slider
          aria-label={words.zoom}
          min={100}
          max={Math.round(state.maxZoom * 100)}
          value={zoom}
          format={(value) => percent.format(value / 100)}
          {...off}
          onChange={(value) => controls.zoomTo(value / 100)}
        />
        <IconButton
          icon={<ZoomInIcon />}
          label={words.zoomIn}
          {...off}
          onClick={tell(() => controls.zoomBy(NEARER))}
        />
      </div>
      <div className={s['line']}>
        <span className={s['sign']}>
          <Icon name={<AngleIcon />} />
        </span>
        <Slider
          aria-label={words.straighten}
          min={-45}
          max={45}
          value={tilt}
          format={(value) => degrees.format(value)}
          {...off}
          onChange={controls.tiltTo}
        />
        <span className={s['sign']} />
      </div>
      <div className={s['tools']}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 矢印キーは近道。中の 4 つのボタンが同じことをする */}
        <span
          className={s['set']}
          role="group"
          aria-label={words.movePicture}
          onKeyDown={(e: KeyEvent) => {
            if (!isReady || MOVES[e.key] === undefined) return;
            // Not also a scroll of the page
            e.preventDefault();
            move(e.key)();
          }}
        >
          <IconButton
            icon={<ArrowLeftIcon />}
            label={words.moveLeft}
            {...off}
            onClick={move('ArrowLeft')}
          />
          <IconButton
            icon={<ArrowUpIcon />}
            label={words.moveUp}
            {...off}
            onClick={move('ArrowUp')}
          />
          <IconButton
            icon={<ArrowDownIcon />}
            label={words.moveDown}
            {...off}
            onClick={move('ArrowDown')}
          />
          <IconButton
            icon={<ArrowRightIcon />}
            label={words.moveRight}
            {...off}
            onClick={move('ArrowRight')}
          />
        </span>
        <span className={s['set']}>
          <IconButton
            icon={<RotateLeftIcon />}
            label={words.turnLeft}
            {...off}
            onClick={tell(() => controls.turn(-1))}
          />
          <IconButton
            icon={<RotateRightIcon />}
            label={words.turnRight}
            {...off}
            onClick={tell(() => controls.turn(1))}
          />
          <IconButton
            icon={<FlipHorizontalIcon />}
            label={words.flip}
            {...off}
            onClick={tell(controls.flip)}
          />
        </span>
        <span className={s['set']}>
          <IconButton
            icon={<UndoIcon />}
            label={words.undo}
            disabled={!state.canUndo}
            onClick={tell(controls.undo)}
          />
          <IconButton
            icon={<ResetIcon />}
            label={words.reset}
            disabled={!state.changed}
            onClick={tell(controls.reset)}
          />
        </span>
      </div>
      {ratios === undefined ? null : (
        <SegmentedControl
          label={words.shape}
          items={ratios.map(({ title, ratio }) => ({ id: String(ratio), title }))}
          selected={String(state.ratio)}
          onSelect={(id) => controls.setRatio(Number(id))}
        />
      )}
      <VisuallyHidden status>{said === '' ? '' : now}</VisuallyHidden>
    </div>
  );
}

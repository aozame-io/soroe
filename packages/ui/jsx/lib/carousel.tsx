/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from '#icons';
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { useWords } from './context';
import { useSnap } from './snap';

import s from './carousel.module.css';

export type CarouselProps = {
  /** What the slides are, for screen readers: `New products`. */
  label: string;
  /** One for each stop: a picture, a card. Each needs a `key`. */
  slides: readonly ReactNode[];
  /** How many show side by side. In a narrow place, give fewer. */
  perView?: number;
  /** Told the slide that shows, counted from 0, however it got there: a finger, the keys, a button. */
  onIndexChange?: (index: number) => void;
  /**
   * Goes on by itself after this many seconds, and starts over after the last. A button stops it, and
   * it waits while the pointer or the focus is in it. Not for people who asked for less motion.
   */
  autoplay?: number;
  /** No row of dots below. */
  hideDots?: boolean;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/** Whether the slides go on by themselves: the person's choice, and nothing in the way right now. */
function useAutoplay(seconds: number | undefined, next: () => void) {
  // Stopped until it is known that motion is fine: a server cannot ask
  const [isMoving, setIsMoving] = useState(false);
  // Two things hold it, each on its own: one may leave while the other is still in it
  const heldRef = useRef({ pointer: false, focus: false });
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  });
  useEffect(() => {
    if (seconds === undefined) return;
    setIsMoving(!globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [seconds]);
  useEffect(() => {
    if (seconds === undefined || !isMoving) return undefined;
    const timer = setInterval(() => {
      if (!heldRef.current.pointer && !heldRef.current.focus) nextRef.current();
    }, seconds * 1000);
    return () => clearInterval(timer);
  }, [seconds, isMoving]);
  // Listened to here: `focusin` is not an event every framework has a prop for
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (root === null || seconds === undefined) return undefined;
    const set = (by: 'pointer' | 'focus', isHeld: boolean) => (): void => {
      heldRef.current[by] = isHeld;
    };
    const events = [
      ['pointerenter', set('pointer', true)],
      ['pointerleave', set('pointer', false)],
      ['focusin', set('focus', true)],
      ['focusout', set('focus', false)],
    ] as const;
    events.forEach(([type, listener]) => {
      root.addEventListener(type, listener);
    });
    return () => {
      events.forEach(([type, listener]) => {
        root.removeEventListener(type, listener);
      });
    };
  }, [seconds]);
  return { isMoving, setIsMoving, rootRef };
}

/**
 * Slides side by side that are scrolled through: with a finger, the wheel, the arrow keys on the row,
 * or the buttons. For a few things of the same kind, where seeing one at a time is enough.
 */
export function Carousel({
  label,
  slides,
  perView = 1,
  onIndexChange,
  autoplay,
  hideDots = false,
  className,
}: CarouselProps) {
  const words = useWords();
  const count = slides.length;
  const { trackRef, index, go, step } = useSnap(count, onIndexChange);
  const last = Math.max(count - Math.max(Math.floor(perView), 1), 0);
  const { isMoving, setIsMoving, rootRef } = useAutoplay(autoplay, () =>
    go(index >= last ? 0 : index + 1),
  );
  const per = Math.max(Math.floor(perView), 1);
  // As wide as the row less the gaps between those that show
  const width = `calc((100% - ${String(per - 1)} * var(--soroe-space-m)) / ${String(per)})`;
  return (
    <section
      ref={rootRef}
      className={cx(s['carousel'], className)}
      aria-roledescription={words.carousel}
      aria-label={label}
    >
      <div className={s['bar']}>
        {/* First, so that it is found before what moves */}
        {autoplay === undefined ? null : (
          <IconButton
            icon={isMoving ? <PauseIcon /> : <PlayIcon />}
            label={isMoving ? words.stopSlides : words.startSlides}
            onClick={() => setIsMoving(!isMoving)}
          />
        )}
        <span className={s['count']}>{words.outOf(index + 1, count)}</span>
        <IconButton
          icon={<ChevronLeftIcon />}
          className={s['arrow']}
          label={words.previous}
          aria-disabled={index <= 0 ? 'true' : undefined}
          onClick={() => step(-1)}
        />
        <IconButton
          icon={<ChevronRightIcon />}
          className={s['arrow']}
          label={words.next}
          aria-disabled={index >= last ? 'true' : undefined}
          onClick={() => step(1)}
        />
      </div>
      <div
        ref={trackRef}
        className={s['track']}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a row that scrolls has to take the focus, so that the arrow keys move it
        tabIndex={0}
        role="group"
        aria-label={label}
        // What moves by itself is not read out each time
        aria-live={isMoving ? 'off' : 'polite'}
      >
        {slides.map((slide, i) => (
          <div
            // oxlint-disable-next-line react/no-array-index-key -- the place is what a slide is
            key={i}
            className={s['slide']}
            style={{ width }}
            role="group"
            aria-roledescription={words.slide}
            aria-label={words.outOf(i + 1, count)}
          >
            {slide}
          </div>
        ))}
      </div>
      {hideDots || count < 2 ? null : (
        <div className={s['dots']}>
          {slides.map((_, i) => (
            <button
              // oxlint-disable-next-line react/no-array-index-key -- as above
              key={i}
              type="button"
              className={s['dot']}
              aria-label={words.goToSlide(i + 1)}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => go(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

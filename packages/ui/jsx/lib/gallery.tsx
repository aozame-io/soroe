/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ImageIcon } from '#icons';
import { useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { IconButton } from '../button';
import { Icon } from '../icon';
import { useWords } from './context';
import type { ImageSource } from './image';
import { useSnap } from './snap';

import m from '../../src/motion.module.css';
import s from './gallery.module.css';

export type GalleryPicture = {
  src: string;
  /** What the picture shows, in words. Every picture needs its own. */
  alt: string;
  /** A line below the large picture. */
  caption?: ReactNode;
  /** A smaller file for the grid. Left out, `src` is shown there too. */
  thumb?: string;
  /** The large picture in other formats, the best first, as in `Image`. */
  sources?: readonly ImageSource[];
};

export type GalleryProps = {
  /** What the pictures are, for screen readers: `Photos of the shop`. */
  label: string;
  pictures: readonly GalleryPicture[];
  /** The least width of a picture in the grid: as many columns as fit. */
  column?: 's' | 'm' | 'l';
  /** Width by height of each picture in the grid. They are cut to it. */
  ratio?: number;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

type Key = { key: string; preventDefault: () => void; currentTarget: EventTarget | null };

/**
 * Pictures in a grid. A press shows one large, and from there the others follow: with the buttons, the
 * arrow keys, or a finger.
 */
export function Gallery({ label, pictures, column = 'm', ratio = 1, className }: GalleryProps) {
  const words = useWords();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = pictures.length;
  const { trackRef, index, go, step } = useSnap(count);
  // The files that failed, not the places: another list gets its own tries
  const [failed, setFailed] = useState<readonly string[]>([]);
  const open = (at: number) => (): void => {
    dialogRef.current?.showModal();
    // Only now does the row have a size
    go(at, 'at once');
  };
  const onKeyDown = (e: Key): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const isRtl =
      e.currentTarget instanceof HTMLElement &&
      getComputedStyle(e.currentTarget).direction === 'rtl';
    step((e.key === 'ArrowRight') === isRtl ? -1 : 1);
  };
  return (
    <div className={cx(s['gallery'], className)}>
      <ul className={cx(s['grid'], column !== 'm' && s[`is-${column}`])} aria-label={label}>
        {pictures.map((picture, i) => {
          const file = picture.thumb ?? picture.src;
          return (
            <li key={picture.src}>
              <button
                type="button"
                className={s['thumb']}
                style={{ aspectRatio: String(ratio) }}
                aria-label={`${picture.alt}, ${words.enlarge}`}
                onClick={open(i)}
              >
                {failed.includes(file) ? (
                  <span className={s['failed']}>
                    <Icon name={ImageIcon} />
                    {picture.alt}
                  </span>
                ) : (
                  <img
                    src={file}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    onError={() => setFailed((before) => [...before, file])}
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a press beside the picture closes, and the arrow keys turn the page; Escape and the buttons do the same */}
      <dialog
        ref={dialogRef}
        className={cx(s['viewer'], m['shows'])}
        aria-label={label}
        onKeyDown={onKeyDown}
        onClick={(e: { target: EventTarget | null }) => {
          if (e.target instanceof HTMLElement && e.target.dataset['closes'] !== undefined)
            dialogRef.current?.close();
        }}
      >
        <div className={s['top']}>
          <span className={s['count']} aria-live="polite">
            {words.outOf(index + 1, count)}
          </span>
          <IconButton
            icon={<CloseIcon />}
            label={words.close}
            size="l"
            onClick={() => dialogRef.current?.close()}
          />
        </div>
        <div
          ref={trackRef}
          className={s['pages']}
          role="group"
          aria-label={label}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a row that scrolls has to take the focus
          tabIndex={0}
        >
          {pictures.map((picture, i) => (
            <div
              key={picture.src}
              className={s['page']}
              data-closes=""
              role="group"
              aria-roledescription={words.slide}
              aria-label={words.outOf(i + 1, count)}
            >
              <picture>
                {(picture.sources ?? []).map((source) => (
                  <source
                    key={source.src}
                    srcSet={source.src}
                    type={source.type}
                    media={source.media}
                  />
                ))}
                {/* Not loaded before it is near: what is not drawn waits */}
                <img src={picture.src} alt={picture.alt} loading="lazy" />
              </picture>
              {picture.caption === undefined ? null : (
                <p className={s['caption']}>{picture.caption}</p>
              )}
            </div>
          ))}
        </div>
        {count < 2 ? null : (
          <div className={s['turn']}>
            <IconButton
              icon={<ChevronLeftIcon />}
              className={s['arrow']}
              label={words.previous}
              size="l"
              aria-disabled={index <= 0 ? 'true' : undefined}
              onClick={() => step(-1)}
            />
            <IconButton
              icon={<ChevronRightIcon />}
              className={s['arrow']}
              label={words.next}
              size="l"
              aria-disabled={index >= count - 1 ? 'true' : undefined}
              onClick={() => step(1)}
            />
          </div>
        )}
      </dialog>
    </div>
  );
}

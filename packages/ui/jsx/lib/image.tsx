/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, ExpandIcon, ImageIcon } from '#icons';
import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { command } from '../command';
import { Icon } from '../icon';
import { useWords } from './context';
import { useDecoded, type ImageDecode } from './imageDecode';
import { useKeptFocus } from './keepFocus';
import { useChange } from './useChange';

import m from '../../src/motion.module.css';
import s from './image.module.css';

export type ImageProps = {
  src: string;
  /** What the picture shows, in words: `Two cups on a table`. `''` only where it adds nothing to the text beside it. */
  alt: string;
  /** Width by height of the box: `16 / 9`, `1`. The room is kept while the picture loads. */
  ratio?: number;
  /** In a box with a `ratio`: `cover` fills it and cuts the edges, `contain` shows all of the picture. */
  fit?: 'cover' | 'contain';
  /** The size of the file in pixels. With both, the room is kept without a `ratio`, and nothing is cut. */
  width?: number;
  height?: number;
  /**
   * The same picture in other formats, the best first: `[{ src: 'hills.avif', type: 'image/avif' }]`.
   * The browser takes the first it can show, and `src` when it knows none of them.
   */
  sources?: readonly ImageSource[];
  /** The same picture in other sizes, as in `<img srcset>`. */
  srcSet?: string;
  /** How wide it is shown, as in `<img sizes>`. */
  sizes?: string;
  /** Loads at once: for the main picture at the top of a page. The others load when they come near the window. */
  eager?: boolean;
  /** A line below the picture: where it is from, what to notice. */
  caption?: ReactNode;
  /** A press shows the picture as large as the window allows. Escape, the button or a press beside it closes. */
  zoom?: boolean;
  /** A larger file for that. It loads only when asked for. */
  zoomSrc?: string;
  /** Shown in the box when the picture cannot be loaded. Left out, an icon and the `alt`. */
  fallback?: ReactNode;
  /** For formats the browser cannot show, as HEIC or TIFF: asked only when the picture failed, it gives a file the browser can show. */
  decode?: ImageDecode;
  onLoad?: () => void;
  onError?: () => void;
  /** With it, a button under the `alt` tries the same file again, and tells the app. */
  onRetry?: () => void;
  /** The name of that button: `Try again`. */
  retryLabel?: string;
  /** The name of the button that shows it large: `Enlarge`. */
  zoomLabel?: string;
  /** The name of the button that closes the large picture: `Close`. */
  closeLabel?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

export type ImageSource = {
  /** One file, or several sizes as in `<source srcset>`. */
  src: string;
  /** The format, which lets the browser skip a file it cannot show: `image/avif`, `image/webp`. */
  type?: string;
  /** Only for windows that match, as in `<source media>`: `(min-width: 600px)`. */
  media?: string;
};

/** The img in a `<picture>` with the other formats before it, where there are any. */
function inPicture(sources: readonly ImageSource[] | undefined, img: ReactElement) {
  if (sources === undefined || sources.length === 0) return img;
  return (
    <picture className={s['formats']}>
      {sources.map((source) => (
        <source key={source.src} srcSet={source.src} type={source.type} media={source.media} />
      ))}
      {img}
    </picture>
  );
}

type Loading = { src: string; is: 'loading' | 'failed' };

/** Which file is loading or failed, not a flag: another `src` gets its own try. */
function useLoading(src: string) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<Loading | undefined>(undefined);
  useEffect(() => {
    const ask = async (img: HTMLImageElement): Promise<void> => {
      try {
        await img.decode();
      } catch {
        setState({ src, is: 'failed' });
      }
    };
    const img = imgRef.current;
    if (img === null) return;
    // Only from here on: a page a server wrote shows the picture without client JavaScript
    // Unless it has failed already, before this ran
    if (!img.complete) setState((now) => (now?.src === src ? now : { src, is: 'loading' }));
    // It may have failed before anything listened. A drawing without a size is 0 wide too, so ask
    else if (img.naturalWidth === 0 && typeof img.decode === 'function') void ask(img);
  }, [src]);
  return { imgRef, is: state?.src === src ? state.is : undefined, setState };
}

/**
 * A picture that keeps its room while it loads, says so when it cannot be loaded, and can be shown
 * large. `alt` has to be written: it is what screen readers say, and what stands there without the file.
 */
export function Image(props: ImageProps) {
  const { src, alt, ratio, fit = 'cover', width, height, caption, zoom = false, className } = props;
  const words = useWords();
  const keptRef = useKeptFocus();
  const id = useId();
  const { imgRef, is: loading, setState } = useLoading(src);
  const decoded = useDecoded(src, props.decode);
  // A failed file goes to the app's decoder first, where there is one: only its failure is the picture's
  const waits = loading === 'failed' && props.decode !== undefined && !decoded.asked;
  const is = decoded.decoding || waits ? 'loading' : loading;
  useChange(loading, (now) => {
    if (now === 'failed' && !decoded.fail()) props.onError?.();
  });
  useChange(decoded.failed || undefined, () => props.onError?.());
  // The decoded file gets its own try
  useChange(decoded.url, () => setState(undefined));
  const img = inPicture(
    decoded.url === undefined ? props.sources : undefined,
    <img
      ref={imgRef}
      className={s['picture']}
      src={decoded.url ?? src}
      // In the button, the button has the name
      alt={zoom ? '' : alt}
      width={width}
      height={height}
      srcSet={decoded.url === undefined ? props.srcSet : undefined}
      sizes={props.sizes}
      loading={props.eager === true ? 'eager' : 'lazy'}
      decoding="async"
      onLoad={() => {
        setState(undefined);
        props.onLoad?.();
      }}
      onError={() => {
        setState({ src, is: 'failed' });
      }}
    />,
  );
  const enlarge = props.zoomLabel ?? words.enlarge;
  const box = (
    <div
      className={cx(
        s['image'],
        ratio !== undefined && s['has-ratio'],
        fit === 'contain' && s['is-contain'],
        is === 'loading' && s['is-loading'],
        caption === undefined && className,
      )}
      style={ratio === undefined ? undefined : { aspectRatio: String(ratio) }}
    >
      {is === 'failed' ? (
        <div ref={keptRef} className={s['failed']}>
          {props.fallback ?? [
            <Icon key="icon" name={ImageIcon} />,
            alt === '' ? null : <span key="alt">{alt}</span>,
            props.onRetry === undefined ? null : (
              <Button
                key="retry"
                size="s"
                onClick={() => {
                  decoded.again();
                  setState(undefined);
                  props.onRetry?.();
                }}
              >
                {props.retryLabel ?? words.retry}
              </Button>
            ),
          ]}
        </div>
      ) : zoom ? (
        <button
          type="button"
          className={s['zoom']}
          aria-label={alt === '' ? enlarge : `${alt}, ${enlarge}`}
          {...command(id)}
        >
          {img}
          <span className={s['hint']}>
            <Icon name={ExpandIcon} />
          </span>
        </button>
      ) : (
        img
      )}
      {zoom && is !== 'failed' ? (
        <Lightbox
          id={id}
          src={props.zoomSrc ?? src}
          sources={props.zoomSrc === undefined ? props.sources : undefined}
          alt={alt}
          label={alt === '' ? words.picture : alt}
          caption={caption}
          closeLabel={props.closeLabel ?? words.close}
        />
      ) : null}
    </div>
  );
  if (caption === undefined) return box;
  return (
    <figure className={cx(s['figure'], className)}>
      {box}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

type LightboxProps = {
  id: string;
  src: string;
  sources: readonly ImageSource[] | undefined;
  alt: string;
  label: string;
  caption: ReactNode;
  closeLabel: string;
};

/** The picture over the page, as large as the window allows. The browser opens and closes it. */
function Lightbox({ id, src, sources, alt, label, caption, closeLabel }: LightboxProps) {
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- a press beside the picture closes; the keys have Escape and the button
    <dialog
      id={id}
      className={cx(s['lightbox'], m['shows'])}
      aria-label={label}
      onClick={(e: { target: EventTarget | null; currentTarget: EventTarget | null }) => {
        if (e.target === e.currentTarget && e.target instanceof HTMLDialogElement) e.target.close();
      }}
    >
      <span className={s['close']}>
        <IconButton icon={<CloseIcon />} label={closeLabel} closes={id} size="l" />
      </span>
      <figure>
        {/* Not loaded before it is shown: what is not drawn waits */}
        {inPicture(sources, <img className={s['large']} src={src} alt={alt} loading="lazy" />)}
        {caption === undefined ? null : <figcaption>{caption}</figcaption>}
      </figure>
    </dialog>
  );
}

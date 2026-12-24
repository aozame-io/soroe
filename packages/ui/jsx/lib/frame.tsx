/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import type { LookProps } from '../look';
import { useWords } from './context';
import { FrameCover } from './frameCover';
import type { FrameScript } from './frameInject';
import { frameLink, type FrameLink } from './frameLink';
import { watchHeight } from './frameMeasure';
import { isOwnPage, isThere, pageIn, sandboxOf, type FrameSandbox } from './frameParts';
import { frameStyles } from './frameSize';
import { useFrameFocus } from './useFrameFocus';
import { useFrameHeight } from './useFrameHeight';
import { useFrameInject } from './useFrameInject';

import s from './frame.module.css';

export type FrameProps = Pick<LookProps, 'className'> & {
  /** What is in the frame, for screen readers: `Map of the office`. */
  title: string;
  /** The address of the page to show. */
  src?: string;
  /**
   * HTML to show instead of an address, as a page of its own: a mail, a preview. Its scripts do not
   * run and it cannot reach the page around it, unless `sandbox` says so.
   */
  html?: string;
  /** The height in pixels, or any CSS length. With `fit`: the height until the page inside has said its own. */
  height?: number | string;
  /** Width by height, instead of a height: `16 / 9`. */
  ratio?: number;
  /**
   * As tall as the page inside, also when that changes. Works by itself for `html` and for a page of
   * the same origin; a page of another origin has to call `connectParent` (`@soroe/ui/frame`).
   */
  fit?: boolean;
  /** With `fit`: never lower than this, in pixels. */
  minHeight?: number;
  /** With `fit`: never taller than this, in pixels. The page inside then scrolls. */
  maxHeight?: number;
  /**
   * The width the page inside is laid out at, in pixels: `1280`. Where the frame is narrower, the page
   * is shown smaller instead of being squeezed.
   */
  pageWidth?: number;
  /**
   * What the page inside may do. Without it, a page of another origin runs its scripts and forms as
   * itself, and cannot take the page around it elsewhere, open windows or start downloads; a page of
   * the app's own origin runs them, but not as itself; `html` may do nothing. `false` takes the sandbox
   * away. A page of the app's own origin can take off a sandbox that has both `allow-scripts` and
   * `allow-same-origin`: say `false` for one that the app trusts.
   */
  sandbox?: readonly FrameSandbox[] | false;
  /** The device features the page inside may use, as the `allow` attribute: `fullscreen; clipboard-write`. */
  allow?: string;
  referrerPolicy?: ReferrerPolicy;
  /** `eager` loads it with the page. Otherwise it loads when it comes near the screen. */
  loading?: 'lazy' | 'eager';
  /**
   * Shown until the user asks for the frame: nothing is loaded before, so the other site learns nothing
   * about the visit. A picture, or `true` for the button alone.
   */
  poster?: ReactNode;
  /**
   * After this many milliseconds without the page, the frame says so and offers to try again. `0`
   * waits for ever. It cannot see a site that refuses to be framed: use `awaitLink` for that.
   */
  timeout?: number;
  /** The link to the page inside, from `useFrameLink`. */
  link?: Pick<FrameLink, 'attach' | 'inject'>;
  /**
   * CSS for the page inside. It gets into `html`, into a page the app can read, and into a page that
   * takes it (`connectParent({ takes: ['css'] })`). No other page can be given any.
   */
  css?: string;
  /**
   * Gives the page inside the theme of where the frame is: light or dark, and the colors and sizes as
   * `--soroe-*` properties, for its CSS to use. For the same pages as `css` (`takes: ['theme']`).
   */
  theme?: boolean;
  /**
   * Functions to run in the page inside when it has come, each made by `frameScript(fn, ...args)`. In
   * `html` they run only where `sandbox` has `allow-scripts`; a page of another origin has to take
   * them (`takes: ['scripts']`).
   */
  scripts?: readonly FrameScript[];
  /**
   * The page counts as there only once it has connected (`connectParent` inside). This is the one way
   * to notice a page that the browser did not show.
   */
  awaitLink?: boolean;
  /** The words when the page did not come, instead of the frame's own. */
  fallback?: ReactNode;
  onLoad?: () => void;
  /** The page did not come in time. */
  onError?: () => void;
  /** The user asked to try again. The frame loads the page again by itself. */
  onRetry?: () => void;
};

type Phase = 'poster' | 'idle' | 'loading' | 'shown' | 'failed';

/**
 * Another page inside this one: an `<iframe>` with a safe start, a size that fits, and words for when it
 * is slow or does not come.
 */
export function Frame({
  title,
  src,
  html,
  height,
  ratio,
  fit = false,
  minHeight,
  maxHeight,
  pageWidth,
  sandbox,
  allow,
  referrerPolicy,
  loading = 'lazy',
  poster,
  timeout = 15_000,
  link,
  css,
  theme = false,
  scripts,
  awaitLink = false,
  fallback,
  onLoad,
  onError,
  onRetry,
  className,
}: FrameProps) {
  const words = useWords();
  const hasPoster = poster !== undefined && poster !== null && poster !== false;
  const [phase, setPhase] = useState<Phase>(hasPoster ? 'poster' : 'idle');
  /** Goes up with each new try: a new iframe. */
  const [round, setRound] = useState(0);
  const { height: measured, grow, reset } = useFrameHeight();
  const [boxWidth, setBoxWidth] = useState<number | undefined>(undefined);
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const isFocused = useFrameFocus(frameRef);
  /** The round whose page has arrived. */
  const loadedRef = useRef(-1);
  const wantsFocusRef = useRef(false);
  const ownLink = useMemo(() => frameLink(), []);
  const liveRef = useRef({ onError, awaitLink });
  liveRef.current = { onError, awaitLink };
  const isDrawn = phase !== 'poster';
  // HTML is there at once, and nothing of it can fail to come
  const isWatched = src !== undefined || awaitLink;

  // Waiting: from the first draw in a browser, or from the press on the poster
  useEffect(() => {
    const frame = frameRef.current;
    if (phase === 'idle') {
      const isLoaded = loadedRef.current === round && !awaitLink;
      if (!isWatched || isLoaded || (frame !== null && !awaitLink && isThere(frame, src)))
        setPhase('shown');
      else setPhase('loading');
      return undefined;
    }
    if (phase !== 'loading' || frame === null || timeout <= 0) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = (): void => {
      timer ??= setTimeout(() => {
        setPhase('failed');
        liveRef.current.onError?.();
      }, timeout);
    };
    // A frame far down the page has not begun: the time counts from when it is near the screen
    const watcher =
      loading === 'lazy' && !hasPoster && typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) start();
          })
        : undefined;
    if (watcher === undefined) start();
    else watcher.observe(frame);
    return () => {
      clearTimeout(timer);
      watcher?.disconnect();
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- only a new wait starts the clock again
  }, [phase, round]);

  // The link, also without one from the app: a page of another origin says its height over it
  useEffect(() => {
    const frame = frameRef.current;
    const used = link ?? ownLink;
    if (!isDrawn || frame === null) return undefined;
    used.attach(frame, {
      onHeight: grow,
      onConnect: () => {
        if (liveRef.current.awaitLink) setPhase('shown');
      },
    });
    return () => used.attach(null);
  }, [link, ownLink, isDrawn, round, grow]);

  // A page the app can read is measured from here, also when a picture or a typeface comes late
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    const frame = frameRef.current;
    const page = frame === null ? undefined : pageIn(frame);
    return fit && page !== undefined ? watchHeight(page, grow) : undefined;
  }, [fit, loads, round, isDrawn, grow]);
  const wanted = { html, css, theme, scripts };
  const written = useFrameInject(boxRef, link ?? ownLink, wanted, `${loads}/${round}`);

  // Shown smaller: by how much depends on the room the frame has
  useEffect(() => {
    const box = boxRef.current;
    if (pageWidth === undefined || box === null || typeof ResizeObserver !== 'function')
      return undefined;
    const observer = new ResizeObserver(() => setBoxWidth(box.clientWidth));
    observer.observe(box);
    setBoxWidth(box.clientWidth);
    return () => observer.disconnect();
  }, [pageWidth]);

  // After the press on the poster, the focus goes on to what the press brought
  useEffect(() => {
    if (!wantsFocusRef.current || frameRef.current === null) return;
    wantsFocusRef.current = false;
    frameRef.current.focus();
  }, [phase]);

  const styles = frameStyles({
    height,
    ratio,
    fit,
    measured,
    minHeight,
    maxHeight,
    pageWidth,
    boxWidth,
  });
  const again = (): void => {
    reset();
    setRound(round + 1);
    setPhase('loading');
    onRetry?.();
  };
  return (
    <div
      ref={boxRef}
      className={cx(s['frame'], className)}
      style={styles.box}
      aria-busy={phase === 'loading' ? 'true' : undefined}
    >
      {isDrawn ? (
        <iframe
          key={round}
          ref={frameRef}
          title={title}
          {...(written === undefined ? { src } : { srcDoc: written })}
          sandbox={sandboxOf(sandbox, html !== undefined, fit, isOwnPage(src))}
          allow={allow}
          referrerPolicy={referrerPolicy}
          loading={hasPoster ? 'eager' : loading}
          className={isFocused ? s['is-focused'] : undefined}
          style={styles.frame}
          onLoad={() => {
            loadedRef.current = round;
            setLoads((count) => count + 1);
            if (!awaitLink) setPhase('shown');
            onLoad?.();
          }}
        />
      ) : (
        <button
          type="button"
          className={s['poster']}
          onClick={() => {
            wantsFocusRef.current = true;
            setPhase(isWatched ? 'loading' : 'shown');
          }}
        >
          <span className={s['picture']}>{poster}</span>
          <span className={s['start']}>{words.frameLoad(title)}</span>
        </button>
      )}
      <FrameCover phase={phase} src={src} fallback={fallback} onRetry={again} />
    </div>
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { useWords } from './context';
import { useKeptFocus } from './keepFocus';
import { VisuallyHidden } from './layout';
import { isBusy, isShown, type MoreProps } from './moreParts';
import { Spinner } from './progress';

import s from './loadMore.module.css';

/**
 * The end of a list that loads part by part: it asks for more, and shows that more is coming, that
 * it failed, or that there is no more. `count` is how many items are there.
 */
export function MoreRow(props: MoreProps & { count: number }) {
  const { onLoadMore, more = 'scroll', loading, error, onRetry, noMore, count } = props;
  const words = useWords();
  const endRef = useRef<HTMLDivElement>(null);
  const keptRef = useKeptFocus();
  const askRef = useRef(onLoadMore);
  const beforeRef = useRef(count);
  /** An error after the user asked again is said at once. */
  const [isAsked, setIsAsked] = useState(false);
  const [said, setSaid] = useState('');
  const isLoading = isBusy(props);
  const hasError = isShown(error);
  const isWatching =
    more === 'scroll' && onLoadMore !== undefined && !isLoading && !hasError && count > 0;
  useEffect(() => {
    askRef.current = onLoadMore;
  }, [onLoadMore]);
  // Watched anew after each part: a part that does not fill the window is followed by the next
  useEffect(() => {
    const end = endRef.current;
    if (!isWatching || end === null || typeof IntersectionObserver === 'undefined')
      return undefined;
    const watcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) askRef.current?.();
      },
      { rootMargin: '200px' },
    );
    watcher.observe(end);
    return () => watcher.disconnect();
  }, [isWatching, count]);
  useEffect(() => {
    const before = beforeRef.current;
    beforeRef.current = count;
    if (before > 0 && count > before) setSaid(words.more(count - before));
    if (count !== before) setIsAsked(false);
  }, [count, words]);

  const loadingText = typeof loading === 'string' ? loading : words.loading;
  const ask = (again: (() => void) | undefined): void => {
    setIsAsked(true);
    setSaid('');
    again?.();
  };
  let shown: ReactNode = null;
  const canAsk = more === 'button' && onLoadMore !== undefined && count > 0;
  if (hasError || canAsk || (isAsked && isLoading)) {
    const again = hasError ? onRetry : onLoadMore;
    const role = isAsked ? 'alert' : 'status';
    // One button for asking and for trying again, so that the focus stays on it
    shown = (
      <div key="ask" ref={keptRef} className={s['row']} role={hasError ? role : undefined}>
        {hasError ? <span key="why">{error}</span> : null}
        {again === undefined ? null : (
          <Button key="ask" busy={isLoading} onClick={() => ask(again)}>
            {hasError ? words.retry : words.loadMore}
          </Button>
        )}
      </div>
    );
  } else if (isLoading) {
    shown = (
      <div key="wait" className={cx(s['row'], s['is-late'])} aria-hidden="true">
        <Spinner size="s" />
        <span>{loadingText}</span>
      </div>
    );
  } else if (onLoadMore === undefined && count > 0 && isShown(noMore)) {
    shown = <div className={s['row']}>{noMore}</div>;
  }
  return (
    <div className={s['more']}>
      <div ref={endRef} className={s['end']} />
      {shown}
      <VisuallyHidden status>{isLoading ? loadingText : hasError ? '' : said}</VisuallyHidden>
    </div>
  );
}

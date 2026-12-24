/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Link } from '../link';
import { useWords } from './context';
import { isWeb } from './frameParts';
import { useKeptFocus } from './keepFocus';
import { Spinner } from './progress';

import s from './frame.module.css';

/** What lies over a frame while its page is on the way, and when it did not come. */
export function FrameCover({
  phase,
  src,
  fallback,
  onRetry,
}: {
  phase: string;
  src: string | undefined;
  fallback: ReactNode;
  onRetry: () => void;
}) {
  const words = useWords();
  const [waitRef, keptRef] = [useKeptFocus(), useKeptFocus()];
  if (phase === 'loading')
    return (
      <div key="loading" ref={waitRef} className={cx(s['cover'], s['is-loading'])} role="status">
        <Spinner />
        {words.loading}
      </div>
    );
  if (phase !== 'failed') return null;
  return (
    <div key="failed" ref={keptRef} className={cx(s['cover'], s['is-failed'])}>
      <div role="status">{fallback ?? words.frameFailed}</div>
      <div className={s['actions']}>
        <Button size="s" onClick={onRetry}>
          {words.retry}
        </Button>
        {isWeb(src) ? (
          <Link href={src} target="_blank" rel="noopener noreferrer">
            {words.frameOpen}
          </Link>
        ) : null}
      </div>
    </div>
  );
}

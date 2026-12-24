/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useState } from '#jsx';

import { cx } from '../../src/dom';
import { useWords } from './context';
import { VisuallyHidden } from './layout';

import s from './pageProgress.module.css';

/** As long as the line waits (`--soroe-motion-wait`): what is not seen is not said either. */
const WAIT_MS = 300;

export type PageProgressProps = {
  /** The next page is on its way. */
  busy: boolean;
  /** What screen readers hear, when `Loading` says too little: `Loading the page`. */
  label?: string;
  className?: string | undefined;
};

/**
 * A line that runs along the top of the window while the app goes to another page. Put it once in the
 * layout and leave it there. It shows after 0.3 seconds, so a quick page does not flicker.
 */
export function PageProgress({ busy, label, className }: PageProgressProps) {
  const words = useWords();
  const [isLong, setIsLong] = useState(false);
  useEffect(() => {
    if (!busy) return undefined;
    const timer = setTimeout(() => setIsLong(true), WAIT_MS);
    return () => {
      clearTimeout(timer);
      setIsLong(false);
    };
  }, [busy]);
  return (
    <>
      <div className={cx(s['line'], busy && s['is-busy'], className)} aria-hidden="true" />
      <VisuallyHidden status>{isLong ? (label ?? words.loading) : null}</VisuallyHidden>
    </>
  );
}

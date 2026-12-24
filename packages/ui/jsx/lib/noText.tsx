/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import type { LoadState } from './loadState';

import s from './textViewer.module.css';

/** What a viewer of text shows while it has none: that it is on its way, did not come, or is empty. */
export function NoText(props: {
  state: LoadState;
  onRetry?: (() => void) | undefined;
  className?: string | undefined;
}): ReactNode {
  const { state, onRetry, className } = props;
  const words = useWords();
  return (
    <div className={cx(s['viewer'], s['is-bare'], className)} aria-busy={state.busy}>
      {state.said === null ? (
        <p className={s['none']}>{words.emptyFile}</p>
      ) : (
        <LoadLine state={state} onRetry={onRetry} block />
      )}
      <VisuallyHidden status>{state.said}</VisuallyHidden>
    </div>
  );
}

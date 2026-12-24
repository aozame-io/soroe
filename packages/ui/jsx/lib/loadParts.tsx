/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CircleXIcon } from '#icons';
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button } from '../button';
import { Icon } from '../icon';
import { useWords } from './context';
import { useKeptFocus } from './keepFocus';
import type { LoadState } from './loadState';
import { Spinner } from './progress';

import s from './loadParts.module.css';

export type LoadingProps = {
  /** What is on its way, when `Loading` says too little: `Loading the members`. */
  children?: ReactNode;
  /** Shows at once. Else it waits 0.3 seconds, so that a quick answer does not flicker. */
  now?: boolean;
  /** In the middle of the room it has, for a card or a panel that has nothing else yet. */
  block?: boolean;
  className?: string | undefined;
};

/**
 * Says that content is on its way, where the content will be. Screen readers hear it at once. For
 * what the user did, such as saving, use the `busy` of the `Button`.
 */
export function Loading({ children, now = false, block = false, className }: LoadingProps) {
  const words = useWords();
  const ref = useKeptFocus();
  return (
    <div
      ref={ref}
      className={cx(s['load'], block && s['is-block'], !now && s['is-late'], className)}
    >
      <Spinner />
      <span role="status">{children ?? words.loading}</span>
    </div>
  );
}

export type LoadErrorProps = {
  /** What could not be fetched, for the user: `The members could not be loaded.` */
  children: ReactNode;
  /** Shows the button that tries again, and is called when it is pressed. */
  onRetry?: (() => void) | undefined;
  /** The words of that button: `Try again`. */
  retryLabel?: string;
  /** In the middle of the room it has. */
  block?: boolean;
  /** Interrupts a screen reader. Only when it is the answer to what the user just did. */
  alert?: boolean;
  className?: string | undefined;
};

/**
 * Says that a part of the page could not be fetched, where it would be, with a way to try again. The
 * rest of the page goes on working. For a whole page use `ErrorPage`.
 */
export function LoadError(props: LoadErrorProps) {
  const words = useWords();
  const { children, onRetry, retryLabel = words.retry, block = false, alert = false } = props;
  const ref = useKeptFocus();
  return (
    <div
      ref={ref}
      className={cx(s['load'], s['is-error'], block && s['is-block'], props.className)}
    >
      <Icon name={CircleXIcon} />
      <span role={alert ? 'alert' : 'status'}>{children}</span>
      {onRetry === undefined ? null : (
        <Button size="s" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export type LoadLineProps = {
  state: LoadState;
  onRetry?: (() => void) | undefined;
  /** In place of the content, when there is none yet. */
  block?: boolean;
  /** Beside other things in a row, such as a title: it takes no room of its own. */
  inline?: boolean;
  /** In a row that the arrows go to, where Enter presses the button: Tab passes it. */
  inRow?: boolean;
};

/**
 * The line a component shows for its `loading` and `error`. It has no role: the component says the
 * words itself, in its one `status`.
 */
export function LoadLine(props: LoadLineProps) {
  const { state, onRetry, block = false, inline = false, inRow = false } = props;
  const words = useWords();
  const ref = useKeptFocus();
  if (state.said === null) return null;
  return (
    <div
      // Another one while it loads again: the focus goes on to it from the button
      key={state.isFailed ? 'failed' : 'loading'}
      ref={ref}
      className={cx(
        s['load'],
        state.isFailed ? s['is-error'] : s['is-late'],
        block && s['is-block'],
        inline && s['is-inline'],
        inRow && s['is-row'],
      )}
    >
      {state.isFailed ? <Icon name={CircleXIcon} /> : <Spinner />}
      <span>{state.said}</span>
      {state.isFailed && onRetry !== undefined ? (
        <Button size="s" onClick={onRetry} {...(inRow ? { tabIndex: -1 } : {})}>
          {words.retry}
        </Button>
      ) : null}
    </div>
  );
}

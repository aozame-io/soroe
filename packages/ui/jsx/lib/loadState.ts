/** What the components that show fetched content share: the names, and what counts before what. */
import type { ReactNode } from '#jsx';

import type { Words } from './words';

/** What every component that shows fetched content takes, under the same names. */
export type LoadProps = {
  /**
   * The content is on its way. `true` says `Loading`, a text says that instead: `Searching`. It
   * shows after 0.3 seconds, so that a quick answer does not flicker. What is already there stays.
   */
  loading?: boolean | string | undefined;
  /**
   * The content could not be fetched: the sentence for the user. It shows in place of the content,
   * or after what is already there.
   */
  error?: ReactNode;
  /** Shows `Try again` beside the `error`, and is called when it is pressed. */
  onRetry?: (() => void) | undefined;
};

const isShown = (node: ReactNode): boolean => node !== undefined && node !== null && node !== false;

/**
 * What a component does with its `loading` and `error`. An error counts before loading: while a new
 * try is under way, the app takes the error away.
 */
export function loadState(words: Words, { loading, error }: LoadProps) {
  const isFailed = isShown(error);
  const isLoading = !isFailed && loading !== undefined && loading !== false;
  const said: ReactNode = isFailed
    ? error
    : isLoading
      ? loading === true
        ? words.loading
        : loading
      : null;
  return {
    isFailed,
    isLoading,
    /** For `aria-busy` of what the content goes into. */
    busy: isLoading ? ('true' as const) : undefined,
    /** The words, for the line and for the one `status` of the component. Null: nothing to say. */
    said,
  };
}

export type LoadState = ReturnType<typeof loadState>;

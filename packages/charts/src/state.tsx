/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';
import { LoadError, Loading } from '#soroe-ui';

import type { ChartProps } from './frame';

/** What the charts without axes take while their numbers are fetched. */
export type StateProps = {
  /**
   * The numbers are on their way: `true`, or the words to say it with. What is already there stays,
   * and the words are below.
   */
  loading?: boolean | string | undefined;
  /** The numbers could not be fetched: the sentence for the user. It counts before `loading`. */
  error?: ReactNode;
  /** Shows `Try again` beside the `error`, and is called when it is pressed. */
  onRetry?: (() => void) | undefined;
  /** What shows when there are no numbers, and nothing is loading or failed. */
  empty?: ReactNode;
};

export const isShown = (node: ReactNode): boolean =>
  node !== undefined && node !== null && node !== false && node !== '';

/** For `aria-busy` of what the numbers go into. */
export const busyOf = ({
  loading,
  error,
}: Pick<ChartProps, 'loading' | 'error'>): 'true' | undefined =>
  isShown(loading) && !isShown(error) ? 'true' : undefined;

/** What there is to say of the numbers that are not there, or not all there. */
export function stateOf(
  { loading, error, onRetry }: Pick<ChartProps, 'loading' | 'error' | 'onRetry'>,
  isAlone: boolean,
): ReactNode {
  if (isShown(error))
    return (
      <LoadError block={isAlone} onRetry={onRetry}>
        {error}
      </LoadError>
    );
  if (loading === undefined || loading === false) return null;
  return <Loading block={isAlone}>{loading === true ? undefined : loading}</Loading>;
}

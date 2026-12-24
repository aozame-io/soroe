/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';
import { LoadError, Loading } from '#soroe-ui';

import type { ChartProps } from './frame';

export const isShown = (node: ReactNode): boolean =>
  node !== undefined && node !== null && node !== false && node !== '';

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

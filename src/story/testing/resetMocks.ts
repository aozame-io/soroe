import type { Parameters } from '../../shared/types';
import { clearAllMocks, isMockFunction, resetAllMocks, restoreAllMocks } from './spy';

/**
 * Before each render, like Storybook's `parameters.test`: `restoreMocks` (default), `clearMocks`
 * or `mockReset`.
 */
export function resetMocks(parameters: Parameters, args: Record<string, unknown> = {}): void {
  const test: unknown = parameters['test'];
  const opts = typeof test === 'object' && test !== null ? test : {};
  if ('mockReset' in opts && opts.mockReset === true) resetAllMocks();
  else if ('clearMocks' in opts && opts.clearMocks === true) clearAllMocks();
  else if (!('restoreMocks' in opts) || opts.restoreMocks !== false) restoreAllMocks();
  Object.entries(args).forEach(([key, value]) => {
    if (isMockFunction(value) && value.getMockName() === 'vi.fn()') value.mockName(key);
  });
}

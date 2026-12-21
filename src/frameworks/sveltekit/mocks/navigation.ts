/** `$app/navigation`: navigation calls are spies (Actions panel, `play` assertions); lifecycle hooks never fire. */
import { action } from '../../shared';

export const goto = action(
  'sveltekit.goto',
  (_url: string | URL, _options?: Record<string, unknown>) => Promise.resolve(),
);
export const invalidate = action('sveltekit.invalidate', (_resource: unknown) => Promise.resolve());
export const invalidateAll = action('sveltekit.invalidateAll', () => Promise.resolve());
export const refreshAll = action('sveltekit.refreshAll', (_options?: unknown) => Promise.resolve());
export const preloadData = action('sveltekit.preloadData', (_href: string) =>
  Promise.resolve({ type: 'loaded' as const, status: 200, data: {} }),
);
export const preloadCode = action('sveltekit.preloadCode', (..._paths: string[]) =>
  Promise.resolve(),
);
export const pushState = action<[url: string | URL, state: unknown]>('sveltekit.pushState');
export const replaceState = action<[url: string | URL, state: unknown]>('sveltekit.replaceState');

export function beforeNavigate(_fn: (navigation: unknown) => void): void {
  // Nothing to do in the catalog.
}
export function afterNavigate(_fn: (navigation: unknown) => void): void {
  // Nothing to do in the catalog.
}
export function onNavigate(_fn: (navigation: unknown) => unknown): void {
  // Nothing to do in the catalog.
}
export function disableScrollHandling(): void {
  // Nothing to do in the catalog.
}

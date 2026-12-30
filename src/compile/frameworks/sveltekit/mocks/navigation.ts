/**
 * `$app/navigation` (and `@soroe/soroe/sveltekit/navigation.mock`), as Storybook's SvelteKit
 * framework mocks it (src/mocks/app/navigation.ts): every export is a spy. The calls that navigate
 * or reload are named `$app/navigation::<name>` and show up in the Actions panel; give them an
 * implementation with `mocked(goto).mockImplementation(...)` in `beforeEach`. The catalog never
 * navigates: `beforeNavigate`, `onNavigate` and `snapshot` never call back, `afterNavigate` calls
 * back once when the component mounts.
 */
import { onMount } from 'svelte';

import { fn } from '../../../../story/testing/spy';
import { action } from '../../shared';
import { noteConfiguration, noteMockSet } from './docsIsolation';

type Url = string | URL;

type NavigationTarget = {
  params?: Record<string, string> | null;
  route?: { id: string | null };
  url: URL;
};

/** The argument of an `afterNavigate` callback. */
export type AfterNavigate = {
  type: 'enter' | 'form' | 'link' | 'goto' | 'popstate';
  from: NavigationTarget | null;
  to: NavigationTarget | null;
  shallow: boolean;
  willUnload: false;
  delta?: number;
  complete: Promise<void>;
};

const name = (n: string): string => `$app/navigation::${n}`;

export const goto = action(name('goto'), (_url: Url, _opts?: Record<string, unknown>) =>
  Promise.resolve(),
);
export const invalidate = action(name('invalidate'), (_resource: Url | ((url: URL) => boolean)) =>
  Promise.resolve(),
);
export const invalidateAll = action(name('invalidateAll'), () => Promise.resolve());
export const refreshAll = action(name('refreshAll'), (_opts?: { includeLoadFunctions?: boolean }) =>
  Promise.resolve(),
);
export const preloadData = action(name('preloadData'), (_href: string) =>
  Promise.resolve({ type: 'loaded' as const, status: 200, data: {} }),
);
export const preloadCode = action(name('preloadCode'), (_pathname: string) => Promise.resolve());
export const pushState = action<[url: Url, state: Record<string, unknown>]>(name('pushState'));
export const replaceState = action<[url: Url, state: Record<string, unknown>]>(
  name('replaceState'),
);
export const disableScrollHandling = action<[]>(name('disableScrollHandling'));

// Called while a component initializes, so not named: mounting a component logs nothing
export const beforeNavigate = fn<(callback: (navigation: unknown) => void) => void>(() => {
  // The catalog never navigates
});
export const onNavigate = fn<(callback: (navigation: unknown) => unknown) => void>(() => {
  // The catalog never navigates
});
export const snapshot = fn<
  (options: { capture: () => unknown; restore: (value: unknown) => void }) => void
>(() => {
  // The catalog never navigates
});

function defaultAfterNavigate(): AfterNavigate {
  return {
    type: 'enter',
    from: null,
    to: null,
    shallow: false,
    willUnload: false,
    complete: Promise.resolve(),
  };
}

let afterNavigation = defaultAfterNavigate();

/**
 * Sets the navigation that `afterNavigate` callbacks receive when the component mounts, merged into
 * the default (an `enter` navigation from nowhere). Call it in `beforeEach`; the framework resets
 * it before every story.
 */
export function setAfterNavigate(navigation: Partial<AfterNavigate>): void {
  noteMockSet();
  afterNavigation = { ...defaultAfterNavigate(), ...navigation };
}

/** Like SvelteKit on the first page load: calls back once, after the component has mounted. */
export const afterNavigate = fn((listener: (navigation: AfterNavigate) => void) => {
  const navigation = afterNavigation;
  onMount(() => {
    listener(navigation);
  });
});

/** Called instead of navigating when a link in the story is clicked (see ../preview.ts). */
export const link = action<[href: string, event: MouseEvent]>(name('link'));

noteConfiguration(
  goto,
  invalidate,
  invalidateAll,
  refreshAll,
  preloadData,
  preloadCode,
  pushState,
  replaceState,
  disableScrollHandling,
  beforeNavigate,
  onNavigate,
  snapshot,
  afterNavigate,
  link,
);

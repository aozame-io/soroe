/**
 * `$app/state` (SvelteKit 2.12+), as Storybook's SvelteKit framework mocks it
 * (static/app-state-mock.svelte.js): `page`, `navigating` and `updated` are reactive and writable.
 * Set them in `beforeEach` (or in `play`, which re-renders the component); the framework's
 * `beforeEach` (../preview.ts) resets them before every story. Compiled as a rune module by the
 * SvelteKit plugin.
 */
import { fn } from '../../../../story/testing/spy';
import { noteConfiguration, noteMockSet } from './docsIsolation';

export type Page = {
  url: URL;
  params: Record<string, string>;
  route: { id: string | null };
  status: number;
  error: { message: string } | null;
  data: Record<string, unknown>;
  form: unknown;
  state: Record<string, unknown>;
};

type NavigationTarget = {
  params?: Record<string, string> | null;
  route?: { id: string | null };
  url: URL;
};

export type Navigating = {
  from: NavigationTarget | null;
  to: NavigationTarget | null;
  type: 'form' | 'leave' | 'link' | 'goto' | 'popstate' | null;
  willUnload: boolean | null;
  delta: number | null;
  complete: Promise<void> | null;
};

/** A function, so a story that writes into `page.data` doesn't change the next story's defaults. */
function defaultPage(): Page {
  return {
    data: {},
    form: null,
    error: null,
    params: {},
    route: { id: null },
    state: {},
    status: -1,
    url: new URL(globalThis.location.origin),
  };
}

function defaultNavigating(): Navigating {
  return { from: null, to: null, type: null, willUnload: null, delta: null, complete: null };
}

/** The fields of `page` set since the last reset: `pageDefaultsChanged` looks at the others. */
const replaced = new Set<PropertyKey>();

/** Reports every field that is set, so a docs page notices stories that share the mocks. */
function noted<T extends object>(state: T, onSet?: (key: PropertyKey) => void): T {
  return new Proxy(state, {
    set(target, key, value: unknown): boolean {
      noteMockSet();
      onSet?.(key);
      return Reflect.set(target, key, value);
    },
  });
}

// One `$state` object per export, so writes to any field re-render the components that read it
const pageState: Page = $state(defaultPage());
const navigatingState: Navigating = $state(defaultNavigating());
const check = fn(() => Promise.resolve(updatedState.current));
noteConfiguration(check);
const updatedState: { current: boolean; check: () => Promise<boolean> } = $state({
  current: false,
  check,
});

export const page: Page = noted(pageState, (key) => {
  replaced.add(key);
});
export const navigating: Navigating = noted(navigatingState);
export const updated: typeof updatedState = noted(updatedState);

/** Back to the defaults. The framework calls it before every story. */
export function resetAppState(): void {
  Object.assign(page, defaultPage());
  Object.assign(navigating, defaultNavigating());
  updated.current = false;
  replaced.clear();
}

/** Whether something was written into a default value of `page` (`page.data.user = user`). */
export function pageDefaultsChanged(): boolean {
  const changed: Record<string, () => boolean> = {
    data: () => Object.keys(pageState.data).length > 0,
    params: () => Object.keys(pageState.params).length > 0,
    state: () => Object.keys(pageState.state).length > 0,
    route: () => pageState.route.id !== null,
    url: () => pageState.url.href !== defaultPage().url.href,
  };
  return Object.entries(changed).some(([key, test]) => !replaced.has(key) && test());
}

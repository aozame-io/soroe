/**
 * `$app/state` (SvelteKit 2.12+), as Storybook's SvelteKit framework mocks it
 * (static/app-state-mock.svelte.js): `page`, `navigating` and `updated` are reactive and writable.
 * Set them in `beforeEach` (or in `play`, which re-renders the component); the framework's
 * `beforeEach` (../preview.ts) resets them before every story. Compiled as a rune module by the
 * SvelteKit plugin.
 */
import { fn } from '../../../spy';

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

// One `$state` object per export, so writes to any field re-render the components that read it
export const page: Page = $state(defaultPage());
export const navigating: Navigating = $state(defaultNavigating());
export const updated: { current: boolean; check: () => Promise<boolean> } = $state({
  current: false,
  check: fn(() => Promise.resolve(updated.current)),
});

/** Back to the defaults. The framework calls it before every story. */
export function resetAppState(): void {
  Object.assign(page, defaultPage());
  Object.assign(navigating, defaultNavigating());
  updated.current = false;
}

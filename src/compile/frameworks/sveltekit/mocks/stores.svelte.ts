/**
 * `$app/stores` (the store API that older SvelteKit code uses): `page`, `navigating` and `updated`
 * follow `$app/state`, so a story sets them the same way (in `beforeEach`).
 */
import { readable } from 'svelte/store';

import {
  navigating as navigatingState,
  page as pageState,
  updated as updatedState,
} from './state.svelte';

/** A store that reads `read()` again whenever the `$state` it reads changes. */
function follow<T>(read: () => T) {
  return readable(read(), (set) =>
    $effect.root(() => {
      $effect(() => {
        set(read());
      });
    }),
  );
}

export const page = follow(() => ({ ...pageState }));
export const navigating = follow(() =>
  navigatingState.type === null ? null : { ...navigatingState },
);
export const updated = { ...follow(() => updatedState.current), check: () => updatedState.check() };

export function getStores() {
  return { page, navigating, updated };
}

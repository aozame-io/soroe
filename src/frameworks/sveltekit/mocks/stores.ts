/** `$app/stores` (the store API older SvelteKit code uses): `page`, `navigating`, `updated`. */
import { readable, writable } from 'svelte/store';

import { onEnterStory } from '../../shared';
import { navigatingFromParameters, pageFromParameters, updatedFromParameters } from './page';

const pageStore = writable(pageFromParameters());
const navigatingStore = writable(navigatingFromParameters());
const updatedStore = writable(updatedFromParameters());

onEnterStory(() => {
  pageStore.set(pageFromParameters());
  navigatingStore.set(navigatingFromParameters());
  updatedStore.set(updatedFromParameters());
});

export const page = { subscribe: pageStore.subscribe };
export const navigating = { subscribe: navigatingStore.subscribe };
export const updated = {
  subscribe: updatedStore.subscribe,
  check: () => Promise.resolve(false),
};

export function getStores() {
  return { page, navigating, updated };
}

/** Kept for code that imports it; the catalog never reports a new version. */
export const version = readable('catalog');

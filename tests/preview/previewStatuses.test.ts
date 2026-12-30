/** `experimental_getStatusStore` in the preview: asks the manager for its state, sends changes, takes the manager's. */
import { expect, test } from 'bun:test';

import { experimental_getStatusStore } from '../../src/previewApi';
import type { Status } from '../../src/shared/status/statusStore';
import { connectBridge, dispatch, hub } from '../../src/story/run/hub';

const status = (storyId: string, typeId: string, value: Status['value']): Status => ({
  storyId,
  typeId,
  value,
  title: '',
  description: '',
});

test('the preview store syncs with the manager', () => {
  const posted: [string, unknown][] = [];
  // emitted before the bridge exists: queued, then sent
  const store = experimental_getStatusStore('acme/tests');
  connectBridge({
    post: (event, payload) => {
      posted.push([event, payload]);
    },
    navigate: () => undefined,
    rerender: () => undefined,
    context: () => undefined,
    entries: () => [],
    storyUrl: (id) => id,
  });
  expect(posted.map(([e]) => e)).toEqual(['UNIVERSAL_STORE:storybook/status:request']);

  // the manager's state arrives
  dispatch('UNIVERSAL_STORE:storybook/status', [
    { 'a--b': { m: status('a--b', 'm', 'status-value:new') } },
  ]);
  expect(Object.keys(store.getAll())).toEqual(['a--b']);

  // a local change goes to the manager, marked as the preview's (its own echo is ignored)
  store.set([status('a--c', 'acme/tests', 'status-value:error')]);
  const [event, args] = posted.at(-1) ?? [];
  expect(event).toBe('UNIVERSAL_STORE:storybook/status');
  expect(Array.isArray(args) ? args[1] : undefined).toBe('preview');
  expect(Object.keys(store.getAll()).toSorted()).toEqual(['a--b', 'a--c']);

  // the same store, however often it is asked for
  expect(experimental_getStatusStore('acme/tests').getAll()).toBe(store.getAll());
  expect(hub().bridge).toBeDefined();
});

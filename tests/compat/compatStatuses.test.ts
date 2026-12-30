/** `experimental_useStatusStore` of the `storybook/manager-api` stand-in re-renders on status changes. */
import { afterAll, expect, test } from 'bun:test';

import { createElement } from 'react';

import { setupDom } from '../support/dom';

afterAll(async () => {
  await Bun.sleep(100);
});
setupDom('<div id="app"></div>');
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

test('a React addon sees statuses as they change', async () => {
  const api = await import('../../src/ui/compat/managerApi');
  const { createRoot } = await import('react-dom/client');
  const { act } = await import('react');
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const Count = (): string => {
    const all = api.experimental_useStatusStore();
    const errors = api.experimental_useStatusStore(
      (s) =>
        Object.values(s).flatMap((byType) =>
          Object.values(byType).filter((x) => x.value === 'status-value:error'),
        ).length,
    );
    return `${String(Object.keys(all).length)}/${String(errors)}`;
  };
  await act(async () => {
    root.render(createElement(Count));
  });
  expect(host.textContent).toBe('0/0');
  await act(async () => {
    api.experimental_getStatusStore('acme/tests').set([
      {
        storyId: 'a--b',
        typeId: 'acme/tests',
        value: 'status-value:error',
        title: 'Failed',
        description: '',
      },
    ]);
  });
  expect(host.textContent).toBe('1/1');
  expect(api.internal_fullStatusStore.getAll()['a--b']).toBeDefined();
  await act(async () => {
    root.unmount();
  });
});

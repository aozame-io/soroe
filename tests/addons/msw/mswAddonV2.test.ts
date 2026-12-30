/** The msw addon on MSW 2, which it supports too (the scenarios: tests/support/mswScenarios.ts). */
import { expect, mock, test } from 'bun:test';

import { setupServer } from 'msw2/node';
import { version } from 'msw2/package.json';

// Before anything imports 'msw': the addon and the handlers of the scenarios get MSW 2
const msw2 = await import('msw2');
await mock.module('msw', () => msw2);
const { testMswAddon } = await import('../../support/mswScenarios');

test('runs on MSW 2', async () => {
  expect(version).toStartWith('2.');
  const { http } = await import('msw');
  expect(http).toBe(msw2.http as never);
});

await testMswAddon((handlers) => {
  const server = setupServer(...(handlers as never[]));
  server.listen({ onUnhandledRequest: 'bypass' });
  return Promise.resolve(
    Object.assign(server, {
      stop: () => {
        server.close();
      },
    }),
  );
});

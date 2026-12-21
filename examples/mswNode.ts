/**
 * happy-dom has no Service Worker. Answer `parameters.msw` with msw's Node interceptors instead,
 * so msw-storybook-addon's default setup (`setupWorker` from 'msw/browser') works unchanged under bun test.
 */
import { mock } from 'bun:test';
await mock.module('msw/browser', async () => {
  const { setupServer } = await import('msw/node');
  return {
    setupWorker: (...handlers: Parameters<typeof setupServer>) => {
      const server = setupServer(...handlers);
      return Object.assign(server, {
        start: () => {
          server.listen({ onUnhandledRequest: 'bypass' });
          return Promise.resolve(undefined);
        },
        stop: () => {
          server.close();
        },
      });
    },
  };
});

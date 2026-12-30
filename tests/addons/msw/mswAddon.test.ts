/** The msw addon on MSW 3 (the scenarios: tests/support/mswScenarios.ts). */
import { FetchInterceptor } from '@mswjs/interceptors/fetch/web';
import { defineNetwork, InterceptorSource } from 'msw/experimental';

import { testMswAddon } from '../../support/mswScenarios';

await testMswAddon((handlers) => {
  const network = defineNetwork({
    // The browser build's types and the Node ones MSW expects are declared separately
    sources: [new InterceptorSource({ interceptors: [new FetchInterceptor() as never] })],
    handlers,
    onUnhandledFrame: 'bypass',
    context: { quiet: true },
  });
  network.enable();
  return Promise.resolve(
    Object.assign(network, {
      stop: () => {
        network.disable();
      },
    }),
  );
});

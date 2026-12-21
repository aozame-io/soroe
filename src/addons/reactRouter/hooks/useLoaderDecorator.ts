// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { useCallback } from 'react';
import type { LoaderFunction, LoaderFunctionArgs } from 'react-router';

import { addons } from '../../../previewApi';
import { EVENTS } from '../constants';
import { emitEvent } from '../utils/emitEvent';
import { useDataEventBuilder } from './useDataEventBuilder';

/** Wraps a route's loader so that the React Router panel logs its calls and results. */
export function useLoaderDecorator(): (loader: LoaderFunction) => LoaderFunction {
  const events = useDataEventBuilder();

  return useCallback(
    (loader: LoaderFunction): LoaderFunction =>
      async (loaderArgs: LoaderFunctionArgs) => {
        // Read on every call, so that the callback (and the router built from it) stays the same.
        const channel = addons.getChannel();
        emitEvent(
          channel,
          EVENTS.LOADER_INVOKED,
          await events.invoked(EVENTS.LOADER_INVOKED, loaderArgs),
        );
        const loaderResult: unknown = await loader(loaderArgs);
        emitEvent(
          channel,
          EVENTS.LOADER_SETTLED,
          events.settled(EVENTS.LOADER_SETTLED, loaderResult),
        );
        return loaderResult;
      },
    [events],
  );
}

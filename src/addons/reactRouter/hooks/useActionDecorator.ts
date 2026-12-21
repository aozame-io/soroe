// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { useCallback } from 'react';
import type { ActionFunction, ActionFunctionArgs } from 'react-router';

import { addons } from '../../../previewApi';
import { EVENTS } from '../constants';
import { emitEvent } from '../utils/emitEvent';
import { useDataEventBuilder } from './useDataEventBuilder';

/** Wraps a route's action so that the React Router panel logs its calls and results. */
export function useActionDecorator(): (action: ActionFunction) => ActionFunction {
  const events = useDataEventBuilder();

  return useCallback(
    (action: ActionFunction): ActionFunction =>
      async (actionArgs: ActionFunctionArgs) => {
        // Read on every call, so that the callback (and the router built from it) stays the same.
        const channel = addons.getChannel();
        emitEvent(
          channel,
          EVENTS.ACTION_INVOKED,
          await events.invoked(EVENTS.ACTION_INVOKED, actionArgs),
        );
        const actionResult: unknown = await action(actionArgs);
        emitEvent(
          channel,
          EVENTS.ACTION_SETTLED,
          events.settled(EVENTS.ACTION_SETTLED, actionResult),
        );
        return actionResult;
      },
    [events],
  );
}

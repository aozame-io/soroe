// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { useCallback, useMemo, useRef } from 'react';
import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router';

import type { EVENTS } from '../constants';
import type { RouterDataEvent } from '../panelTypes';
import { getHumanReadableBody } from '../utils/getHumanReadableBody';

type InvokedName = typeof EVENTS.ACTION_INVOKED | typeof EVENTS.LOADER_INVOKED;
type SettledName = typeof EVENTS.ACTION_SETTLED | typeof EVENTS.LOADER_SETTLED;

export type DataEventBuilder = {
  invoked: (
    eventName: InvokedName,
    args: ActionFunctionArgs | LoaderFunctionArgs,
  ) => Promise<RouterDataEvent>;
  settled: (eventName: SettledName, result: unknown) => RouterDataEvent;
};

/** Builds the data of the events sent when a route's action or loader runs. */
export function useDataEventBuilder(): DataEventBuilder {
  const eventCount = useRef(0);

  const nextKey = useCallback((eventName: string): string => {
    eventCount.current += 1;
    return `${eventName}_${eventCount.current}`;
  }, []);

  const invoked = useCallback(
    async (
      eventName: InvokedName,
      { request, params, context }: ActionFunctionArgs | LoaderFunctionArgs,
    ): Promise<RouterDataEvent> => {
      const key = nextKey(eventName);
      const requestData = {
        url: request.url,
        method: request.method,
        body: await getHumanReadableBody(request),
      };
      return { key, type: eventName, data: { params, request: requestData, context } };
    },
    [nextKey],
  );

  const settled = useCallback(
    (eventName: SettledName, result: unknown): RouterDataEvent => ({
      key: nextKey(eventName),
      type: eventName,
      data: result,
    }),
    [nextKey],
  );

  return useMemo(() => ({ invoked, settled }), [invoked, settled]);
}

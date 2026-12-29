/**
 * React Router addon (manager): the "React Router" panel of `storybook-addon-remix-react-router`.
 * It logs what `withRouter` reports from the story: the first render, navigations, new route
 * matches, and the calls and results of route actions and loaders. The tab title counts them,
 * Clear empties the log, and selecting another story starts a new one.
 */
import { button, disclosure, empty, logList, logName, muted, panelHeader } from '#ui';

import { t, tNodes } from '../../client/i18n';
import { STORY_CHANGED } from '../../coreEvents';
import { isRecord } from '../../guards';
import { addons, h, icon, types, type API } from '../../manager';
import { ADDON_ID, EVENTS, PANEL_ID, PARAM_KEY } from './constants';

type LoggedEvent = { key: string; type: string; data: unknown };

const labels = (): Record<string, string> => ({
  [EVENTS.NAVIGATION]: t('Navigate'),
  [EVENTS.STORY_LOADED]: t('Story rendered'),
  [EVENTS.ROUTE_MATCHES]: t('New route matches'),
  [EVENTS.ACTION_INVOKED]: t('Action invoked'),
  [EVENTS.ACTION_SETTLED]: t('Action settled'),
  [EVENTS.LOADER_INVOKED]: t('Loader invoked'),
  [EVENTS.LOADER_SETTLED]: t('Loader settled'),
});

const PREVIEW_LENGTH = 120;

function eventsOf(api: API): LoggedEvent[] {
  return api.getAddonState<LoggedEvent[]>(ADDON_ID) ?? [];
}

function toEvent(payload: unknown, type: string): LoggedEvent {
  const key = isRecord(payload) && typeof payload['key'] === 'string' ? payload['key'] : type;
  return { key, type, data: isRecord(payload) ? payload['data'] : undefined };
}

function eventItem(event: LoggedEvent): HTMLElement {
  const json = event.data === undefined ? 'undefined' : JSON.stringify(event.data, null, 2);
  const oneLine = event.data === undefined ? 'undefined' : JSON.stringify(event.data);
  const preview =
    oneLine.length > PREVIEW_LENGTH ? `${oneLine.slice(0, PREVIEW_LENGTH)}…` : oneLine;
  const name = labels()[event.type] ?? event.type;
  const details = disclosure({ title: name }, h('pre', null, json));
  // Najimu's type takes only text for the title, up to 0.2.0-alpha.6
  details
    .querySelector('summary > span')
    ?.replaceChildren(logName(name), ' ', h('code', null, preview));
  return h('li', { 'data-event': event.type }, details);
}

function RouterPanel(api: API): HTMLElement {
  const events = eventsOf(api);
  const clear = (): void => {
    api.emit(EVENTS.CLEAR);
    void api.setAddonState(ADDON_ID, []);
  };
  const list =
    events.length > 0
      ? logList(...events.map((e) => eventItem(e)))
      : empty(
          {},
          tNodes(
            'No router events yet. Wrap the story with {withRouter} to log its navigations, route matches, actions and loaders here.',
            { withRouter: h('code', null, 'withRouter') },
          ),
        );
  return h(
    'div',
    null,
    panelHeader(
      muted(t('{n} events', { n: events.length })),
      button({ onClick: clear }, icon('clear'), t('Clear')),
    ),
    list,
  );
}

addons.register(ADDON_ID, (api) => {
  Object.values(EVENTS).forEach((type) => {
    if (type === EVENTS.CLEAR) return;
    api.on(type, (payload: never) => {
      void api.setAddonState(ADDON_ID, [...eventsOf(api), toEvent(payload, type)]);
    });
  });
  api.on(STORY_CHANGED, () => {
    void api.setAddonState(ADDON_ID, []);
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: () => {
      const count = eventsOf(api).length;
      return count === 0 ? 'React Router' : `React Router (${String(count)})`;
    },
    paramKey: PARAM_KEY,
    match: ({ viewMode }) => viewMode === 'story',
    render: () => RouterPanel(api),
  });
});

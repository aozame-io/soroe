/**
 * React Router addon (manager): the "React Router" panel of `storybook-addon-remix-react-router`.
 * It logs what `withRouter` reports from the story: the first render, navigations, new route
 * matches, and the calls and results of route actions and loaders. The tab title counts them,
 * Clear empties the log, and selecting another story starts a new one.
 */
import { STORY_CHANGED } from '../../coreEvents';
import { isRecord } from '../../guards';
import { addons, h, icon, types, type API } from '../../manager';
import { ADDON_ID, EVENTS, PANEL_ID, PARAM_KEY } from './constants';

type LoggedEvent = { key: string; type: string; data: unknown };

const LABELS: Record<string, string> = {
  [EVENTS.NAVIGATION]: 'Navigate',
  [EVENTS.STORY_LOADED]: 'Story rendered',
  [EVENTS.ROUTE_MATCHES]: 'New route matches',
  [EVENTS.ACTION_INVOKED]: 'Action invoked',
  [EVENTS.ACTION_SETTLED]: 'Action settled',
  [EVENTS.LOADER_INVOKED]: 'Loader invoked',
  [EVENTS.LOADER_SETTLED]: 'Loader settled',
};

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
  return h(
    'li',
    { 'data-event': event.type },
    h(
      'details',
      { class: 'soroe-action-args' },
      h(
        'summary',
        null,
        h('span', { class: 'soroe-action-name' }, LABELS[event.type] ?? event.type),
        ' ',
        h('code', null, preview),
      ),
      h('pre', null, json),
    ),
  );
}

function RouterPanel(api: API): HTMLElement {
  const events = eventsOf(api);
  const clear = (): void => {
    api.emit(EVENTS.CLEAR);
    void api.setAddonState(ADDON_ID, []);
  };
  const list =
    events.length > 0
      ? h(
          'ol',
          { class: 'soroe-action-list' },
          events.map((e) => eventItem(e)),
        )
      : h(
          'div',
          { class: 'soroe-empty' },
          'No router events yet. Wrap the story with ',
          h('code', null, 'withRouter'),
          ' to log its navigations, route matches, actions and loaders here.',
        );
  return h(
    'div',
    { class: 'soroe-actions' },
    h(
      'div',
      { class: 'soroe-actions-head' },
      h('span', { class: 'soroe-muted' }, `${events.length} events`),
      h('button', { class: 'soroe-btn', onClick: clear }, icon('clear', 14), 'Clear'),
    ),
    list,
  );
}

addons.register(ADDON_ID, (api) => {
  for (const type of Object.values(EVENTS)) {
    if (type === EVENTS.CLEAR) continue;
    api.on(type, (payload: never) => {
      void api.setAddonState(ADDON_ID, [...eventsOf(api), toEvent(payload, type)]);
    });
  }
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

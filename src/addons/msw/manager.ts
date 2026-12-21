/** msw addon (manager): the "Network" panel lists the requests the story's handlers saw. */
import { STORY_CHANGED } from '../../coreEvents';
import { isRecord } from '../../guards';
import { addons, h, types, useAddonState } from '../../manager';
import { REQUEST_EVENT, type RequestLog } from './shared';

const ADDON_ID = 'web-catalog/msw';
const PARAM_KEY = 'msw';
const MAX = 200;

function isRequestLog(v: unknown): v is RequestLog {
  return (
    isRecord(v) &&
    typeof v['storyId'] === 'string' &&
    typeof v['method'] === 'string' &&
    typeof v['url'] === 'string' &&
    (typeof v['status'] === 'number' ||
      v['status'] === 'passthrough' ||
      v['status'] === 'unhandled')
  );
}

function statusClass(status: RequestLog['status']): string {
  if (status === 'unhandled') return 'is-failed';
  if (status === 'passthrough') return 'is-muted';
  return status >= 400 ? 'is-failed' : 'is-passed';
}

function row(r: RequestLog): HTMLElement {
  return h(
    'li',
    null,
    h('span', { class: `wc-net-status ${statusClass(r.status)}` }, String(r.status)),
    h('code', { class: 'wc-net-method' }, r.method),
    h('code', { class: 'wc-net-url' }, r.url),
    h('time', { class: 'wc-muted' }, new Date(r.time).toLocaleTimeString()),
  );
}

function NetworkPanel(): HTMLElement {
  const [state] = useAddonState<RequestLog[]>(ADDON_ID, []);
  const requests = state ?? [];
  if (requests.length === 0) {
    return h(
      'div',
      { class: 'wc-empty' },
      'No requests yet. Calls to fetch / XMLHttpRequest that the story’s ',
      h('code', null, 'parameters.msw'),
      ' handlers see are listed here.',
    );
  }
  return h(
    'ol',
    { class: 'wc-net-list' },
    requests.toReversed().map((r) => row(r)),
  );
}

addons.register(ADDON_ID, (api) => {
  const current = (): RequestLog[] => {
    const v: unknown = api.getAddonState(ADDON_ID);
    return Array.isArray(v) ? v.filter((r) => isRequestLog(r)) : [];
  };
  api.on(REQUEST_EVENT, (payload: unknown) => {
    if (!isRequestLog(payload) || payload.storyId !== api.getUrlState().storyId) return;
    void api.setAddonState(ADDON_ID, [...current(), payload].slice(-MAX));
  });
  api.on(STORY_CHANGED, () => {
    void api.setAddonState(ADDON_ID, []);
  });
  addons.add(`${ADDON_ID}/panel`, {
    type: types.PANEL,
    title: () => {
      const count = current().length;
      return h(
        'span',
        null,
        'Network',
        count > 0 ? h('span', { class: 'wc-count' }, String(count)) : null,
      );
    },
    paramKey: PARAM_KEY,
    match: ({ viewMode }) => viewMode === 'story',
    disabled: (parameters) => parameters[PARAM_KEY] === undefined,
    render: () => NetworkPanel(),
  });
});

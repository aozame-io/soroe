/** msw addon (manager): the "Network" panel lists the requests the story's handlers saw. */
import { h } from '../../client/manager/dom';
import { register } from '../../client/manager/registry';
import { isRecord } from '../../guards';
import { REQUEST_EVENT, type RequestLog } from './shared';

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

register('msw', (api) => {
  let requests: RequestLog[] = [];
  api.on(REQUEST_EVENT, (payload) => {
    if (!isRequestLog(payload) || payload.storyId !== api.getContext().storyId) return;
    requests = [...requests, payload].slice(-MAX);
    api.refresh();
  });
  api.onStoryChange(() => {
    requests = [];
  });
  api.addPanel({
    id: 'msw',
    title: 'Network',
    order: 55,
    match: (ctx) => ctx.viewMode !== 'docs' && ctx.parameters['msw'] !== undefined,
    badge: () => requests.length,
    render: () =>
      requests.length === 0
        ? h(
            'div',
            { class: 'wc-empty' },
            'No requests yet. Calls to fetch / XMLHttpRequest that the story’s ',
            h('code', null, 'parameters.msw'),
            ' handlers see are listed here.',
          )
        : h(
            'ol',
            { class: 'wc-net-list' },
            requests.toReversed().map((r) => row(r)),
          ),
  });
});

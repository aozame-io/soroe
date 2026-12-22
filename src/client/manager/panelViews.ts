/** Contents of the Actions, Interactions and Code tabs. */
import { isRecord } from '../../guards';
import type { PlayStatus } from '../channel';
import { highlightInto } from '../highlight';
import { t, tNodes } from '../i18n';
import type { App } from './app';
import { h, icon } from './dom';
import { state, type ActionLog } from './state';
import { copy } from './ui';

const MAX_PREVIEW = 200;

/** Pretty-prints serialized action args (events and elements are sent as markers by the preview). */
function formatValue(v: unknown): string {
  if (isRecord(v)) {
    const { __event: event, __element: element, ...rest } = v;
    if (typeof event === 'string') {
      const extra = Object.keys(rest).length > 0 ? ` ${JSON.stringify(rest)}` : '';
      return `${event}Event${extra}`;
    }
    if (typeof element === 'string') return `<${element} />`;
  }
  if (v === undefined) return 'undefined';
  if (typeof v === 'function' || typeof v === 'symbol') return 'fn()';
  const s = JSON.stringify(v);
  return s.length > MAX_PREVIEW ? `${s.slice(0, MAX_PREVIEW)}…` : s;
}

function actionItem(a: ActionLog): HTMLElement {
  return h(
    'li',
    null,
    h('span', { class: 'soroe-action-name' }, a.name),
    h('code', { class: 'soroe-action-args' }, a.args.map((x) => formatValue(x)).join(', ')),
    a.count > 1 ? h('span', { class: 'soroe-count' }, `×${a.count}`) : null,
    h('time', { class: 'soroe-muted' }, new Date(a.time).toLocaleTimeString()),
  );
}

export function actionsView(app: App): HTMLElement {
  const total = state.actions.reduce((n, a) => n + a.count, 0);
  const clear = (): void => {
    state.actions = [];
    app.renderPanel();
  };
  const list =
    state.actions.length > 0
      ? h(
          'ol',
          { class: 'soroe-action-list' },
          state.actions.toReversed().map((a) => actionItem(a)),
        )
      : h(
          'div',
          { class: 'soroe-empty' },
          tNodes(
            'No actions yet. Interact with the story; calls to function args (e.g. {arg}) are logged here.',
            { arg: h('code', null, 'onClick') },
          ),
        );
  return h(
    'div',
    { class: 'soroe-actions' },
    h(
      'div',
      { class: 'soroe-actions-head' },
      h('span', { class: 'soroe-muted' }, t('{n} calls', { n: total })),
      h('button', { class: 'soroe-btn', onClick: clear }, icon('clear', 16), t('Clear')),
    ),
    list,
  );
}

const statusLabel = (status: PlayStatus): string =>
  ({ running: t('Running…'), paused: t('Paused'), passed: t('Pass'), failed: t('Fail') })[status];

type PlayAction = 'start' | 'back' | 'next' | 'end';

/** Storybook's debugger controls: go to start, back, forward, go to end. */
function debuggerControls(app: App, status: PlayStatus, position: number): HTMLElement {
  const finished = status === 'passed' || status === 'failed';
  const canRewind = (status === 'paused' || finished) && position > 0;
  const canForward = status === 'paused';
  const button = (action: PlayAction, label: string, text: string, enabled: boolean) =>
    h(
      'button',
      {
        class: 'soroe-btn soroe-play-ctl',
        title: label,
        'aria-label': label,
        disabled: !enabled,
        onClick: () => app.post({ type: 'playControl', action }),
      },
      text,
    );
  return h(
    'div',
    { class: 'soroe-play-controls', role: 'group', 'aria-label': t('Debugger') },
    button('start', t('Go to start'), '⏮', canRewind),
    button('back', t('Go back'), '◀', canRewind),
    button('next', t('Go forward'), '▶', canForward),
    button('end', t('Go to end'), '⏭', canForward),
  );
}

export function interactionsView(app: App): HTMLElement {
  const { play } = state;
  if (play === undefined) {
    return h(
      'div',
      { class: 'soroe-empty' },
      tNodes('This story has no {play} function.', { play: h('code', null, 'play') }),
    );
  }
  const position = play.steps.filter((s) => s.status !== 'pending').length;
  const jumpable = play.status !== 'running';
  const steps = play.steps.map((s, index) =>
    h(
      'li',
      {
        class: `is-${s.status} ${jumpable ? 'is-jumpable' : ''}`,
        style: `padding-left:${String((s.depth ?? 0) * 16)}px`,
        title: jumpable ? t('Go to this interaction') : undefined,
        onClick: jumpable
          ? () => app.post({ type: 'playControl', action: 'goto', index })
          : undefined,
      },
      h('span', { class: `soroe-dot is-${s.status}` }),
      h('code', null, s.label),
      s.ms === undefined ? null : h('span', { class: 'soroe-muted' }, ` ${s.ms} ms`),
      s.error === undefined ? null : h('pre', { class: 'soroe-error' }, s.error),
    ),
  );
  const unattributed = play.error !== undefined && !play.steps.some((s) => s.error !== undefined);
  return h(
    'div',
    { class: 'soroe-play' },
    h(
      'div',
      { class: 'soroe-play-head' },
      h('div', { class: `soroe-play-status is-${play.status}` }, statusLabel(play.status)),
      debuggerControls(app, play.status, position),
      h(
        'button',
        { class: 'soroe-btn', onClick: () => app.post({ type: 'rerun' }) },
        icon('reload', 16),
        t('Rerun'),
      ),
    ),
    h('ol', null, steps),
    unattributed ? h('pre', { class: 'soroe-error' }, play.error) : null,
  );
}

function lineNumbers(code: string): HTMLElement {
  const count = [...code.matchAll(/\n/gu)].length + 1;
  return h(
    'span',
    { class: 'soroe-code-lines', 'aria-hidden': 'true' },
    Array.from({ length: count }, (_, i) => `${String(i + 1)}\n`).join(''),
  );
}

export function codeView(): HTMLElement {
  const { source } = state;
  if (source === undefined || source.code === '')
    return h('div', { class: 'soroe-empty' }, t('No source available.'));
  const { code, language } = source;
  return h(
    'div',
    { class: 'soroe-code' },
    h(
      'div',
      { class: 'soroe-code-head' },
      h('span', { class: 'soroe-code-lang' }, language),
      h(
        'button',
        { class: 'soroe-btn soroe-copy', onClick: () => void copy(code, t('Copied')) },
        icon('copy', 16),
        t('Copy'),
      ),
    ),
    h(
      'pre',
      null,
      lineNumbers(code),
      highlightInto(h('code', { class: `language-${language}` }), code),
    ),
  );
}

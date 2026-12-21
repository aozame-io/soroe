/** Contents of the Actions, Interactions and Code tabs. */
import { isRecord } from '../../guards';
import type { PlayStatus } from '../channel';
import { highlightInto } from '../highlight';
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
    h('span', { class: 'wc-action-name' }, a.name),
    h('code', { class: 'wc-action-args' }, a.args.map((x) => formatValue(x)).join(', ')),
    a.count > 1 ? h('span', { class: 'wc-count' }, `×${a.count}`) : null,
    h('time', { class: 'wc-muted' }, new Date(a.time).toLocaleTimeString()),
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
          { class: 'wc-action-list' },
          state.actions.toReversed().map((a) => actionItem(a)),
        )
      : h(
          'div',
          { class: 'wc-empty' },
          'No actions yet. Interact with the story; calls to function args (e.g. ',
          h('code', null, 'onClick'),
          ') are logged here.',
        );
  return h(
    'div',
    { class: 'wc-actions' },
    h(
      'div',
      { class: 'wc-actions-head' },
      h('span', { class: 'wc-muted' }, `${total} calls`),
      h('button', { class: 'wc-btn', onClick: clear }, icon('clear', 14), 'Clear'),
    ),
    list,
  );
}

const STATUS_LABEL = {
  running: 'Running…',
  paused: 'Paused',
  passed: 'Pass',
  failed: 'Fail',
} as const;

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
        class: 'wc-btn wc-play-ctl',
        title: label,
        'aria-label': label,
        disabled: !enabled,
        onClick: () => app.post({ type: 'playControl', action }),
      },
      text,
    );
  return h(
    'div',
    { class: 'wc-play-controls', role: 'group', 'aria-label': 'Debugger' },
    button('start', 'Go to start', '⏮', canRewind),
    button('back', 'Go back', '◀', canRewind),
    button('next', 'Go forward', '▶', canForward),
    button('end', 'Go to end', '⏭', canForward),
  );
}

export function interactionsView(app: App): HTMLElement {
  const { play } = state;
  if (play === undefined) {
    return h(
      'div',
      { class: 'wc-empty' },
      'This story has no ',
      h('code', null, 'play'),
      ' function.',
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
        title: jumpable ? 'Go to this interaction' : undefined,
        onClick: jumpable
          ? () => app.post({ type: 'playControl', action: 'goto', index })
          : undefined,
      },
      h('span', { class: `wc-dot is-${s.status}` }),
      h('code', null, s.label),
      s.ms === undefined ? null : h('span', { class: 'wc-muted' }, ` ${s.ms} ms`),
      s.error === undefined ? null : h('pre', { class: 'wc-error' }, s.error),
    ),
  );
  const unattributed = play.error !== undefined && !play.steps.some((s) => s.error !== undefined);
  return h(
    'div',
    { class: 'wc-play' },
    h(
      'div',
      { class: 'wc-play-head' },
      h('div', { class: `wc-play-status is-${play.status}` }, STATUS_LABEL[play.status]),
      debuggerControls(app, play.status, position),
      h(
        'button',
        { class: 'wc-btn', onClick: () => app.post({ type: 'rerun' }) },
        icon('reload', 14),
        'Rerun',
      ),
    ),
    h('ol', null, steps),
    unattributed ? h('pre', { class: 'wc-error' }, play.error) : null,
  );
}

function lineNumbers(code: string): HTMLElement {
  const count = [...code.matchAll(/\n/gu)].length + 1;
  return h(
    'span',
    { class: 'wc-code-lines', 'aria-hidden': 'true' },
    Array.from({ length: count }, (_, i) => `${String(i + 1)}\n`).join(''),
  );
}

export function codeView(): HTMLElement {
  const { source } = state;
  if (source === undefined || source.code === '')
    return h('div', { class: 'wc-empty' }, 'No source available.');
  const { code, language } = source;
  return h(
    'div',
    { class: 'wc-code' },
    h(
      'div',
      { class: 'wc-code-head' },
      h('span', { class: 'wc-code-lang' }, language),
      h(
        'button',
        { class: 'wc-btn wc-copy', onClick: () => void copy(code, 'Copied') },
        icon('copy', 14),
        'Copy',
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

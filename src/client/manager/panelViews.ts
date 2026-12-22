/** Contents of the Actions, Interactions and Code tabs. */
import {
  badge,
  button,
  cx,
  dot,
  empty,
  errorBox,
  h,
  icon,
  log,
  logName,
  logText,
  muted,
  panelHead,
} from '#ui';

import { isRecord } from '../../guards';
import type { PlayStatus } from '../channel';
import { highlightInto } from '../highlight';
import { t, tNodes } from '../i18n';
import type { App } from './app';
import { PLAY_TONES } from './playTones';
import { state, type ActionLog } from './state';
import { copy } from './ui';

import s from './panels.module.css';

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
  const json = JSON.stringify(v);
  return json.length > MAX_PREVIEW ? `${json.slice(0, MAX_PREVIEW)}…` : json;
}

function actionItem(a: ActionLog): HTMLElement {
  return h(
    'li',
    null,
    logName(a.name),
    logText(a.args.map((x) => formatValue(x)).join(', ')),
    a.count > 1 ? badge(`×${a.count}`) : null,
    muted(h('time', null, new Date(a.time).toLocaleTimeString())),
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
      ? log(state.actions.toReversed().map((a) => actionItem(a)))
      : empty(
          tNodes(
            'No actions yet. Interact with the story; calls to function args (e.g. {arg}) are logged here.',
            { arg: h('code', null, 'onClick') },
          ),
        );
  return h(
    'div',
    null,
    panelHead(
      muted(t('{n} calls', { n: total })),
      button({ onClick: clear }, icon('clear'), t('Clear')),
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
  const control = (action: PlayAction, label: string, text: string, enabled: boolean) =>
    button(
      {
        title: label,
        'aria-label': label,
        disabled: !enabled,
        onClick: () => app.post({ type: 'playControl', action }),
      },
      text,
    );
  return h(
    'div',
    { class: s['play-controls'], role: 'group', 'aria-label': t('Debugger') },
    control('start', t('Go to start'), '⏮', canRewind),
    control('back', t('Go back'), '◀', canRewind),
    control('next', t('Go forward'), '▶', canForward),
    control('end', t('Go to end'), '⏭', canForward),
  );
}

export function interactionsView(app: App): HTMLElement {
  const { play } = state;
  if (play === undefined) {
    return empty(tNodes('This story has no {play} function.', { play: h('code', null, 'play') }));
  }
  const position = play.steps.filter((step) => step.status !== 'pending').length;
  const jumpable = play.status !== 'running';
  const steps = play.steps.map((step, index) =>
    h(
      'li',
      {
        class: cx(s[`is-${step.status}`], jumpable && s['is-jumpable']),
        style: `padding-left:${String((step.depth ?? 0) * 16)}px`,
        title: jumpable ? t('Go to this interaction') : undefined,
        onClick: jumpable
          ? () => app.post({ type: 'playControl', action: 'goto', index })
          : undefined,
      },
      dot(PLAY_TONES[step.status]),
      h('code', null, step.label),
      step.ms === undefined ? null : muted(` ${step.ms} ms`),
      step.error === undefined ? null : errorBox(step.error, { class: s['play-error'] }),
    ),
  );
  const unattributed =
    play.error !== undefined && !play.steps.some((step) => step.error !== undefined);
  return h(
    'div',
    { class: s['play'] },
    h(
      'div',
      { class: s['play-head'] },
      h('div', { class: cx(s['play-status'], s[`is-${play.status}`]) }, statusLabel(play.status)),
      debuggerControls(app, play.status, position),
      button({ onClick: () => app.post({ type: 'rerun' }) }, icon('reload'), t('Rerun')),
    ),
    h('ol', null, steps),
    unattributed ? errorBox(play.error) : null,
  );
}

function lineNumbers(code: string): HTMLElement {
  const count = [...code.matchAll(/\n/gu)].length + 1;
  return h(
    'span',
    { class: s['code-lines'], 'aria-hidden': 'true' },
    Array.from({ length: count }, (_, i) => `${String(i + 1)}\n`).join(''),
  );
}

export function codeView(): HTMLElement {
  const { source } = state;
  if (source === undefined || source.code === '') return empty(t('No source available.'));
  const { code, language } = source;
  return h(
    'div',
    { class: s['code'] },
    h(
      'div',
      { class: s['code-head'] },
      h('span', { class: s['code-lang'] }, language),
      button({ onClick: () => void copy(code, t('Copied')) }, icon('copy'), t('Copy')),
    ),
    h(
      'pre',
      null,
      lineNumbers(code),
      highlightInto(h('code', { class: `language-${language}` }), code),
    ),
  );
}

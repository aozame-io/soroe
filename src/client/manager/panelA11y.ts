/** Accessibility tab: axe-core violations reported by the preview after each render. */
import type { A11yViolation } from '../channel';
import type { App } from './app';
import { h, icon } from './dom';
import { state } from './state';

const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'];

function rank(v: A11yViolation): number {
  const i = IMPACT_ORDER.indexOf(v.impact);
  return i === -1 ? IMPACT_ORDER.length : i;
}

function violationItem(v: A11yViolation): HTMLElement {
  return h(
    'li',
    null,
    h(
      'div',
      { class: 'wc-a11y-head' },
      h('span', { class: `wc-impact is-${v.impact}` }, v.impact),
      h('strong', null, v.help),
      h('a', { href: v.helpUrl, target: '_blank', rel: 'noreferrer' }, v.id),
    ),
    h(
      'ul',
      { class: 'wc-a11y-nodes' },
      v.nodes.map((n) => h('li', null, h('code', null, n.target), h('pre', null, n.html))),
    ),
  );
}

export function a11yView(app: App): HTMLElement {
  const { a11y } = state;
  if (a11y === undefined) {
    return h('div', { class: 'wc-empty' }, 'Checks run after the story renders (axe-core).');
  }
  if (a11y.mode === 'off') {
    return h('div', { class: 'wc-empty' }, 'Accessibility checks are off for this story.');
  }
  const rerun = h(
    'button',
    { class: 'wc-btn', onClick: () => app.post({ type: 'rerun' }) },
    icon('reload', 14),
    'Rerun',
  );
  const summary =
    a11y.violations.length === 0
      ? 'No violations found.'
      : `${String(a11y.violations.length)} violation${a11y.violations.length === 1 ? '' : 's'}${a11y.mode === 'error' ? ' (fails web-catalog test)' : ''}`;
  return h(
    'div',
    { class: 'wc-a11y' },
    h('div', { class: 'wc-actions-head' }, h('span', { class: 'wc-muted' }, summary), rerun),
    h(
      'ol',
      { class: 'wc-a11y-list' },
      a11y.violations.toSorted((a, b) => rank(a) - rank(b)).map((v) => violationItem(v)),
    ),
  );
}

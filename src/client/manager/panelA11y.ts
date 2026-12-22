/** Accessibility tab: axe-core violations reported by the preview after each render. */
import type { A11yViolation } from '../channel';
import { t } from '../i18n';
import {
  isHighlighted,
  jumpToElement,
  selectedViolation,
  syncA11yHighlight,
  toggleA11yHighlight,
} from './a11yHighlight';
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
    { 'data-rule': v.id, class: selectedViolation() === v.id ? 'is-selected' : '' },
    h(
      'div',
      { class: 'soroe-a11y-head' },
      h('span', { class: `soroe-impact is-${v.impact}` }, v.impact),
      h('strong', null, v.help),
      h('a', { href: v.helpUrl, target: '_blank', rel: 'noreferrer' }, v.id),
    ),
    h(
      'ul',
      { class: 'soroe-a11y-nodes' },
      v.nodes.map((n) =>
        h(
          'li',
          null,
          h('code', null, n.target),
          h(
            'button',
            { class: 'soroe-btn', onClick: () => jumpToElement(n.target) },
            icon('location', 14),
            t('Jump to element'),
          ),
          h('pre', null, n.html),
        ),
      ),
    ),
  );
}

export function a11yView(app: App): HTMLElement {
  syncA11yHighlight();
  const { a11y } = state;
  if (a11y === undefined) {
    return h('div', { class: 'soroe-empty' }, t('Checking with axe-core…'));
  }
  if (a11y.mode === 'off') {
    return h('div', { class: 'soroe-empty' }, t('Accessibility checks are off for this story.'));
  }
  const rerun = h(
    'button',
    { class: 'soroe-btn', onClick: () => app.post({ type: 'rerun' }) },
    icon('reload', 14),
    t('Rerun'),
  );
  const n = a11y.violations.length;
  const found = t(n === 1 ? '{n} violation' : '{n} violations', { n });
  const summary =
    n === 0
      ? t('No violations found.')
      : `${found}${a11y.mode === 'error' ? ` ${t('(fails soroe test)')}` : ''}`;
  return h(
    'div',
    { class: 'soroe-a11y' },
    h(
      'div',
      { class: 'soroe-actions-head' },
      h('span', { class: 'soroe-muted' }, summary),
      rerun,
      h(
        'button',
        {
          class: 'soroe-btn',
          'aria-pressed': String(isHighlighted()),
          'aria-label': isHighlighted()
            ? t('Hide accessibility test result highlights')
            : t('Highlight elements with accessibility test results'),
          onClick: () => toggleA11yHighlight(app),
        },
        icon(isHighlighted() ? 'eyeOff' : 'eye', 14),
      ),
    ),
    h(
      'ol',
      { class: 'soroe-a11y-list' },
      a11y.violations.toSorted((a, b) => rank(a) - rank(b)).map((v) => violationItem(v)),
    ),
  );
}

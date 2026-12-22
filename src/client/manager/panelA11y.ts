/** Accessibility tab: what axe-core found, reported by the preview after each render. */
import type { A11yResults, A11yViolation } from '../channel';
import { t } from '../i18n';
import {
  isHighlighted,
  isSelected,
  jumpToElement,
  LISTS,
  openList,
  showList,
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

function elements(v: A11yViolation): HTMLElement {
  return h(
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
          icon('location', 16),
          t('Jump to element'),
        ),
        h('pre', null, n.html),
      ),
    ),
  );
}

function resultItem(v: A11yViolation): HTMLElement {
  const n = v.nodes.length;
  return h(
    'li',
    { 'data-rule': v.id, class: isSelected(v.id) ? 'is-selected' : '' },
    h(
      'div',
      { class: 'soroe-a11y-head' },
      v.impact === '' ? null : h('span', { class: `soroe-impact is-${v.impact}` }, v.impact),
      h('strong', null, v.help),
      h('a', { href: v.helpUrl, target: '_blank', rel: 'noreferrer' }, v.id),
    ),
    // A rule passes for many elements: they are there to look up, not to read through
    openList() === 'passes'
      ? h(
          'details',
          null,
          h('summary', null, t(n === 1 ? '{n} element' : '{n} elements', { n })),
          elements(v),
        )
      : elements(v),
  );
}

function listTabs(app: App, results: A11yResults): HTMLElement {
  const titles: Record<keyof A11yResults, string> = {
    violations: t('Violations'),
    passes: t('Passes'),
    incomplete: t('Inconclusive'),
  };
  return h(
    'div',
    { class: 'soroe-a11y-tabs', role: 'tablist' },
    LISTS.map((list) =>
      h(
        'button',
        {
          role: 'tab',
          class: `soroe-tab ${openList() === list ? 'is-active' : ''}`,
          'aria-selected': String(openList() === list),
          onClick: () => showList(app, list),
        },
        titles[list],
        h('span', { class: 'soroe-count' }, String(results[list].length)),
      ),
    ),
  );
}

function resultList(results: A11yResults): HTMLElement {
  const list = openList();
  if (list !== 'violations' && results[list].length === 0)
    return h(
      'div',
      { class: 'soroe-empty' },
      list === 'passes'
        ? t('No passing accessibility checks found.')
        : t('No inconclusive accessibility checks found.'),
    );
  return h(
    'ol',
    { class: 'soroe-a11y-list' },
    results[list].toSorted((a, b) => rank(a) - rank(b)).map((v) => resultItem(v)),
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
    icon('reload', 16),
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
        icon(isHighlighted() ? 'eyeOff' : 'eye', 16),
      ),
    ),
    listTabs(app, a11y),
    resultList(a11y),
  );
}

/** Accessibility tab: what axe-core found, reported by the preview after each render. */
import { badge, button, empty, h, icon, muted, panelHead, tabs, type Tone } from '#ui';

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
import { state } from './state';

import s from './panelA11y.module.css';

const IMPACT_TONES: Partial<Record<string, Tone>> = {
  critical: 'danger',
  serious: 'danger',
  moderate: 'warning',
};
const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor'];

function rank(v: A11yViolation): number {
  const i = IMPACT_ORDER.indexOf(v.impact);
  return i === -1 ? IMPACT_ORDER.length : i;
}

function elements(v: A11yViolation): HTMLElement {
  return h(
    'ul',
    { class: s['a11y-nodes'] },
    v.nodes.map((n) =>
      h(
        'li',
        null,
        h('code', null, n.target),
        button(
          { class: s['jump'], onClick: () => jumpToElement(n.target) },
          icon('location'),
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
    { 'data-rule': v.id, class: isSelected(v.id) && s['is-selected'] },
    h(
      'div',
      { class: s['a11y-head'] },
      v.impact === '' ? null : badge(v.impact, IMPACT_TONES[v.impact]),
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
  return tabs({
    label: t('Accessibility'),
    items: LISTS.map((id) => ({
      id,
      title: [titles[id], badge(String(results[id].length))],
    })),
    selected: openList(),
    onSelect: (list) => showList(app, list),
  });
}

function resultList(results: A11yResults): HTMLElement {
  const list = openList();
  if (list !== 'violations' && results[list].length === 0)
    return empty(
      list === 'passes'
        ? t('No passing accessibility checks found.')
        : t('No inconclusive accessibility checks found.'),
    );
  return h(
    'ol',
    { class: s['a11y-list'] },
    results[list].toSorted((a, b) => rank(a) - rank(b)).map((v) => resultItem(v)),
  );
}

export function a11yView(app: App): HTMLElement {
  syncA11yHighlight();
  const { a11y } = state;
  if (a11y === undefined) {
    return empty(t('Checking with axe-core…'));
  }
  if (a11y.mode === 'off') {
    return empty(t('Accessibility checks are off for this story.'));
  }
  const rerun = button({ onClick: () => app.post({ type: 'rerun' }) }, icon('reload'), t('Rerun'));
  const n = a11y.violations.length;
  const found = t(n === 1 ? '{n} violation' : '{n} violations', { n });
  const summary =
    n === 0
      ? t('No violations found.')
      : `${found}${a11y.mode === 'error' ? ` ${t('(fails soroe test)')}` : ''}`;
  return h(
    'div',
    null,
    panelHead(
      muted(summary),
      rerun,
      button(
        {
          'aria-pressed': String(isHighlighted()),
          'aria-label': isHighlighted()
            ? t('Hide accessibility test result highlights')
            : t('Highlight elements with accessibility test results'),
          onClick: () => toggleA11yHighlight(app),
        },
        icon(isHighlighted() ? 'eyeOff' : 'eye'),
      ),
    ),
    listTabs(app, a11y),
    resultList(a11y),
  );
}

/** The Baseline panel: draws one report. */
import { h } from '@soroe/soroe/manager';

import type { FeatureResult, Report, Status, Target, Use } from './shared';
import { t } from './texts';

import s from './panel.module.css';

/** Enough to find the place; the rest is the same feature again. */
const MAX_USES = 5;

function statusBadge(status: Status): HTMLElement {
  const [name, text] = (
    [
      ['limited', t('Limited')],
      ['newly', t('Newly available')],
      ['widely', t('Widely available')],
    ] as const
  )[status];
  return h('span', { class: `${s['status'] ?? ''} ${s[name] ?? ''}` }, text);
}

function useLine({ code, cover, file }: Use): HTMLElement {
  const note =
    file ??
    (cover === 'supports'
      ? t('inside @supports')
      : cover === 'fallback'
        ? t('has a fallback')
        : undefined);
  return h(
    'p',
    { class: s['code'] },
    code,
    note === undefined ? null : h('span', { class: s['where'] }, ` ${note}`),
  );
}

export type PanelActions = {
  rerun: () => void;
  /** Outlines the elements of a feature on the canvas; again to take the outline away. */
  toggle: (feature: FeatureResult) => void;
  shown: string | undefined;
};

/** The same declaration in several rules is one line; the outline shows all their elements. */
const lines = (uses: Use[]): Use[] =>
  uses.filter(
    (use, i) =>
      uses.findIndex((u) => u.code === use.code && u.file === use.file && u.cover === use.cover) ===
      i,
  );

function featureItem(feature: FeatureResult, { toggle, shown }: PanelActions): HTMLElement {
  const { id, name, status, since, uses } = feature;
  const shownUses = lines(uses);
  const onPage = uses.some((u) => u.selector !== undefined);
  return h(
    'li',
    { class: s['feature'], 'data-feature': id },
    h(
      'div',
      { class: s['title'] },
      statusBadge(status),
      h('strong', null, name),
      h(
        'a',
        { href: `https://webstatus.dev/features/${id}`, target: '_blank', rel: 'noreferrer' },
        id,
      ),
      since === '' ? null : h('span', { class: s['where'] }, t('since {date}', { date: since })),
      onPage
        ? h(
            'button',
            {
              type: 'button',
              class: s['button'],
              'aria-pressed': shown === id ? 'true' : 'false',
              'aria-label': `${t('Show on the canvas')}: ${name}`,
              onClick: () => {
                toggle(feature);
              },
            },
            t('Show on the canvas'),
          )
        : null,
    ),
    ...shownUses.slice(0, MAX_USES).map(useLine),
    shownUses.length > MAX_USES
      ? h('p', { class: s['note'] }, `+${String(shownUses.length - MAX_USES)}`)
      : null,
  );
}

function section(
  title: string,
  features: FeatureResult[],
  actions: PanelActions,
  note?: string,
): HTMLElement | null {
  if (features.length === 0) return null;
  return h(
    'section',
    { class: s['section'] },
    h('h3', null, `${title} (${String(features.length)})`),
    note === undefined ? null : h('p', { class: s['note'] }, note),
    h('ul', { class: s['list'] }, ...features.map((f) => featureItem(f, actions))),
  );
}

function targetText(target: Target): string {
  if (typeof target === 'number') return t('Target: Baseline {year}', { year: target });
  return target === 'newly' ? t('Target: newly available') : t('Target: widely available');
}

export const note = (text: string): HTMLElement =>
  h('div', { class: s['head'] }, h('p', { class: s['note'] }, text));

export function reportView(report: Report, actions: PanelActions): HTMLElement {
  const { target, strict, outside, covered, scripts } = report;
  return h(
    'div',
    null,
    h(
      'div',
      { class: s['head'] },
      h(
        'span',
        null,
        targetText(target),
        strict && outside.length > 0 ? ` ${t('(fails soroe test)')}` : '',
      ),
      h('button', { type: 'button', class: s['button'], onClick: actions.rerun }, t('Rerun')),
    ),
    outside.length === 0
      ? h(
          'p',
          { class: `${s['section'] ?? ''} ${s['note'] ?? ''}` },
          t('Everything in the HTML and CSS meets the target.'),
        )
      : section(t('HTML and CSS below the target'), outside, actions),
    section(t('Below the target, but covered'), covered, actions),
    section(
      t('JavaScript in the files this story imports'),
      scripts,
      actions,
      t('For information: it never fails a test. Packages are not checked.'),
    ),
  );
}

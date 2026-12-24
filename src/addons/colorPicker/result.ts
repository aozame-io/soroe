/** The box below the toolbar button: the color in every notation, its variables and its contrast. */
import { badge, button, cx, h, icon, menuBody, muted, type Child } from '#ui';
import { contrastWith, formatColor, FORMATS, sameColor } from '#ui/page/color';
import type { Rgba } from '#ui/page/contrast';
import type { Picked } from '#ui/page/pointer';

import { t } from '../../client/i18n';
import { copy } from '../../client/manager/ui';
import { toolButton } from '../../manager';

import s from './picker.module.css';

export type Result = {
  color: Rgba;
  /** Known when it was read from an element. */
  use?: Picked['use'] | undefined;
  /** `undefined` until the preview answered. */
  variables?: readonly string[] | undefined;
  previous?: Rgba | undefined;
};

const MAX_VARIABLES = 8;
const WHITE: Rgba = [255, 255, 255, 1];
const BLACK: Rgba = [0, 0, 0, 1];

const swatch = (color: Rgba, small = false): HTMLElement =>
  h(
    'span',
    { class: cx(s['swatch'], small && s['is-small']), 'aria-hidden': 'true' },
    h('span', { style: `background: ${formatColor(color, 'HEX')}` }),
  );

const copyButton = (value: string): HTMLElement => toolCopy(value, t('Copy {value}', { value }));

function toolCopy(value: string, label: string): HTMLElement {
  const el = toolButton('copy', label, () => void copy(value, t('Copied')));
  el.removeAttribute('aria-pressed'); // it does something, and is not on or off
  return el;
}

const row = (...children: Child[]): HTMLElement => h('li', { class: s['row'] }, ...children);

function contrastRow(name: string, color: Rgba, background: Rgba): HTMLElement {
  const { ratio, passes } = contrastWith(color, background);
  const verdict =
    passes === undefined
      ? badge(t('Fails AA'), 'danger')
      : passes === 'AA large'
        ? badge(t('AA, large text'), 'warning')
        : badge(passes, 'success');
  return row(
    swatch(background, true),
    h('span', { class: s['against'] }, name),
    h('span', null, `${ratio}:1`),
    verdict,
  );
}

function variableRows(names: readonly string[]): Child {
  if (names.length === 0) return muted(t('No CSS variable has this color.'));
  const rest = names.length - MAX_VARIABLES;
  return h(
    'ul',
    { class: s['rows'] },
    names
      .slice(0, MAX_VARIABLES)
      .map((name) => row(h('code', { class: s['value'] }, name), copyButton(`var(${name})`))),
    rest > 0 ? row(muted(`+${String(rest)}`)) : null,
  );
}

const section = (title: string, content: Child): Child[] => [
  h('p', { class: s['title'] }, title),
  content,
];

export function resultBox(
  { color, use, variables, previous }: Result,
  onAgain: () => void,
  onClose: () => void,
): HTMLElement {
  const close = toolButton('close', t('Close'), onClose);
  close.removeAttribute('aria-pressed');
  return menuBody(
    { role: 'dialog', 'aria-label': t('Picked color'), tabindex: -1, class: s['result'] },
    h(
      'div',
      { class: s['head'] },
      swatch(color),
      h('strong', null, use === undefined ? t('Picked color') : t(use)),
      close,
    ),
    h(
      'ul',
      { class: s['rows'] },
      FORMATS.map((format) => {
        const value = formatColor(color, format);
        return row(
          h('span', { class: s['name'] }, format),
          h('code', { class: s['value'] }, value),
          copyButton(value),
        );
      }),
    ),
    ...(variables === undefined ? [] : section(t('CSS variables'), variableRows(variables))),
    ...section(
      t('Contrast'),
      h(
        'ul',
        { class: s['rows'] },
        previous === undefined || sameColor(previous, color)
          ? null
          : contrastRow(t('On the color before'), color, previous),
        contrastRow(t('On white'), color, WHITE),
        contrastRow(t('On black'), color, BLACK),
      ),
    ),
    button({ onClick: onAgain }, icon('eyedropper'), t('Pick another color')),
  );
}

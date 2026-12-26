/** The box below the toolbar button: the color in every notation, its variables and its contrast. */
import { badge, button, cx, h, menuBody, muted, type Child } from '#ui';
import { contrastWith, formatColor, FORMATS, sameColor, type Rgba } from '#ui/color';

import { t } from '../../client/i18n';
import { icon } from '../../client/icons';
import { copy } from '../../client/manager/ui';
import { toolButton } from '../../manager';
import type { Picked } from './shared';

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

const copyButton = (value: string): HTMLElement =>
  toolButton({
    icon: 'copy',
    label: t('Copy {value}', { value }),
    onClick: () => void copy(value, t('Copied')),
  });

const row = (...children: Child[]): HTMLElement => h('li', { class: s['row'] }, ...children);

function contrastRow(name: string, color: Rgba, background: Rgba): HTMLElement {
  const { ratio, passes } = contrastWith(color, background);
  const verdict =
    passes === undefined
      ? badge({ tone: 'danger' }, t('Fails AA'))
      : passes === 'AA large'
        ? badge({ tone: 'warning' }, t('AA, large text'))
        : badge({ tone: 'success' }, passes);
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
  return menuBody(
    { role: 'dialog', 'aria-label': t('Picked color'), tabindex: -1, class: s['result'] },
    h(
      'div',
      { class: s['head'] },
      swatch(color),
      h('strong', null, use === undefined ? t('Picked color') : t(use)),
      toolButton({ icon: 'close', label: t('Close'), onClick: onClose }),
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

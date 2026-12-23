/** The tables of the page "Tokens". The values come from the CSS, so they are never out of date. */
import { h } from '@soroe/ui';

import { resolveToken, tokensOf, type Theme } from './readTokens';
import { TOKENS, type TokenGroup, type TokenName } from './tokenNames';
import { USES } from './tokenUses';

import baseCss from '../../ui/src/tokens/base.css' with { type: 'text' };
import purposeCss from '../../ui/src/tokens/purpose.css' with { type: 'text' };
import s from './tokenTable.module.css';

const css = `${baseCss}\n${purposeCss}`;
const BY_THEME = { light: tokensOf(css, 'light'), dark: tokensOf(css, 'dark') };

const COLORS: ReadonlySet<TokenGroup> = new Set<TokenGroup>(['color', 'part', 'code']);

const text = (style: string): Node => h('span', { style }, 'Button 日本語 123');
const bar = (value: string): Node => h('span', { class: s['bar'], style: `width:${value}` });
const box = (style: string): Node => h('span', { class: s['box'], style });

/** A sample with one variable. Colors have a table of their own; layers and motion have nothing to see. */
const SAMPLES: Partial<Record<TokenGroup, (value: string) => Node>> = {
  text: (value) => text(`font-size:${value}`),
  weight: (value) => text(`font-weight:${value}`),
  font: (value) => text(`font-family:${value}`),
  space: bar,
  icon: bar,
  control: bar,
  radius: (value) => box(`border-radius:${value}`),
  shadow: (value) => box(`box-shadow:${value};border:0`),
};

function colorCell(theme: Theme, name: string): Node {
  return h(
    'span',
    { class: s['sample'], 'data-soroe-theme': theme },
    h('span', { class: s['swatch'], style: `background:var(${name})` }),
    h('span', { class: s['value'] }, resolveToken(BY_THEME[theme], name)),
  );
}

const row = (cells: (Node | string | null)[]): Node =>
  h(
    'tr',
    null,
    cells.map((cell) => h('td', null, cell)),
  );

const HEADS = {
  en: {
    name: 'Name',
    use: 'Where it is used',
    light: 'Light',
    dark: 'Dark',
    value: 'Value',
    sample: 'Sample',
  },
  ja: {
    name: '名前',
    use: '使いどころ',
    light: 'ライト',
    dark: 'ダーク',
    value: '値',
    sample: '見本',
  },
  zh: { name: '名称', use: '用途', light: '浅色', dark: '深色', value: '值', sample: '示例' },
};

/** The table of one group. Colors are in light and dark, side by side. */
export function tokenTable(group: TokenGroup, language: 'en' | 'ja' | 'zh' = 'en'): Node {
  const isColor = COLORS.has(group);
  const { name: nameHead, use: useHead, light, dark, value, sample } = HEADS[language];
  const heads = [nameHead, useHead, ...(isColor ? [light, dark] : [value, sample])];
  const rows = Object.entries(TOKENS[group]).map(([name, english]) => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the keys of TOKENS are the names
    const use = language === 'en' ? english : USES[language][name as TokenName];
    const code = h('span', { class: s['name'] }, name);
    return isColor
      ? row([code, use, colorCell('light', name), colorCell('dark', name)])
      : row([
          code,
          use,
          h('span', { class: s['value'] }, resolveToken(BY_THEME.light, name)),
          SAMPLES[group]?.(`var(${name})`) ?? null,
        ]);
  });
  return h(
    'table',
    { class: s['table'] },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        heads.map((head) => h('th', null, head)),
      ),
    ),
    h('tbody', null, rows),
  );
}

/** The base colors by family, such as `gray`, from light to dark. */
export function basePalette(): { title: string; colors: Record<string, string> }[] {
  const families = new Map<string, Record<string, string>>();
  for (const [name, value] of BY_THEME.light) {
    const m = /^--soroe-base-(?<family>[a-z]+)-(?<step>\d+)$/u.exec(name);
    if (m?.groups === undefined) continue;
    const { family = '', step = '' } = m.groups;
    families.set(family, { ...families.get(family), [step]: value });
  }
  return [...families].map(([title, colors]) => ({ title, colors }));
}

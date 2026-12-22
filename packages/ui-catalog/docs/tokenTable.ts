/** 「トークン」のページの表。値は CSS から読むので、トークンを変えてもこの表は直さなくてよい。 */
import { h } from '@soroe/ui';

import { resolveToken, tokensOf, type Theme } from './readTokens';
import { TOKENS, type TokenGroup } from './tokenNames';

import baseCss from '../../ui/src/tokens/base.css' with { type: 'text' };
import purposeCss from '../../ui/src/tokens/purpose.css' with { type: 'text' };
import s from './tokenTable.module.css';

const css = `${baseCss}\n${purposeCss}`;
const BY_THEME = { light: tokensOf(css, 'light'), dark: tokensOf(css, 'dark') };

const COLORS: ReadonlySet<TokenGroup> = new Set<TokenGroup>(['color', 'part', 'code']);

const text = (style: string): Node => h('span', { style }, 'Button 日本語 123');
const bar = (value: string): Node => h('span', { class: s['bar'], style: `width:${value}` });
const box = (style: string): Node => h('span', { class: s['box'], style });

/** 変数を 1 つ当てた見本。色の表と、絵にならないもの（重なり順・動き）には無い */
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

/** 1 つのまとまりの表。色はライトとダークを並べる */
export function tokenTable(group: TokenGroup): Node {
  const isColor = COLORS.has(group);
  const heads = isColor
    ? ['名前', '使いどころ', 'ライト', 'ダーク']
    : ['名前', '使いどころ', '値', '見本'];
  const rows = Object.entries(TOKENS[group]).map(([name, use]) => {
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

/** 元の色の一覧。`gray` のような系統ごとに、薄い順 */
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

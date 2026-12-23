/**
 * レポートのページを組む道具。部品は Soroe UI（packages/ui を `mise run pack:ui` で dist/ui に書き出したもの）を、
 * 作るときに HTML にする。hono/jsx の版を使うのは、文字列にするのに外のパッケージが要らないから。
 */
import { join, resolve } from 'node:path';

import { type Child, type FC, jsx } from 'hono/jsx';

import type { Collected } from './collect';
import { rec } from './json';
import type { Compared, Summary } from './summary';
import { WINDOW_LABEL } from './time';

export const UI_DIR = resolve(import.meta.dir, '../../dist/ui');

export const show = (value: number | null, unit = ''): string =>
  value === null ? '—' : `${value.toLocaleString('ja-JP')}${unit}`;

type Props = Record<string, unknown> | null;
const isPart = (value: unknown): value is FC => typeof value === 'function';

/** Soroe UI の部品の名前か、HTML の要素の名前で、要素を作る */
type Node = ReturnType<typeof jsx>;
async function element(): Promise<(name: string, props: Props, ...children: Child[]) => Node> {
  if (!(await Bun.file(join(UI_DIR, 'hono.server.js')).exists()))
    throw new Error('dist/ui が無い。先に `mise run pack:ui` を走らせる');
  const loaded: unknown = await import(join(UI_DIR, 'hono.server.js'));
  const ui = rec(loaded);
  return (name, props, ...children) => {
    const part = ui[name];
    return jsx(isPart(part) ? part : name, props, ...children);
  };
}

export type Kit = Awaited<ReturnType<typeof kit>>;
/** ページのどの節も使う部品 */
export async function kit(data: Collected, summary: Summary) {
  const h = await element();
  const span = WINDOW_LABEL[data.bucket];
  const stat = (label: string, value: string, hint: string, more: object = {}): Child =>
    h('Stat', { label, value, hint, ...more });
  const table = (label: string, head: readonly string[], body: readonly string[][]): Child =>
    h('Table', {
      label,
      children: [
        h(
          'thead',
          null,
          h(
            'tr',
            null,
            head.map((cell, i) => h('th', { scope: 'col', class: i > 0 ? 'num' : '' }, cell)),
          ),
        ),
        h(
          'tbody',
          null,
          body.map((row) =>
            h(
              'tr',
              null,
              row.map((cell, i) =>
                i > 0 ? h('td', { class: 'num' }, cell) : h('th', { scope: 'row' }, cell),
              ),
            ),
          ),
        ),
      ],
    });
  return {
    h,
    data,
    s: summary,
    span,
    stat,
    table,
    grid: (...children: Child[]): Child => h('Grid', { column: 's' }, ...children),
    /** 題名つきの箱に入れたグラフ。数字が無ければ、そう書く */
    chart: (title: string, svg: string): Child =>
      h(
        'Card',
        { title, level: 3 },
        svg === ''
          ? h('Muted', null, 'まだ数字が無い')
          : h('div', { class: 'chart', dangerouslySetInnerHTML: { __html: svg } }),
      ),
    section: (title: string, lead: string, ...children: Child[]): Child =>
      h(
        'Stack',
        { gap: 'm' },
        h('Heading', { level: 2 }, title),
        lead === '' ? null : h('Muted', null, lead),
        ...children,
      ),
    /** その前の幅との差。上がるのが良いか悪いかは、数字ごとに違う */
    versus: (value: Compared, unit: string, goodUp: boolean): object => {
      if (value.last === null || value.prev === null)
        return { change: `その前の${span}は数字が無い` };
      const change = `その前の${span}は ${show(value.prev, unit)}`;
      if (value.last === value.prev) return { change };
      const up = value.last > value.prev;
      return { change, trend: up ? 'up' : 'down', tone: up === goodUp ? 'success' : 'danger' };
    },
  };
}

/** 「部品の一覧」のページの表と、できた数。 */
import { h } from '@soroe/ui';

import { GROUPS } from './componentList';

import s from './tokenTable.module.css';

const HEADS = ['部品', 'Soroe UI', 'React Aria', 'Mantine'];

const cells = (tag: 'td' | 'th', values: (Node | string)[]): Node =>
  h(
    'tr',
    null,
    values.map((value) => h(tag, null, value)),
  );

export function componentTable(group: string): Node {
  const rows = (GROUPS[group] ?? []).map((part) =>
    cells('td', [
      part.title,
      part.have === undefined ? 'これから' : h('span', { class: s['name'] }, part.have),
      part.aria ?? '—',
      part.mantine ?? '—',
    ]),
  );
  return h(
    'table',
    { class: s['table'] },
    h('thead', null, cells('th', HEADS)),
    h('tbody', null, rows),
  );
}

export function progressText(): string {
  const all = Object.values(GROUPS).flat();
  const done = all.filter((part) => part.have !== undefined);
  return `${String(all.length)} 個のうち ${String(done.length)} 個ができています。`;
}

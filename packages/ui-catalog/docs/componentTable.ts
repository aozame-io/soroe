/** The tables of the page "All components", and how many are done. */
import { h } from '@soroe/ui';

import { GROUPS } from './componentList';
import { COMPONENT_TITLES } from './componentTitles';

import s from './tokenTable.module.css';

type Language = 'en' | 'ja' | 'zh';

const COMPONENT = { en: 'Component', ja: '部品', zh: '组件' };
const PLANNED = { en: 'Not yet', ja: 'これから', zh: '计划中' };

const cells = (tag: 'td' | 'th', values: (Node | string)[]): Node =>
  h(
    'tr',
    null,
    values.map((value) => h(tag, null, value)),
  );

/** `group` is its English name, in every language. */
export function componentTable(group: string, language: Language = 'en'): Node {
  const titles: Readonly<Record<string, string>> =
    language === 'en' ? {} : COMPONENT_TITLES[language];
  const rows = (GROUPS[group] ?? []).map((part) =>
    cells('td', [
      titles[part.title] ?? part.title,
      part.have === undefined ? PLANNED[language] : h('span', { class: s['name'] }, part.have),
      part.aria ?? '—',
      part.mantine ?? '—',
    ]),
  );
  return h(
    'table',
    { class: s['table'] },
    h('thead', null, cells('th', [COMPONENT[language], 'Soroe UI', 'React Aria', 'Mantine'])),
    h('tbody', null, rows),
  );
}

/** How many components the list has, and how many of them are there. */
export function progress(): { all: string; done: string } {
  const all = Object.values(GROUPS).flat();
  const done = all.filter((part) => part.have !== undefined);
  return { all: String(all.length), done: String(done.length) };
}

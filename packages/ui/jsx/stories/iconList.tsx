/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
// oxlint-disable-next-line import/no-namespace -- 全部のアイコンを並べる
import * as icons from '@soroe/icons';

import { useState } from '#jsx';

import { listIcons } from '../../../icons/list' with { type: 'macro' };
import { Empty, Heading, NoticeArea, SearchField, SegmentedControl, Toast } from '../index';

import s from './iconList.module.css';

/** Read while the catalog is built, so a new icon is here without a line in this file. */
const ALL = await listIcons();
const drawn = new Map(Object.entries(icons));

const FRAMEWORKS = [
  { id: 'react', title: 'React' },
  { id: 'preact', title: 'Preact' },
  { id: 'hono', title: 'hono/jsx' },
] as const;
type Framework = (typeof FRAMEWORKS)[number]['id'];

/** What people may type for an icon: its name, whole and in words, its comment and its group. */
const wordsOf = ({ name, words, group }: (typeof ALL)[number]): string[] =>
  `${name} ${name.replaceAll(/(?<=[a-z])(?=[A-Z])/gu, ' ')} ${words} ${group}`
    .toLowerCase()
    .split(/[^a-z]+/u);

/** The icons with words that start with each of the typed ones: `arrow` is not in `narrow`. */
function find(search: string): typeof ALL {
  const typed = search.toLowerCase().trim().split(/\s+/u);
  return ALL.filter((icon) => {
    const words = wordsOf(icon);
    return typed.every((start) => words.some((word) => word.startsWith(start)));
  });
}

/** All icons of @soroe/icons, to search. A click copies the line that imports the icon. */
export function IconList() {
  const [search, setSearch] = useState('');
  const [framework, setFramework] = useState<Framework>('react');
  const [note, setNote] = useState<{ text: string; tone: 'success' | 'danger' }>();
  const found = find(search);

  const copy = async (name: string): Promise<void> => {
    const line = `import { ${name} } from '@soroe/icons/${framework}';`;
    try {
      await navigator.clipboard.writeText(line);
      setNote({ text: `Copied: ${line}`, tone: 'success' });
    } catch {
      setNote({ text: `The browser did not allow it. Copy it by hand: ${line}`, tone: 'danger' });
    }
  };

  return (
    <div className={s['list']}>
      <div className={s['bar']}>
        <SearchField
          aria-label="Search the icons"
          clearLabel="Clear"
          value={search}
          onInput={(e) => setSearch(e.currentTarget.value)}
        />
        <SegmentedControl
          label="Framework"
          items={FRAMEWORKS}
          selected={framework}
          onSelect={setFramework}
        />
        <span role="status">{`${String(found.length)} icons`}</span>
      </div>
      {found.length === 0 ? <Empty>No icon has these words.</Empty> : null}
      {[...Map.groupBy(found, ({ group }) => group)].map(([group, inGroup]) => (
        <section key={group}>
          <Heading level={2}>{group}</Heading>
          <ul className={s['icons']}>
            {inGroup.map(({ name, words }) => {
              const Drawn = drawn.get(name);
              return (
                <li key={name}>
                  <button
                    type="button"
                    className={s['icon']}
                    title={words}
                    onClick={() => void copy(name)}
                  >
                    <span className={s['drawing']}>{Drawn === undefined ? null : <Drawn />}</span>
                    {name}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <NoticeArea>
        {note === undefined ? null : (
          <Toast tone={note.tone} closeLabel="Close" onClose={() => setNote(undefined)}>
            {note.text}
          </Toast>
        )}
      </NoticeArea>
    </div>
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
// oxlint-disable-next-line import/no-namespace -- 全部のアイコンを並べる
import * as icons from '@soroe/icons';
import { listIcons } from '@soroe/icons/list' with { type: 'macro' };
import { findIcons, importLine, type Style } from '@soroe/icons/search';
// oxlint-disable-next-line import/no-namespace -- 全部のアイコンを並べる
import * as solidIcons from '@soroe/icons/solid';
import { Empty, Heading, NoticeArea, SearchField, SegmentedControl, Toast } from '@soroe/ui/preact';

import { useState } from '#jsx';

import s from './iconList.module.css';

/** Read while the catalog is built, so a new icon is here without a line in this file. */
const ALL = await listIcons();
const drawn = new Map(Object.entries(icons));
const solid = new Map(Object.entries(solidIcons));
/** `SearchIcon` → `SearchSolidIcon` */
const solidOf = (name: string) => solid.get(name.replace(/Icon$/u, 'SolidIcon'));

const STYLES = [
  { id: 'line', title: 'Line' },
  { id: 'solid', title: 'Solid' },
  { id: 'duotone', title: 'Two-tone' },
  { id: 'sharp', title: 'Sharp' },
] as const satisfies readonly { id: Style; title: string }[];

const FRAMEWORKS = [
  { id: 'react', title: 'React' },
  { id: 'preact', title: 'Preact' },
  { id: 'hono', title: 'hono/jsx' },
] as const;
type Framework = (typeof FRAMEWORKS)[number]['id'];

/** All icons of @soroe/icons, to search. A click copies the line that imports the icon. */
export function IconList() {
  const [search, setSearch] = useState('');
  const [framework, setFramework] = useState<Framework>('react');
  const [style, setStyle] = useState<Style>('line');
  const [note, setNote] = useState<{ text: string; tone: 'success' | 'danger' }>();
  const found = findIcons(ALL, search);
  const count = [...found.values()].reduce((sum, { length }) => sum + length, 0);

  const copy = async (name: string): Promise<void> => {
    const line = importLine(name, framework, style);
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
        <SegmentedControl label="Style" items={STYLES} selected={style} onSelect={setStyle} />
        <span role="status">{`${String(count)} icons`}</span>
      </div>
      {count === 0 ? <Empty>No icon has these words.</Empty> : null}
      {[...found].map(([group, inGroup]) => (
        <section key={group}>
          <Heading level={2}>{group}</Heading>
          <ul className={[s['icons'], s[`is-${style}`]].join(' ')}>
            {inGroup.map(({ name, words }) => {
              const Drawn = style === 'solid' ? solidOf(name) : drawn.get(name);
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

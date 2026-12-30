/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The list of the search window: a listbox whose options the arrow keys of the box walk. */
import { cx } from '#ui';
import { ComponentIcon, FileIcon, FileTextIcon, FilterIcon, SettingsIcon } from '#ui/icons';
import { Link } from '#ui/jsx';

import { t } from '../../common/i18n';
import { Icon } from '../icon';
import type { SearchRow } from './searchRows';
import { LIST, rowId, type SearchSection } from './searchSections';
import type { Piece } from './textSearch';

import s from './searchWindow.module.css';

const ICONS = {
  page: FileTextIcon,
  docs: FileTextIcon,
  component: ComponentIcon,
  prop: SettingsIcon,
  story: FileIcon,
  tag: FilterIcon,
} as const;

const LABELS = {
  page: 'Docs page',
  docs: 'Docs page',
  component: 'Component',
  prop: 'Prop',
  story: 'Story',
  tag: 'Tag',
} as const;

function Pieces({ of }: { of: Piece[] }) {
  return of.map(({ text, hit, at }) => (hit ? <mark key={at}>{text}</mark> : text));
}

type RowProps = {
  row: SearchRow;
  at: number;
  isChosen: boolean;
  onChoose: (row: SearchRow) => void;
  onOpen: (row: SearchRow) => void;
};

function Row({ row, at, isChosen, onChoose, onOpen }: RowProps) {
  const { kind, entry, title, path, text } = row;
  return (
    <Link
      id={rowId(at)}
      role="option"
      aria-selected={isChosen ? 'true' : 'false'}
      tabIndex={-1}
      className={cx(s['row'], isChosen && s['is-chosen'])}
      href={`?path=/${entry.type}/${entry.id}`}
      data-kind={kind}
      // Not `mouseenter`: a list that scrolls under a resting pointer must not change the choice
      onMouseMove={() => {
        if (!isChosen) onChoose(row);
      }}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onOpen(row);
      }}
    >
      <Icon name={ICONS[kind]} />
      <span class={s['body']}>
        <span>
          <Pieces of={title} />
        </span>
        <span class={s['path']}>{[t(LABELS[kind]), path].filter(Boolean).join(' · ')}</span>
        {text.length === 0 ? null : (
          <span class={s['text']}>
            <Pieces of={text} />
          </span>
        )}
      </span>
    </Link>
  );
}

type ResultsProps = {
  sections: readonly SearchSection[];
  /** How many rows are drawn, over all sections. */
  drawn: number;
  chosen: number;
  onChoose: (row: SearchRow) => void;
  onOpen: (row: SearchRow) => void;
};

export function SearchResults({ sections, drawn, chosen, onChoose, onOpen }: ResultsProps) {
  return (
    <div id={LIST} role="listbox" aria-label={t('Search')}>
      {sections.map(({ title, rows, start, isCounted, note }) =>
        (rows.length === 0 && note === undefined) || start >= drawn ? null : (
          <div key={title} role="group" aria-label={title}>
            <div class={s['heading']} aria-hidden="true">
              {title}
              {isCounted ? <span>{rows.length}</span> : null}
              {note === undefined ? null : <span>{note}</span>}
            </div>
            {rows.slice(0, drawn - start).map((row, i) => (
              <Row
                key={row.key}
                row={row}
                at={start + i}
                isChosen={start + i === chosen}
                onChoose={onChoose}
                onOpen={onOpen}
              />
            ))}
          </div>
        ),
      )}
    </div>
  );
}

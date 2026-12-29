/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The grid page (./grid.ts): components side by side or as a list of names, each a link to its story. */
import { useEffect, useRef } from '#preact';
import { cx } from '#ui';
import { ChevronRightIcon } from '#ui/icons';
import { Button, Empty, SearchField, Select, SegmentedControl } from '#ui/jsx';

import { t } from '../../i18n';
import { Icon } from '../icon';
import { ChangeMark } from '../review/changesParts';
import type { GridChanges } from '../review/gridChanges';
import type { GridOf, GridSection } from './gridEntries';

import s from './componentGrid.module.css';

export type GridSize = 's' | 'm' | 'l';
export type GridView = 'cards' | 'list';

export type GridPageProps = {
  sections: readonly GridSection[];
  of: GridOf;
  view: GridView;
  /** Of the cards. */
  size: GridSize;
  /** The groups to choose from, and the chosen one (`''`: all). */
  groups: readonly string[];
  group: string;
  /** What is searched for, `''` for nothing. */
  query: string;
  /** The titles of the closed sections. */
  closed: ReadonlySet<string>;
  /** What changed since before, as far as the catalog knows. */
  changes: GridChanges;
  onSearch: (typed: string) => void;
  onFold: (titles: readonly string[], close: boolean) => void;
  onOf: (of: GridOf) => void;
  onView: (view: GridView) => void;
  onSize: (size: GridSize) => void;
  onGroup: (group: string) => void;
  onOpen: (id: string) => void;
  /** The cells (`[data-story]`) are there, or others than before: their previews go into `layer`. */
  onCells: (cells: HTMLElement[], layer: HTMLElement) => void;
  onLeave: () => void;
};

const spaced = (path: string): string => path.split('/').join(' / ');

type CellsProps = Pick<GridPageProps, 'view' | 'onOpen'> & { section: GridSection };

/** Only the cards have a `data-story`, so the list draws no previews. */
function Cells({ section, view, onOpen }: CellsProps) {
  const isList = view === 'list';
  return (
    <ul class={isList ? s['grid-list'] : s['grid-cells']}>
      {section.cells.map(({ id, name, label, change }) => (
        <li key={id} class={isList ? s['grid-row'] : s['grid-cell']}>
          {isList ? null : <div class={s['grid-picture']} data-story={id} />}
          {/* oxlint-disable-next-line react/forbid-elements -- セルや行の全体を押せるようにするリンクで、文字のリンクの見た目は要らない */}
          <a
            class={s['grid-name']}
            href={`?path=/story/${id}`}
            title={label}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onOpen(id);
            }}
          >
            {name}
          </a>
          {isList && section.title !== '' ? (
            <span class={s['grid-group']}>{spaced(section.title)}</span>
          ) : null}
          {change === undefined ? null : (
            <span class={s['grid-change']}>
              <ChangeMark change={change} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

type SectionProps = CellsProps & {
  /** `undefined`: it is the only one and has no title, so there is nothing to close. */
  open: boolean | undefined;
  onFold: GridPageProps['onFold'];
};

/** A closed section has no cells, so that their previews are free for others. */
function Section({ section, view, open, onFold, onOpen }: SectionProps) {
  const { title, cells } = section;
  return (
    <section class={s['grid-section']}>
      {open === undefined ? null : (
        <h2>
          <Button
            quiet
            aria-expanded={open ? 'true' : 'false'}
            onClick={() => onFold([title], open)}
          >
            <span class={cx(s['grid-chevron'], open && s['is-open'])}>
              <Icon name={ChevronRightIcon} />
            </span>
            {title === '' ? t('No group') : spaced(title)}
            <span class={s['grid-count']}>{cells.length}</span>
          </Button>
        </h2>
      )}
      {open === false ? null : <Cells section={section} view={view} onOpen={onOpen} />}
    </section>
  );
}

const TITLES = {
  all: { components: 'All components', stories: 'All stories' },
  changed: { components: 'Changed components', stories: 'Changed stories' },
} as const;

export function GridPage(p: GridPageProps) {
  const { sections, of, view, size, groups, group, query, closed, changes, onFold } = p;
  const { onOpen, onCells, onLeave } = p;
  const list = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => onLeave, [onLeave]);
  useEffect(() => {
    if (list.current === null || layer.current === null) return;
    onCells([...list.current.querySelectorAll<HTMLElement>('[data-story]')], layer.current);
  }, [sections, closed, view, size, onCells]);
  const n = sections.reduce((sum, { cells }) => sum + cells.length, 0);
  const titles = sections.map(({ title }) => title);
  const isPlain = titles.length === 1 && titles[0] === '';
  // Not away while searching: what is found would jump
  const folds = titles.length > 1 || query !== '';
  return (
    <div class={s['grid']} data-size={size}>
      <header class={s['grid-head']}>
        <h1>{t(TITLES[changes.only ? 'changed' : 'all'][of])}</h1>
        <span class={s['grid-count']}>{n}</span>
        <span class={s['grid-choices']}>
          <span class={s['grid-search']}>
            <SearchField
              aria-label={t('Filter by name')}
              placeholder={t('Filter by name')}
              clearLabel={t('Clear search')}
              defaultValue={query}
              onInput={(e) => p.onSearch(e.currentTarget.value)}
            />
          </span>
          {groups.length < 2 ? null : (
            <Select
              aria-label={t('Group')}
              value={group}
              onChange={(e) => p.onGroup(e.currentTarget.value)}
            >
              <option value="">{t('All groups')}</option>
              {groups.map((path) => (
                <option key={path} value={path}>
                  {spaced(path)}
                </option>
              ))}
            </Select>
          )}
          <SegmentedControl
            label={t('Show')}
            items={[
              { id: 'components', title: t('Components') },
              { id: 'stories', title: t('Stories') },
            ]}
            value={of}
            onChange={p.onOf}
          />
          <SegmentedControl
            label={t('View')}
            items={[
              { id: 'cards', title: t('Cards') },
              { id: 'list', title: t('List') },
            ]}
            value={view}
            onChange={p.onView}
          />
          {/* Not away in the list: the choice beside it would jump from under the pointer */}
          <SegmentedControl
            label={t('Size')}
            disabled={view === 'list'}
            items={[
              { id: 's', title: t('Small') },
              { id: 'm', title: t('Medium') },
              { id: 'l', title: t('Large') },
            ]}
            value={size}
            onChange={p.onSize}
          />
        </span>
      </header>
      {folds || changes.choice !== undefined ? (
        <div class={s['grid-folds']}>
          {folds ? (
            <>
              <Button size="s" onClick={() => onFold(titles, false)}>
                {t('Expand all')}
              </Button>
              <Button size="s" onClick={() => onFold(titles, true)}>
                {t('Collapse all')}
              </Button>
            </>
          ) : null}
          {changes.choice === undefined ? null : (
            <span class={s['grid-only']}>{changes.choice}</span>
          )}
        </div>
      ) : null}
      {changes.notes}
      {n === 0 && !changes.explained ? (
        <Empty>
          {query === ''
            ? t('No stories to show. Check the filters of the sidebar.')
            : t('No stories match your search.')}
        </Empty>
      ) : null}
      <div class={s['grid-body']}>
        <div ref={list}>
          {sections.map((section) => (
            <Section
              key={section.title}
              section={section}
              view={view}
              open={isPlain ? undefined : !closed.has(section.title)}
              onFold={onFold}
              onOpen={onOpen}
            />
          ))}
        </div>
        <div ref={layer} class={s['grid-layer']} aria-hidden="true" inert />
      </div>
      {changes.pages}
    </div>
  );
}

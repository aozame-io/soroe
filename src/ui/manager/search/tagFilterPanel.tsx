/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The tag filter button next to the search box and its panel, as Storybook's: built-in filters
 * (Documentation / Play / Testing) and the tags of the index with counts, each one included with
 * its checkbox or excluded with "Exclude"; "Select all" / "Clear filters", and "Reset filters"
 * back to the config's default selection.
 */
import { FilterIcon, ResetIcon } from '#ui/icons';
import { Button, Choice, IconButton, MenuBody, Muted, Tool } from '#ui/jsx';

import type { IndexEntry } from '../../../shared/types';
import { t, tNodes } from '../../common/i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { toStatusSelection, type StatusSelection } from '../sidebar/statuses';
import { state } from '../state';
import { statusFilterItems } from '../statusApi';
import { syncUrl } from '../url';
import {
  BUILT_IN_FILTERS,
  BUILT_IN_TAGS,
  defaultTagSelection,
  filterableEntries,
  hiddenFromPanel,
  serializeTagsParam,
  type TagSelection,
} from './tagFilter';

import s from './tagFilter.module.css';

type Item = { id: string; type: 'built-in' | 'tag' | 'status'; title: string; count: number };
type Selection = { included: string[]; excluded: string[] };

const builtInTitles = (): Record<string, string> => ({
  _docs: t('Documentation'),
  _play: t('Play'),
  _test: t('Testing'),
});

function items(): Item[] {
  const entries = filterableEntries(state.index);
  const count = (pass: (e: IndexEntry) => boolean): number => entries.filter(pass).length;
  const builtIn = Object.entries(builtInTitles()).map(([id, title]) => ({
    id,
    type: 'built-in' as const,
    title,
    count: count((e) => BUILT_IN_FILTERS[id]?.(e, false) === true),
  }));
  const hidden = hiddenFromPanel();
  const tags = [...new Set(entries.flatMap((e) => e.tags))]
    .filter((tag) => !BUILT_IN_TAGS.has(tag) && !hidden.has(tag))
    .toSorted()
    .map((tag) => ({
      id: tag,
      type: 'tag' as const,
      title: tag,
      count: count((e) => e.tags.includes(tag)),
    }));
  return [...builtIn.filter((i) => i.count > 0), ...tags];
}

const active = (): number =>
  state.tagFilters.included.length +
  state.tagFilters.excluded.length +
  state.statusFilters.included.length +
  state.statusFilters.excluded.length;
const same = (a: TagSelection, b: TagSelection): boolean =>
  serializeTagsParam(a) === serializeTagsParam(b);

type FilterItemProps = { item: Item; selection: Selection; change: (next: Selection) => void };

function FilterItem({ item, selection, change }: FilterItemProps) {
  const { id, type, title, count } = item;
  const { included, excluded } = selection;
  const isExcluded = excluded.includes(id);
  const isOn = isExcluded || included.includes(id);
  const without = {
    included: included.filter((other) => other !== id),
    excluded: excluded.filter((other) => other !== id),
  };
  const include = (): void => change({ ...without, included: [...without.included, id] });
  const exclude = (): void => change({ ...without, excluded: [...without.excluded, id] });
  const kind = { 'built-in': t('built-in'), tag: t('tag'), status: t('status') }[type];
  const filter = isExcluded ? t('exclude {title}', { title }) : title;
  const Count = isExcluded ? 's' : 'span';
  return (
    <div class={s['filter-item']}>
      <Choice
        type="checkbox"
        className={s['filter-label']}
        title={t(isOn ? 'Remove {kind} filter: {title}' : 'Add {kind} filter: {title}', {
          kind,
          title,
        })}
        checked={isOn}
        aria-label={t('{kind} filter: {title}', { kind, title: filter })}
        data-tag={title}
        onChange={() => (isOn ? change(without) : include())}
      >
        {title}
        {isExcluded ? <Muted>{` ${t('(excluded)')}`}</Muted> : null}
      </Choice>
      <Count class={s['filter-count']}>{count}</Count>
      <Button
        size="s"
        className={s['filter-invert']}
        aria-label={t(isExcluded ? 'Include {kind}: {title}' : 'Exclude {kind}: {title}', {
          kind,
          title,
        })}
        onClick={isExcluded ? include : exclude}
      >
        {t(isExcluded ? 'Include' : 'Exclude')}
      </Button>
    </div>
  );
}

type FiltersProps = {
  change: (next: TagSelection) => void;
  changeStatuses: (next: StatusSelection) => void;
};

function Filters({ change, changeStatuses }: FiltersProps) {
  const tagItems = items();
  const all: Item[] = [...tagItems, ...statusFilterItems()];
  if (all.length === 0)
    return (
      <p class={s['filter-empty']}>
        {tNodes('No tags yet. Add {tags} to stories to filter them here.', {
          tags: <code>tags</code>,
        })}
      </p>
    );
  const defaults = defaultTagSelection();
  const groups = (['built-in', 'status', 'tag'] as const)
    .map((type) => ({ type, list: all.filter((item) => item.type === type) }))
    .filter(({ list }) => list.length > 0);
  return (
    <>
      <div class={s['filter-head']}>
        {active() === 0 ? (
          <Button
            id="select-all"
            onClick={() => change({ included: tagItems.map((i) => i.id), excluded: [] })}
          >
            {t('Select all')}
          </Button>
        ) : (
          <Button
            id="deselect-all"
            onClick={() => {
              changeStatuses({ included: [], excluded: [] });
              change({ included: [], excluded: [] });
            }}
          >
            {t('Clear filters')}
          </Button>
        )}
        {defaults.included.length + defaults.excluded.length > 0 ? (
          <IconButton
            icon={<ResetIcon />}
            label={t('Reset filters')}
            id="reset-filters"
            title={t('Reset to default selection')}
            disabled={same(state.tagFilters, defaults)}
            onClick={() => change(defaults)}
          />
        ) : null}
      </div>
      {groups.map(({ type, list }) => (
        <div key={type} class={s['filter-group']}>
          {list.map((item) =>
            type === 'status' ? (
              <FilterItem
                key={item.id}
                item={item}
                selection={state.statusFilters}
                change={(next) => changeStatuses(toStatusSelection(next))}
              />
            ) : (
              <FilterItem key={item.id} item={item} selection={state.tagFilters} change={change} />
            ),
          )}
        </div>
      ))}
    </>
  );
}

type TagFilterProps = { app: App; open: boolean; setOpen: (open: boolean) => void };

/** The button and the panel it opens. The sidebar draws both again (`App.renderSidebar`). */
export function TagFilter({ app, open, setOpen }: TagFilterProps) {
  const n = active();
  const label =
    n === 0
      ? t('Tag filters')
      : t(n === 1 ? '{n} active tag filter' : '{n} active tag filters', { n });
  const changed = (): void => {
    syncUrl();
    app.renderSidebar();
  };
  return (
    <>
      <Tool
        aria-haspopup="dialog"
        aria-expanded={open ? 'true' : 'false'}
        aria-label={label}
        title={label}
        active={n > 0}
        onClick={() => setOpen(!open)}
      >
        <Icon name={FilterIcon} size="l" />
      </Tool>
      <MenuBody
        className={s['filter-panel']}
        role="dialog"
        aria-label={t('Tag filters')}
        hidden={!open}
      >
        {open ? (
          <Filters
            change={(next) => {
              state.tagFilters = next;
              changed();
            }}
            changeStatuses={(next) => {
              state.statusFilters = next;
              changed();
            }}
          />
        ) : null}
      </MenuBody>
    </>
  );
}

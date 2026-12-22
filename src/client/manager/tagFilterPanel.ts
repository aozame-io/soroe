/**
 * The tag filter button next to the search box and its panel, as Storybook's: built-in filters
 * (Documentation / Play / Testing) and the tags of the index with counts, each one included with
 * its checkbox or excluded with "Exclude"; "Select all" / "Clear filters", and "Reset filters"
 * back to the config's default selection.
 */
import type { IndexEntry } from '../../types';
import { t, tNodes } from '../i18n';
import type { App } from './app';
import { h, icon } from './dom';
import { state } from './state';
import { statusFilterItems } from './statusApi';
import { toStatusSelection, type StatusSelection } from './statuses';
import {
  BUILT_IN_FILTERS,
  BUILT_IN_TAGS,
  defaultTagSelection,
  filterableEntries,
  hiddenFromPanel,
  serializeTagsParam,
  type TagSelection,
} from './tagFilter';
import { searchRow } from './ui';
import { syncUrl } from './url';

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

function itemRow(it: Item, selection: Selection, change: (next: Selection) => void): HTMLElement {
  const { included, excluded } = selection;
  const isIncluded = included.includes(it.id);
  const isExcluded = excluded.includes(it.id);
  const without = {
    included: included.filter((id) => id !== it.id),
    excluded: excluded.filter((id) => id !== it.id),
  };
  const { title } = it;
  const kind = {
    'built-in': t('built-in'),
    tag: t('tag'),
    status: t('status'),
  }[it.type];
  const filter = isExcluded ? t('exclude {title}', { title }) : title;
  return h(
    'div',
    { class: `soroe-filter-item ${isExcluded ? 'is-excluded' : ''}` },
    h(
      'label',
      {
        class: 'soroe-filter-label',
        title: t(
          isIncluded || isExcluded ? 'Remove {kind} filter: {title}' : 'Add {kind} filter: {title}',
          { kind, title },
        ),
      },
      h('input', {
        type: 'checkbox',
        checked: isIncluded || isExcluded,
        'aria-label': t('{kind} filter: {title}', { kind, title: filter }),
        'data-tag': it.title,
        onChange: () => {
          change(
            isIncluded || isExcluded
              ? without
              : { ...without, included: [...without.included, it.id] },
          );
        },
      }),
      h(
        'span',
        null,
        it.title,
        isExcluded ? h('span', { class: 'soroe-muted' }, ` ${t('(excluded)')}`) : null,
      ),
    ),
    h(isExcluded ? 's' : 'span', { class: 'soroe-filter-count' }, String(it.count)),
    h(
      'button',
      {
        class: 'soroe-filter-invert',
        'aria-label': t(isExcluded ? 'Include {kind}: {title}' : 'Exclude {kind}: {title}', {
          kind,
          title,
        }),
        onClick: () => {
          change(
            isExcluded
              ? { ...without, included: [...without.included, it.id] }
              : { ...without, excluded: [...without.excluded, it.id] },
          );
        },
      },
      t(isExcluded ? 'Include' : 'Exclude'),
    ),
  );
}

function panelContent(
  change: (next: TagSelection) => void,
  changeStatuses: (next: StatusSelection) => void,
): Node[] {
  const tagItems = items();
  const statusItems = statusFilterItems();
  const all = [...tagItems, ...statusItems];
  if (all.length === 0) {
    return [
      h(
        'p',
        { class: 'soroe-filter-empty' },
        tNodes('No tags yet. Add {tags} to stories to filter them here.', {
          tags: h('code', null, 'tags'),
        }),
      ),
    ];
  }
  const defaults = defaultTagSelection();
  const hasDefaults = defaults.included.length + defaults.excluded.length > 0;
  const head = h(
    'div',
    { class: 'soroe-filter-head' },
    active() === 0
      ? h(
          'button',
          {
            class: 'soroe-btn',
            id: 'select-all',
            onClick: () => change({ included: tagItems.map((i) => i.id), excluded: [] }),
          },
          t('Select all'),
        )
      : h(
          'button',
          {
            class: 'soroe-btn',
            id: 'deselect-all',
            onClick: () => {
              changeStatuses({ included: [], excluded: [] });
              change({ included: [], excluded: [] });
            },
          },
          t('Clear filters'),
        ),
    hasDefaults
      ? h(
          'button',
          {
            class: 'soroe-icon-btn',
            id: 'reset-filters',
            'aria-label': t('Reset filters'),
            title: t('Reset to default selection'),
            disabled: same(state.tagFilters, defaults),
            onClick: () => change(defaults),
          },
          icon('reset', 14),
        )
      : null,
  );
  const group = (type: Item['type']): HTMLElement | null => {
    const list = all.filter((i) => i.type === type);
    return list.length === 0
      ? null
      : h(
          'div',
          { class: 'soroe-filter-group' },
          list.map((i) =>
            i.type === 'status'
              ? itemRow(i, state.statusFilters, (next) => {
                  changeStatuses(toStatusSelection(next));
                })
              : itemRow(i, state.tagFilters, change),
          ),
        );
  };
  return [head, group('built-in'), group('status'), group('tag')].filter((n) => n !== null);
}

/** Adds the button; returns a function that redraws it after the selection or index changed. */
export function installTagFilter(app: App): () => void {
  const body = h('div', {
    class: 'soroe-menu-body soroe-filter-panel',
    role: 'dialog',
    'aria-label': t('Tag filters'),
    hidden: true,
  });
  const button = h(
    'button',
    { class: 'soroe-tool soroe-filter-button', 'aria-expanded': 'false' },
    icon('filter'),
  );
  const wrap = h('div', { class: 'soroe-menu soroe-filter' }, button, body);
  const render = (): void => {
    const n = active();
    const label =
      n === 0
        ? t('Tag filters')
        : t(n === 1 ? '{n} active tag filter' : '{n} active tag filters', { n });
    button.setAttribute('aria-label', label);
    button.title = label;
    button.classList.toggle('is-active', n > 0);
    if (body.hidden === false) body.replaceChildren(...panelContent(change, changeStatuses));
  };
  const change = (next: TagSelection): void => {
    state.tagFilters = next;
    syncUrl();
    app.renderSidebar();
    render();
  };
  const changeStatuses = (next: StatusSelection): void => {
    state.statusFilters = next;
    syncUrl();
    app.renderSidebar();
    render();
  };
  const close = (): void => {
    body.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  };
  button.addEventListener('click', () => {
    if (body.hidden === false) {
      close();
    } else {
      body.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      render();
    }
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Node && !wrap.contains(e.target)) close();
  });
  searchRow.append(wrap);
  return render;
}

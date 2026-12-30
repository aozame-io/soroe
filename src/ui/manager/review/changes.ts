/**
 * Change detection in the sidebar (Storybook 11's): the dev server's new / modified / related
 * stories become statuses of type `storybook/change-detection`, and a switch under the search
 * chooses between all stories and the changed ones.
 */
import { jsx, render } from '#preact';
import { h } from '#ui';
import type { InferOutput } from '#vendor/valibot.js';

import { readBody } from '../../../shared/model/read';
import {
  CHANGE_DETECTION_STATUS_TYPE_ID,
  type StatusValue,
} from '../../../shared/status/statusStore';
import type { App } from '../app';
import type { Change } from '../grid/gridEntries';
import { filterableEntries, matchesTags } from '../search/tagFilter';
import { Changes } from '../serverMessages';
import { matchesStatuses } from '../sidebar/statuses';
import { config, state } from '../state';
import { experimental_getStatusStore, internal_fullStatusStore } from '../statusApi';
import { searchRow } from '../ui';
import { syncUrl } from '../url';
import { ChangesSwitch } from './changesSwitch';
import { hasComparedList } from './compareSource';

import s from './changes.module.css';

const ENDPOINT = '__soroe/changes';
const NEW = 'status-value:new';
const MOD = 'status-value:modified';
const RELATED = 'status-value:affected';
export type ChangeValues = Readonly<Record<string, InferOutput<typeof Changes>[string]>>;

const store = experimental_getStatusStore(CHANGE_DETECTION_STATUS_TYPE_ID);

const key = (list: string[][]): string =>
  JSON.stringify(list.map((pair) => pair.join(' ')).toSorted((a, b) => a.localeCompare(b)));

/** Replaces the change statuses with the server's (story id → value); unchanged ones stay. */
export function applyChanges(changes: ChangeValues | undefined): void {
  if (changes === undefined) return;
  const next = Object.entries(changes).map(([storyId, value]) => ({
    storyId,
    typeId: CHANGE_DETECTION_STATUS_TYPE_ID,
    value,
    title: '',
    description: '',
    sidebarContextMenu: false,
  }));
  const now = Object.values(store.getAll()).flatMap((byType) =>
    Object.values(byType).map(({ storyId, value }) => [storyId, value]),
  );
  if (key(now) === key(next.map(({ storyId, value }) => [storyId, value]))) return;
  if (now.length > 0) store.unset();
  if (next.length > 0) store.set(next);
}

/** The changes as the dev server has them now (dev only). */
export async function loadChanges(): Promise<void> {
  try {
    const res = await fetch(ENDPOINT);
    if (res.ok) applyChanges(await readBody(Changes, res));
  } catch {
    // an older server without change detection: nothing to show
  }
}

const row = h('div', { class: s['changes'], hidden: true });
searchRow.after(row);

/** What the switch narrows the sidebar to: with a list of changes, all that the list has. */
const CHANGED: readonly StatusValue[] = config.review ? [NEW, MOD, RELATED] : [NEW, MOD];

/** Changed stories among those the other filters let through. */
export function countChanged(): number {
  const all = internal_fullStatusStore.getAll();
  return filterableEntries(state.index).filter(
    (e) =>
      matchesTags(e, state.tagFilters) &&
      matchesStatuses(e) &&
      Object.values(all[e.id] ?? {}).some(({ value }) => CHANGED.includes(value)),
  ).length;
}

/** How the story differs from before. */
export function changeOf(id: string): Change | undefined {
  const statuses = Object.values(internal_fullStatusStore.getAll()[id] ?? {});
  const values = new Set(statuses.map(({ value }) => value));
  if (values.has(NEW)) return 'new';
  if (values.has(MOD)) return 'modified';
  return values.has(RELATED) ? 'affected' : undefined;
}

/** Whether the sidebar lists only changed stories. */
export const showsOnlyChanged = (): boolean =>
  CHANGED.some((value) => state.statusFilters.included.includes(value));

/** Lists only the changed stories, or all. The other filters stay. Whoever calls it draws the screen. */
export function showOnlyChanged(only: boolean): void {
  const others = (list: StatusValue[]): StatusValue[] => list.filter((v) => !CHANGED.includes(v));
  const { included, excluded } = state.statusFilters;
  state.statusFilters = {
    included: [...others(included), ...(only ? CHANGED : [])],
    excluded: only ? others(excluded) : excluded,
  };
}

/** The switch between all stories and the changed ones, under the search (with the sidebar). */
export function renderChangesSwitch(app: App): void {
  const only = showsOnlyChanged();
  // Where the list belongs to the comparison, so does the switch
  const offered = countChanged() > 0 && (!hasComparedList() || state.compare !== undefined);
  // While it narrows the list it stays: without it, nothing would say why stories are missing
  row.hidden = !only && !offered;
  if (row.hidden) return;
  render(
    jsx(ChangesSwitch, {
      only,
      onChange: (next) => {
        showOnlyChanged(next);
        syncUrl();
        app.renderSidebar();
      },
    }),
    row,
  );
}

/**
 * Change detection in the sidebar (Storybook 11's): the dev server's new / modified / related
 * stories become statuses of type `storybook/change-detection`, and a button under the search
 * shows only the new and modified ones.
 */
import { jsx, render } from '#preact';
import { h } from '#ui';
import { picklist, type InferOutput } from '#vendor/valibot.js';

import { tableOf } from '../../../model/lists';
import { StoryId } from '../../../model/names';
import { read, readBody } from '../../../model/read';
import { CHANGE_DETECTION_STATUS_TYPE_ID, type StatusValue } from '../../../status/statusStore';
import type { App } from '../app';
import { filterableEntries, matchesTags } from '../search/tagFilter';
import { matchesStatuses, type StatusSelection } from '../sidebar/statuses';
import { state } from '../state';
import { experimental_getStatusStore, internal_fullStatusStore } from '../statusApi';
import { searchRow } from '../ui';
import { syncUrl } from '../url';
import { ChangesButton } from './changesButton';

import s from './changes.module.css';

const ENDPOINT = '__soroe/changes';
const NEW = 'status-value:new';
const MOD = 'status-value:modified';
/** Story id → value. Other values are left out. */
const Changes = tableOf(StoryId, picklist([NEW, MOD, 'status-value:affected']));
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

/** A `changes` message of the dev server. */
export function onChangesMessage(msg: Record<string, unknown>): void {
  applyChanges(read(Changes, msg['changes']));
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

/** New and modified stories among those the other filters let through. */
function counts(): { added: number; modified: number } {
  const all = internal_fullStatusStore.getAll();
  let added = 0;
  let modified = 0;
  filterableEntries(state.index).forEach((e) => {
    if (!matchesTags(e, state.tagFilters) || !matchesStatuses(e)) return;
    const values = new Set(Object.values(all[e.id] ?? {}).map(({ value }) => value));
    if (values.has(NEW)) added += 1;
    if (values.has(MOD)) modified += 1;
  });
  return { added, modified };
}

/** The "Show new and modified stories" button (with the sidebar). */
export function renderChangesButton(app: App): void {
  const { included, excluded } = state.statusFilters;
  const active = included.includes(NEW) && included.includes(MOD);
  const { added, modified } = counts();
  row.hidden = added === 0 && modified === 0;
  if (row.hidden) return;
  const set = (next: StatusSelection): void => {
    state.statusFilters = next;
    syncUrl();
    app.renderSidebar();
  };
  const others = (list: StatusValue[]): StatusValue[] => list.filter((v) => v !== NEW && v !== MOD);
  render(
    jsx(ChangesButton, {
      active,
      added: added > 0,
      modified: modified > 0,
      onShow: () => set({ included: [...others(included), NEW, MOD], excluded: others(excluded) }),
      onClear: () => set({ included: others(included), excluded: others(excluded) }),
    }),
    row,
  );
}

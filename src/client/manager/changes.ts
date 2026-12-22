/**
 * Change detection in the sidebar (Storybook 11's): the dev server's new / modified / related
 * stories become statuses of type `storybook/change-detection`, and a button under the search
 * shows only the new and modified ones.
 */
import './changes.css';
import { isRecord } from '../../guards';
import { CHANGE_DETECTION_STATUS_TYPE_ID, type StatusValue } from '../../statusStore';
import { t } from '../i18n';
import type { App } from './app';
import { h, icon } from './dom';
import { state } from './state';
import { experimental_getStatusStore, internal_fullStatusStore } from './statusApi';
import { matchesStatuses, type StatusSelection } from './statuses';
import { filterableEntries, matchesTags } from './tagFilter';
import { searchRow } from './ui';
import { syncUrl } from './url';

const ENDPOINT = '__soroe/changes';
const NEW: StatusValue = 'status-value:new';
const MOD: StatusValue = 'status-value:modified';
const VALUES: StatusValue[] = [NEW, MOD, 'status-value:affected'];
const asValue = (v: unknown): StatusValue | undefined => VALUES.find((x) => x === v);

const store = experimental_getStatusStore(CHANGE_DETECTION_STATUS_TYPE_ID);

const key = (list: string[][]): string =>
  JSON.stringify(list.map((pair) => pair.join(' ')).toSorted((a, b) => a.localeCompare(b)));

/** Replaces the change statuses with the server's (story id → value); unchanged ones stay. */
function apply(changes: unknown): void {
  if (!isRecord(changes)) return;
  const next = Object.entries(changes).flatMap(([storyId, raw]) => {
    const value = asValue(raw);
    if (value === undefined) return [];
    const status = { storyId, typeId: CHANGE_DETECTION_STATUS_TYPE_ID, value, title: '' };
    return [{ ...status, description: '', sidebarContextMenu: false }];
  });
  const now = Object.values(store.getAll()).flatMap((byType) =>
    Object.values(byType).map((s) => [s.storyId, s.value]),
  );
  if (key(now) === key(next.map((s) => [s.storyId, s.value]))) return;
  if (now.length > 0) store.unset();
  if (next.length > 0) store.set(next);
}

/** A `changes` message of the dev server. */
export function onChangesMessage(msg: Record<string, unknown>): void {
  apply(msg['changes']);
}

/** The changes as the dev server has them now (dev only). */
export async function loadChanges(): Promise<void> {
  try {
    const res = await fetch(ENDPOINT);
    if (res.ok) apply(await res.json());
  } catch {
    // an older server without change detection: nothing to show
  }
}

const row = h('div', { class: 'soroe-changes', hidden: true });
searchRow.after(row);

/** New and modified stories among those the other filters let through. */
function counts(): { added: number; modified: number } {
  const all = internal_fullStatusStore.getAll();
  let added = 0;
  let modified = 0;
  for (const e of filterableEntries(state.index)) {
    if (!matchesTags(e, state.tagFilters) || !matchesStatuses(e)) continue;
    const values = new Set(Object.values(all[e.id] ?? {}).map((s) => s.value));
    if (values.has(NEW)) added += 1;
    if (values.has(MOD)) modified += 1;
  }
  return { added, modified };
}

function buttonLabel(active: boolean, added: boolean, modified: boolean): string {
  if (added && modified)
    return t(active ? 'Showing new and modified stories' : 'Show new and modified stories');
  if (added) return t(active ? 'Showing new stories' : 'Show new stories');
  return t(active ? 'Showing modified stories' : 'Show modified stories');
}

/** The "Show new and modified stories" button (with the sidebar). */
export function renderChangesButton(app: App): void {
  const { included, excluded } = state.statusFilters;
  const active = included.includes(NEW) && included.includes(MOD);
  const { added, modified } = counts();
  row.hidden = added === 0 && modified === 0;
  if (row.hidden) return;
  const label = buttonLabel(active, added > 0, modified > 0);
  const set = (next: StatusSelection): void => {
    state.statusFilters = next;
    syncUrl();
    app.renderSidebar();
  };
  const others = (list: StatusValue[]): StatusValue[] => list.filter((v) => v !== NEW && v !== MOD);
  const clear = (): void => set({ included: others(included), excluded: others(excluded) });
  row.replaceChildren(
    h(
      'button',
      {
        class: `soroe-changes-toggle${active ? ' is-active' : ''}`,
        'aria-pressed': String(active),
        'aria-label': t('{label} since last commit', { label }),
        onClick: () => {
          if (active) clear();
          else set({ included: [...others(included), NEW, MOD], excluded: others(excluded) });
        },
      },
      icon('modified', 16),
      label,
    ),
    active
      ? h(
          'button',
          { class: 'soroe-tool', title: t('Clear'), 'aria-label': t('Clear'), onClick: clear },
          icon('reset', 16),
        )
      : '',
  );
}

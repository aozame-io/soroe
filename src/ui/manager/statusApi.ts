/**
 * The manager's copy of the status store (`experimental_getStatusStore`), synced with the preview's
 * copy. Needs no DOM, so `@soroe/soroe/manager` can be imported anywhere.
 */
import { toStatuses } from '../../shared/status/statusModel';
import {
  CHANGE_DETECTION_STATUS_TYPE_ID,
  REVIEW_STATUS_TYPE_ID,
  STATUS_DESCRIPTIONS,
  STATUS_REQUEST_EVENT,
  STATUS_STATE_EVENT,
  createSharedStatuses,
  createStatusStore,
  mostCriticalStatus,
  type StatusesByStoryIdAndTypeId,
  type StatusValue,
} from '../../shared/status/statusStore';
import { t } from '../common/i18n';
import { listen, send } from './registry';

const shared = createSharedStatuses();
const { fullStatusStore, getStatusStoreByTypeId } = createStatusStore(shared);

const KEPT = new Set([CHANGE_DETECTION_STATUS_TYPE_ID, REVIEW_STATUS_TYPE_ID]);

/** Filter panel order, as Storybook's: change detection, then the review. */
const FILTERED: StatusValue[] = [
  'status-value:new',
  'status-value:modified',
  'status-value:affected',
  'status-value:reviewing',
];

/**
 * Status entries of the filter panel. Change-detection values show while change detection
 * reports anything (Storybook always shows them, with change detection on); review when counted.
 */
export function statusFilterItems(): {
  id: string;
  type: 'status';
  title: string;
  description: string;
  count: number;
}[] {
  const statuses = Object.values(fullStatusStore.getAll()).flatMap((byType) =>
    Object.values(byType),
  );
  const detecting = statuses.some((s) => s.typeId === CHANGE_DETECTION_STATUS_TYPE_ID);
  const titles: Partial<Record<StatusValue, string>> = {
    'status-value:new': t('New'),
    'status-value:modified': t('Modified'),
    'status-value:affected': t('Related'),
    'status-value:reviewing': t('Reviewing'),
  };
  return FILTERED.map((value) => ({
    id: value,
    type: 'status' as const,
    title: titles[value] ?? '',
    description: t(STATUS_DESCRIPTIONS[value]),
    count: statuses.filter((s) => s.value === value).length,
  })).filter((it) => (it.id === 'status-value:reviewing' ? it.count > 0 : detecting));
}

/**
 * The two values a story's row shows, as in Storybook: its change-detection status, and the most
 * critical of the others (tests and addons), review statuses aside.
 */
export function storyStatus(
  id: string,
  all: StatusesByStoryIdAndTypeId,
): { change: StatusValue; test: StatusValue } {
  const statuses = Object.values(all[id] ?? {});
  return {
    change: mostCriticalStatus(
      statuses.filter((s) => s.typeId === CHANGE_DETECTION_STATUS_TYPE_ID).map((s) => s.value),
    ),
    test: mostCriticalStatus(
      statuses
        .filter(
          (s) => s.typeId !== REVIEW_STATUS_TYPE_ID && s.typeId !== CHANGE_DETECTION_STATUS_TYPE_ID,
        )
        .map((s) => s.value),
    ),
  };
}

/**
 * Sends local changes to the preview, answers its request for the state, takes its changes, and
 * calls `changed` (batched) to redraw the sidebar and addons.
 */
export function connectStatuses(changed: () => void): void {
  let queued = false;
  shared.onStateChange(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      changed();
    });
  });
  shared.onStateChange((statuses, _previous, source) => {
    if (source !== 'preview') send(STATUS_STATE_EVENT, [statuses]);
  });
  listen(STATUS_STATE_EVENT, (statuses: unknown) => {
    shared.setState(toStatuses(statuses), 'preview');
  });
  listen(STATUS_REQUEST_EVENT, () => {
    send(STATUS_STATE_EVENT, [shared.getState()]);
  });
}

/** Storybook's `api.clearStatuses()`: drops what tests and addons reported (git changes and reviews stay). */
export function clearStatuses(): void {
  shared.setState((state) =>
    Object.fromEntries(
      Object.entries(state).map(([id, byType]) => [
        id,
        Object.fromEntries(Object.entries(byType).filter(([typeId]) => KEPT.has(typeId))),
      ]),
    ),
  );
}

/** The manager's copy, for the sync with the dev server (./devServer.ts). */
export const sharedStatuses = shared;

/** Storybook's `experimental_getStatusStore(typeId)`: statuses of one addon or tool. */
export const experimental_getStatusStore = getStatusStoreByTypeId;
/** Storybook's `internal_fullStatusStore`: all statuses, any type id. */
export const internal_fullStatusStore = fullStatusStore;

/**
 * Storybook's `experimental_useStatusStore(selector)`. Addon elements render again whenever a
 * status changes, so this reads the current statuses.
 */
export function experimental_useStatusStore(): StatusesByStoryIdAndTypeId;
export function experimental_useStatusStore<T>(
  selector: (statuses: StatusesByStoryIdAndTypeId) => T,
): T;
export function experimental_useStatusStore<T>(
  selector?: (statuses: StatusesByStoryIdAndTypeId) => T,
): T | StatusesByStoryIdAndTypeId {
  const all = fullStatusStore.getAll();
  return selector === undefined ? all : selector(all);
}

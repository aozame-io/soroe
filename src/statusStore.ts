/**
 * Storybook's status store (`experimental_getStatusStore`): per story and per status type (one
 * per addon or tool), a status such as `status-value:error` that the sidebar shows as an icon and
 * that the filter panel can filter by. The manager and the preview each hold a copy and send every
 * change to the other side, so either side can set statuses and read all of them.
 */
import { isRecord } from './guards';

export type StatusValue =
  | 'status-value:pending'
  | 'status-value:success'
  | 'status-value:new'
  | 'status-value:modified'
  | 'status-value:affected'
  | 'status-value:reviewing'
  | 'status-value:warning'
  | 'status-value:error'
  | 'status-value:unknown';

const PREFIX = 'status-value:';

const STATUS_VALUES: StatusValue[] = [
  'status-value:pending',
  'status-value:success',
  'status-value:new',
  'status-value:modified',
  'status-value:affected',
  'status-value:reviewing',
  'status-value:warning',
  'status-value:error',
  'status-value:unknown',
];

const isStatusValue = (value: unknown): value is StatusValue =>
  STATUS_VALUES.some((v) => v === value);

/** `error` → `status-value:error` (the URL form). `related` is `affected`, as in Storybook. */
export function toStatusValue(shortName: string): StatusValue | undefined {
  if (shortName === 'related') return 'status-value:affected';
  const candidate = `${PREFIX}${shortName}`;
  return isStatusValue(candidate) ? candidate : undefined;
}

export const statusValueShortName = (value: StatusValue): string =>
  value === 'status-value:affected' ? 'related' : value.slice(PREFIX.length);

export const STATUS_DESCRIPTIONS: Record<StatusValue, string> = {
  'status-value:pending': 'Stories with pending status',
  'status-value:success': 'Stories with passing tests',
  'status-value:new': 'Newly added stories',
  'status-value:modified': 'Stories closely linked to code changes',
  'status-value:affected': 'Stories likely to be affected by code changes',
  'status-value:reviewing': 'Stories included in the active review',
  'status-value:warning': 'Stories with warnings',
  'status-value:error': 'Stories with failing tests',
  'status-value:unknown': 'Stories with unknown status',
};

/** Least to most critical: a group shows the most critical status of its stories. */
const STATUS_PRIORITY: StatusValue[] = [
  'status-value:unknown',
  'status-value:pending',
  'status-value:success',
  'status-value:affected',
  'status-value:reviewing',
  'status-value:modified',
  'status-value:new',
  'status-value:warning',
  'status-value:error',
];

export const CHANGE_DETECTION_STATUS_TYPE_ID = 'storybook/change-detection';
export const REVIEW_STATUS_TYPE_ID = 'storybook/review';

export type StatusTypeId = string;

export type Status = {
  value: StatusValue;
  typeId: StatusTypeId;
  storyId: string;
  title: string;
  description: string;
  data?: unknown;
  sidebarContextMenu?: boolean | undefined;
};

export type StatusByTypeId = Record<StatusTypeId, Status>;
export type StatusesByStoryIdAndTypeId = Record<string, StatusByTypeId>;

export type StatusStore = {
  getAll: () => StatusesByStoryIdAndTypeId;
  set: (statuses: Status[]) => void;
  onAllStatusChange: (
    listener: (
      statuses: StatusesByStoryIdAndTypeId,
      previousStatuses: StatusesByStoryIdAndTypeId,
    ) => void,
  ) => () => void;
  onSelect: (listener: (selectedStatuses: Status[]) => void) => () => void;
  unset: (storyIds?: string[]) => void;
};

export type StatusStoreByTypeId = StatusStore & { typeId: StatusTypeId };
export type FullStatusStore = StatusStore & {
  selectStatuses: (statuses: Status[]) => void;
  typeId: undefined;
};

type StateListener = (
  state: StatusesByStoryIdAndTypeId,
  previous: StatusesByStoryIdAndTypeId,
) => void;

/** The state both sides share (Storybook's UniversalStore, reduced to what statuses need). */
export type SharedStatuses = {
  getState: () => StatusesByStoryIdAndTypeId;
  /** Replaces the state; `remote` marks a copy received from the other side (not sent back). */
  setState: (
    next:
      | StatusesByStoryIdAndTypeId
      | ((state: StatusesByStoryIdAndTypeId) => StatusesByStoryIdAndTypeId),
    remote?: boolean,
  ) => void;
  onStateChange: (listener: StateListener) => () => void;
  /** Local changes, for the side's own sync code. */
  onLocalChange: (listener: (state: StatusesByStoryIdAndTypeId) => void) => () => void;
  select: (statuses: Status[]) => void;
  onSelectStatuses: (listener: (statuses: Status[]) => void) => () => void;
};

function listeners<T extends unknown[]>(): {
  add: (fn: (...args: T) => void) => () => void;
  call: (...args: T) => void;
} {
  const set = new Set<(...args: T) => void>();
  return {
    add: (fn) => {
      set.add(fn);
      return () => {
        set.delete(fn);
      };
    },
    call: (...args) => {
      for (const fn of set) fn(...args);
    },
  };
}

export function createSharedStatuses(): SharedStatuses {
  let state: StatusesByStoryIdAndTypeId = {};
  const changes = listeners<[StatusesByStoryIdAndTypeId, StatusesByStoryIdAndTypeId]>();
  const local = listeners<[StatusesByStoryIdAndTypeId]>();
  const selects = listeners<[Status[]]>();
  return {
    getState: () => state,
    setState: (next, remote = false) => {
      const previous = state;
      state = typeof next === 'function' ? next(state) : next;
      changes.call(state, previous);
      if (!remote) local.call(state);
    },
    onStateChange: changes.add,
    onLocalChange: local.add,
    select: selects.call,
    onSelectStatuses: selects.add,
  };
}

class StatusTypeIdMismatchError extends Error {
  constructor(status: Status, typeId: StatusTypeId) {
    super(
      `Status has typeId "${status.typeId}" but was added to store with typeId "${typeId}". Full status: ${JSON.stringify(status)}`,
    );
    this.name = 'StatusTypeIdMismatchError';
  }
}

function withStatuses(
  state: StatusesByStoryIdAndTypeId,
  statuses: Status[],
): StatusesByStoryIdAndTypeId {
  const next = { ...state };
  for (const status of statuses) {
    next[status.storyId] = { ...next[status.storyId], [status.typeId]: status };
  }
  return next;
}

export function createStatusStore(shared: SharedStatuses): {
  fullStatusStore: FullStatusStore;
  getStatusStoreByTypeId: (typeId: StatusTypeId) => StatusStoreByTypeId;
} {
  const onAllStatusChange: StatusStore['onAllStatusChange'] = (listener) =>
    shared.onStateChange(listener);
  const fullStatusStore: FullStatusStore = {
    getAll: shared.getState,
    set: (statuses) => {
      shared.setState((state) => withStatuses(state, statuses));
    },
    onAllStatusChange,
    onSelect: shared.onSelectStatuses,
    selectStatuses: shared.select,
    unset: (storyIds) => {
      shared.setState((state) =>
        storyIds === undefined
          ? {}
          : Object.fromEntries(Object.entries(state).filter(([id]) => !storyIds.includes(id))),
      );
    },
    typeId: undefined,
  };
  const getStatusStoreByTypeId = (typeId: StatusTypeId): StatusStoreByTypeId => ({
    getAll: shared.getState,
    set: (statuses) => {
      const wrong = statuses.find((s) => s.typeId !== typeId);
      if (wrong !== undefined) throw new StatusTypeIdMismatchError(wrong, typeId);
      fullStatusStore.set(statuses);
    },
    onAllStatusChange,
    onSelect: (listener) =>
      shared.onSelectStatuses((statuses) => {
        if (statuses.some((s) => s.typeId === typeId)) listener(statuses);
      }),
    unset: (storyIds) => {
      shared.setState((state) =>
        Object.fromEntries(
          Object.entries(state).map(([id, byType]) => {
            if (storyIds !== undefined && !storyIds.includes(id)) return [id, byType];
            const { [typeId]: _removed, ...rest } = byType;
            return [id, rest];
          }),
        ),
      );
    },
    typeId,
  });
  return { fullStatusStore, getStatusStoreByTypeId };
}

/** The most critical of the values (`unknown` when there is none). */
export const mostCriticalStatus = (values: StatusValue[]): StatusValue =>
  STATUS_PRIORITY.findLast((v) => values.includes(v)) ?? 'status-value:unknown';

/** Statuses arriving from the other side: anything that is not a status is dropped. */
export function toStatuses(value: unknown): StatusesByStoryIdAndTypeId {
  if (!isRecord(value)) return {};
  const out: StatusesByStoryIdAndTypeId = {};
  for (const [storyId, byType] of Object.entries(value)) {
    if (!isRecord(byType)) continue;
    const kept = Object.entries(byType).filter(
      (entry): entry is [string, Status] => isRecord(entry[1]) && isStatusValue(entry[1]['value']),
    );
    out[storyId] = Object.fromEntries(kept);
  }
  return out;
}

/** Channel event that carries the whole state to the other side. */
export const STATUS_STATE_EVENT = 'UNIVERSAL_STORE:storybook/status';
/** Sent by the preview when it starts, to get the manager's state. */
export const STATUS_REQUEST_EVENT = 'UNIVERSAL_STORE:storybook/status:request';

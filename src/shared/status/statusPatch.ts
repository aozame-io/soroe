/**
 * What the catalog UI and the dev server send each other to keep their status stores the same.
 * Only what changed goes over the socket: several browser tabs may share one server, and a tab
 * that has just opened must not wipe what the others already have.
 */
import {
  CHANGE_DETECTION_STATUS_TYPE_ID,
  REVIEW_STATUS_TYPE_ID,
  type Status,
  type StatusesByStoryIdAndTypeId,
} from './statusStore';

export type StatusPatch = {
  set: Status[];
  /** Pairs of a story id and a type id. */
  unset: [storyId: string, typeId: string][];
};

/** Every tab gets these from the server by their own messages. */
const OWN_SYNC = new Set([CHANGE_DETECTION_STATUS_TYPE_ID, REVIEW_STATUS_TYPE_ID]);

/** What turns `before` into `after` (`undefined` when nothing to send). */
export function diffStatuses(
  before: StatusesByStoryIdAndTypeId,
  after: StatusesByStoryIdAndTypeId,
): StatusPatch | undefined {
  const set = Object.entries(after).flatMap(([storyId, byType]) =>
    Object.entries(byType).flatMap(([typeId, status]) =>
      OWN_SYNC.has(typeId) || before[storyId]?.[typeId] === status ? [] : [status],
    ),
  );
  const unset = Object.entries(before).flatMap(([storyId, byType]) =>
    Object.keys(byType).flatMap((typeId): StatusPatch['unset'] =>
      OWN_SYNC.has(typeId) || after[storyId]?.[typeId] !== undefined ? [] : [[storyId, typeId]],
    ),
  );
  return set.length + unset.length === 0 ? undefined : { set, unset };
}

export function applyPatch(
  state: StatusesByStoryIdAndTypeId,
  { set, unset }: StatusPatch,
): StatusesByStoryIdAndTypeId {
  const next = { ...state };
  unset.forEach(([storyId, typeId]) => {
    const { [typeId]: _removed, ...rest } = next[storyId] ?? {};
    next[storyId] = rest;
  });
  set.forEach((status) => {
    next[status.storyId] = { ...next[status.storyId], [status.typeId]: status };
  });
  return next;
}

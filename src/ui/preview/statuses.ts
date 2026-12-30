/**
 * The preview's copy of the status store (`experimental_getStatusStore` from
 * `@soroe/soroe/preview-api`). It asks the manager for its statuses when first used, sends every
 * change to the manager, and takes the manager's changes.
 */
import { toStatuses } from '../../shared/status/statusModel';
import {
  STATUS_REQUEST_EVENT,
  STATUS_STATE_EVENT,
  createSharedStatuses,
  createStatusStore,
  type StatusStoreByTypeId,
  type StatusTypeId,
} from '../../shared/status/statusStore';
import { emit, on } from '../../story/run/hub';

type PreviewStatuses = ReturnType<typeof createStatusStore>;

const KEY = Symbol.for('soroe.preview.statuses');

function create(): PreviewStatuses {
  const shared = createSharedStatuses();
  shared.onStateChange((statuses, _previous, source) => {
    if (source === undefined) emit(STATUS_STATE_EVENT, statuses, 'preview');
  });
  on(STATUS_STATE_EVENT, (statuses: unknown, source: unknown) => {
    if (source !== 'preview') shared.setState(toStatuses(statuses), 'manager');
  });
  emit(STATUS_REQUEST_EVENT);
  return createStatusStore(shared);
}

/** One store per page, even when the module is loaded more than once. */
function previewStatuses(): PreviewStatuses {
  const g: Record<symbol, PreviewStatuses | undefined> = globalThis;
  const existing = g[KEY];
  if (existing !== undefined) return existing;
  const created = create();
  g[KEY] = created;
  return created;
}

/** Storybook's `experimental_getStatusStore(typeId)` for the preview (loaders, play functions, decorators). */
export function experimental_getStatusStore(typeId: StatusTypeId): StatusStoreByTypeId {
  return previewStatuses().getStatusStoreByTypeId(typeId);
}

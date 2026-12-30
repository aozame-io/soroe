/**
 * `@soroe/soroe/core-server`: what an addon's preset can use inside the dev server, with the names
 * of Storybook's `storybook/internal/core-server`.
 *
 *   import { experimental_getStatusStore } from '@soroe/soroe/core-server';
 *
 *   export const experimental_serverChannel = (channel) => {
 *     channel.on('acme/lint/run', async () => {
 *       experimental_getStatusStore('acme/lint').set(await lint());
 *     });
 *     return channel;
 *   };
 */
import { serverStatuses } from './server/status/serverChannel';
import { createStatusStore } from './shared/status/statusStore';

const { fullStatusStore, getStatusStoreByTypeId } = createStatusStore(serverStatuses());

/** Statuses of one addon or tool, shared with every open catalog page. */
export const experimental_getStatusStore = getStatusStoreByTypeId;
/** All statuses, any type id. */
export const internal_fullStatusStore = fullStatusStore;

export type { ServerChannel } from './server/status/serverChannel';
export type {
  Status,
  StatusStoreByTypeId,
  StatusTypeId,
  StatusValue,
} from './shared/status/statusStore';

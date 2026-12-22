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
import { serverStatuses } from './serverChannel';
import { createStatusStore } from './statusStore';

const { fullStatusStore, getStatusStoreByTypeId } = createStatusStore(serverStatuses());

/** Statuses of one addon or tool, shared with every open catalog page. */
export const experimental_getStatusStore = getStatusStoreByTypeId;
/** All statuses, any type id. */
export const internal_fullStatusStore = fullStatusStore;

/** The project files that some files import, directly or not: packages are left out. */
export { importGraph } from './tools/graph';

export type { ServerChannel } from './serverChannel';
export type { Status, StatusStoreByTypeId, StatusTypeId, StatusValue } from './statusStore';

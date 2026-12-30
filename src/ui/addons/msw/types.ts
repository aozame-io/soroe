/** Types of the msw addon (`msw-storybook-addon/types`). */
import type { SetupWorker } from 'msw/browser';

/** What stories get as `msw` in their context: the worker (`msw.use(...)`). */
export type MswApi = SetupWorker;

/** Returns the instance to use instead of the default worker (`setupServer()` in unit tests). */
export type SetupFunction = () => MswApi | Promise<MswApi>;

declare module '../../../shared/types' {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- 宣言の統合は interface でしかできない
  interface AddonContext {
    msw: MswApi;
  }
}

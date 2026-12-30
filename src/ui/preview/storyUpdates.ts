/**
 * Args and globals that a story changes itself (`useArgs`, `useGlobals`). They go through the
 * manager; without one (`soroe test`, a canvas opened on its own) the canvas applies them here.
 */
import { RESET_STORY_ARGS, UPDATE_GLOBALS, UPDATE_STORY_ARGS } from '../../coreEvents';
import type { ToPreview } from '../../shared/channel/channel';
import { isRecord, stringArray } from '../../shared/guards';
import { on } from '../../story/run/hub';
import type { Controller } from './controller';

/** Fire-and-forget for message handlers: failures are already shown in the canvas, log the rest. */
export async function run(task: () => Promise<void>): Promise<void> {
  try {
    await task();
  } catch (error) {
    console.error(error);
  }
}

export function followStoryUpdates(
  controller: Controller,
  /** Gets the names of the globals that changed. */
  changed: Set<string>,
): void {
  const isShown = (payload: Record<string, unknown>): boolean =>
    controller.current?.entry.id === payload['storyId'];
  on(UPDATE_STORY_ARGS, (payload: unknown) => {
    if (!isRecord(payload) || !isShown(payload)) return;
    const { updatedArgs } = payload;
    if (isRecord(updatedArgs)) void run(() => controller.updateArgs(updatedArgs));
  });
  on(RESET_STORY_ARGS, (payload: unknown) => {
    if (isRecord(payload) && isShown(payload))
      void run(() => controller.resetArgs(stringArray(payload['argNames'])));
  });
  on(UPDATE_GLOBALS, (payload: unknown) => {
    if (!isRecord(payload) || !isRecord(payload['globals'])) return;
    const { globals } = payload;
    Object.keys(globals).forEach((key) => {
      changed.add(key);
    });
    void run(() => controller.setGlobals(globals));
  });
}

/** What the user does in the Controls panel. */
export function editArgs(
  controller: Controller,
  msg: Extract<ToPreview, { type: 'updateArgs' | 'setCode' | 'resetArgs' }>,
): Promise<void> {
  if (msg.type === 'updateArgs') return controller.updateArgs(msg.args);
  if (msg.type === 'setCode') return controller.setCode(msg.arg, msg.code);
  return controller.resetArgs(msg.keys);
}

/**
 * For a renderer that cannot take new code in place (`reloadOnUpdate`: Angular keeps the classes it
 * compiled): reloads the page and says so.
 */
export function reloadedFor(renderer: { reloadOnUpdate?: boolean | undefined }): boolean {
  if (renderer.reloadOnUpdate !== true) return false;
  globalThis.location.reload();
  return true;
}

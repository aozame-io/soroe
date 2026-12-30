/** The `beforeEach` and `beforeAll` hooks of a preview, a meta and a story, and undoing them. */
import type { BeforeAll, StoryContext } from '../../shared/types';
import type { PreparedStory } from './compose';
import { hookContext } from './storyContext';

/**
 * Runs `beforeEach` hooks in order (preview → meta → story) and returns one cleanup
 * that calls the hooks' cleanups in reverse order.
 */
export async function runBeforeEach(
  prepared: PreparedStory,
  context: StoryContext,
): Promise<() => Promise<void>> {
  const cleanups: (() => unknown)[] = [];
  const cleanup = async (): Promise<void> => {
    // oxlint-disable-next-line no-restricted-syntax -- 片付けも逆順に 1 つずつ
    for (const undo of cleanups.toReversed()) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await undo();
    }
  };
  try {
    // oxlint-disable-next-line no-restricted-syntax -- 前の beforeEach が整えたものを次が使えるよう、順番に待つ
    for (const hook of prepared.beforeEach) {
      // Hooks run one after another on purpose: a later hook may rely on what an earlier one set up.
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const undo: unknown = await hook(hookContext(context));
      if (typeof undo === 'function') cleanups.push(() => Reflect.apply(undo, undefined, []));
    }
  } catch (error) {
    // The story won't render: undo what the hooks before the failed one did
    await cleanup();
    throw error;
  }
  return cleanup;
}

/**
 * Runs the preview's `beforeAll` hooks in order and returns one cleanup that calls theirs in
 * reverse order (Storybook's `composeBeforeAllHooks`).
 */
export async function runBeforeAll(hooks: readonly BeforeAll[]): Promise<() => Promise<void>> {
  const cleanups: (() => unknown)[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 前の beforeAll が整えたものを次が使えるよう、順番に待つ
  for (const hook of hooks) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const cleanup: unknown = await hook();
    if (typeof cleanup === 'function')
      cleanups.unshift(() => Reflect.apply(cleanup, undefined, []));
  }
  return async () => {
    // oxlint-disable-next-line no-restricted-syntax -- 片付けも逆順に 1 つずつ
    for (const cleanup of cleanups) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await cleanup();
    }
  };
}

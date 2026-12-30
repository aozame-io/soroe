import type { StoryContext } from '../../shared/types';
import { animationsEnded } from './animations';
import type { PreparedStory } from './compose';
import { hookContext } from './storyContext';

/**
 * Once nothing moves any more, runs `afterEach` hooks story → meta → preview (the reverse of
 * `beforeEach`), one at a time.
 */
export async function runAfterEach(prepared: PreparedStory, context: StoryContext): Promise<void> {
  await animationsEnded();
  // oxlint-disable-next-line no-restricted-syntax -- Storybook と同じく 1 つずつ順に待つ
  for (const hook of prepared.afterEach.toReversed()) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await hook(hookContext(context));
  }
}

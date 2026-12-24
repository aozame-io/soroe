import type { StoryContext } from '../types';
import { animationsEnded } from './animations';
import type { PreparedStory } from './compose';
import { hookContext } from './storyContext';

/**
 * Once nothing moves any more, runs `afterEach` hooks story → meta → preview (the reverse of
 * `beforeEach`), one at a time.
 */
export async function runAfterEach(prepared: PreparedStory, context: StoryContext): Promise<void> {
  await animationsEnded();
  for (const hook of prepared.afterEach.toReversed()) {
    // oxlint-disable-next-line no-await-in-loop -- Storybook と同じく 1 つずつ順に待つ
    await hook(hookContext(context));
  }
}

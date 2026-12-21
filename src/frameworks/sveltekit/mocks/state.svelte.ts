/**
 * `$app/state` (SvelteKit 2.12+): reactive `page`, `navigating` and `updated` that follow the
 * story's `parameters.sveltekit`. Compiled as a rune module by the SvelteKit plugin.
 */
import { onEnterStory } from '../../shared';
import { navigatingFromParameters, pageFromParameters, updatedFromParameters } from './page';

export const page = $state(pageFromParameters());
export const navigating = $state<{ current: ReturnType<typeof navigatingFromParameters> }>({
  current: navigatingFromParameters(),
});
export const updated = $state({
  current: updatedFromParameters(),
  check: () => Promise.resolve(false),
});

onEnterStory(() => {
  Object.assign(page, pageFromParameters());
  navigating.current = navigatingFromParameters();
  updated.current = updatedFromParameters();
});

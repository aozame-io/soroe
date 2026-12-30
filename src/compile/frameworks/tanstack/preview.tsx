/**
 * The TanStack framework's preview annotations (loaded through ./preset.ts before the project's
 * addons and preview): every story renders inside a TanStack Router of its own, described by
 * `parameters.tanstack.router`, as in Storybook's `@storybook/tanstack-react` (src/preview.tsx).
 */
import type { Decorator, HookContext } from '../../../shared/types';
import { resetState } from './mocks/startState';
import { startStoryRouter, withStoryRouter } from './routing/storyRouter';

/** After the story's loaders and before its own `beforeEach`: the router sees what they set up when it loads. */
export const beforeEach = [
  (context: HookContext): (() => void) => {
    resetState();
    return startStoryRouter(context);
  },
];

const withRouter: Decorator = (story, context) => withStoryRouter(() => story(), context);

export const decorators = [withRouter];

export const parameters = { tanstack: {} };

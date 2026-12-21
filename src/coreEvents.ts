/**
 * `@soroe/soroe/core-events`: channel event names, with the same names and values as Storybook's
 * `storybook/internal/core-events`, so that addon code listening to them reads the same.
 *
 *   import { STORY_CHANGED } from '@soroe/soroe/core-events';
 *   addons.getChannel().on(STORY_CHANGED, (storyId) => { … });
 *
 * Only the events listed here are sent or handled. Browser-safe.
 */

/** Manager: another story or docs page was selected. Payload: the story id. */
export const STORY_CHANGED = 'storyChanged';
/** Manager: the preview prepared the selected story (args, parameters known). Payload: `{ id, args, initialArgs, argTypes, parameters }`. */
export const STORY_PREPARED = 'storyPrepared';
/** Both: the story rendered (before `play`). Payload: the story id. */
export const STORY_RENDERED = 'storyRendered';
/** Both: `play` finished. Payload: `{ storyId, status: 'success' | 'error' }`. */
export const STORY_FINISHED = 'storyFinished';
/** Manager: rendering failed. Payload: `{ title, description }`. */
export const STORY_ERRORED = 'storyErrored';
/** Both: a docs page rendered. Payload: the docs entry id. */
export const DOCS_RENDERED = 'docsRendered';
/** Manager: args changed. Payload: `{ storyId, args }`. */
export const STORY_ARGS_UPDATED = 'storyArgsUpdated';
/** Manager: globals changed. Payload: `{ globals, storyGlobals, userGlobals }`. */
export const GLOBALS_UPDATED = 'globalsUpdated';
/** Manager: the preview is ready, with the project's globals. Payload: `{ globals, globalTypes }`. */
export const SET_GLOBALS = 'setGlobals';

/** Emit to change args: `{ storyId, updatedArgs }`. */
export const UPDATE_STORY_ARGS = 'updateStoryArgs';
/** Emit to reset args: `{ storyId, argNames? }`. */
export const RESET_STORY_ARGS = 'resetStoryArgs';
/** Emit to change globals: `{ globals }`. */
export const UPDATE_GLOBALS = 'updateGlobals';
/** Emit to render the story again. */
export const FORCE_RE_RENDER = 'forceReRender';
/** Emit to remount the story (and run `play` again): `{ storyId }`. */
export const FORCE_REMOUNT = 'forceRemount';
/** Emit to select a story: `{ storyId }` or `{ kind, story }` (title and name). */
export const SELECT_STORY = 'selectStory';

/** Prefixes of `useSharedState` sync events (`${SHARED_STATE_CHANGED}-manager-${id}`). */
export const SHARED_STATE_CHANGED = 'sharedStateChanged';
export const SHARED_STATE_SET = 'sharedStateSet';

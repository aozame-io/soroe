/**
 * Names under which the bundled story files and the preview meet (`globalThis[Symbol.for(name)]`).
 * The bundler plugins write them into the story files' code (src/indexer); the preview reads them
 * (src/client/preview).
 */

/** Where the story files' own accept finds the preview's hot updates (src/client/preview/hot.ts). */
export const HOT_HOOK = 'soroe.hot';

/** Index path → export name → source (src/client/preview/storySources.ts). */
export const STORY_SOURCES = 'soroe.storySources';

/** Index path → what the story file's code can name (src/client/preview/edited/scope.ts). */
export const STORY_SCOPES = 'soroe.storyScopes';

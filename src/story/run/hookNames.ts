/**
 * Names under which the bundled story files and the preview meet (`globalThis[Symbol.for(name)]`).
 * The bundler plugins write them into the story files' code (src/compile/indexer); the preview reads them
 * (src/ui/preview).
 */

/** Where the story files' own accept finds the preview's hot updates (src/ui/preview/hot.ts). */
export const HOT_HOOK = 'soroe.hot';

/** Index path → export name → source (src/ui/preview/storySources.ts). */
export const STORY_SOURCES = 'soroe.storySources';

/** Index path → what the story file's code can name (src/ui/preview/edited/scope.ts). */
export const STORY_SCOPES = 'soroe.storyScopes';

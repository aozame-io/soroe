/**
 * The one place that turns soroe's own modules into file paths.
 *
 * The bundler is handed soroe's own files by path: the preview and manager entries are
 * generated code that imports them, and plugins answer `onResolve` with them (`next/navigation` →
 * the mock). Those paths are not written here by hand. They are resolved like any import, through
 * the `imports` map of package.json (`#internal/*`), so where the files live and in which form
 * (`.ts` today) is decided in package.json alone.
 *
 * Specifiers are written without the extension, as everywhere else in the source (Bun picks
 * `.ts` / `.tsx` / `.js`). A name that already has a dot in it (`state.svelte.ts`) and non-code
 * files (`.css`) are written in full, because Bun only adds an extension to a name without one.
 * `src/**` reads `import.meta.dir` / `import.meta.url` nowhere else (lint: no-restricted-syntax).
 */
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

/** A module of soroe itself, e.g. `#internal/client/manager/main`, or of the UI it is built with (`#ui/tokens.css`). */
export type OwnModule = `#internal/${string}` | `#ui/${string}`;

/**
 * Absolute path of one of soroe's own modules. The path is the real one (symlinks resolved),
 * as Bun reports it for modules it loads, so it compares equal to `importer` in plugins.
 */
export function ownPath(spec: OwnModule): string {
  return fileURLToPath(import.meta.resolve(spec));
}

/** The folder holding `spec`, for code that maps several sibling files (mocks, renderers). */
export function ownDir(spec: OwnModule): string {
  return dirname(ownPath(spec));
}

/** soroe's package.json. */
export const PACKAGE_JSON: string = fileURLToPath(import.meta.resolve('#package.json'));

/** soroe's root folder (where package.json is). */
export const PACKAGE_ROOT: string = dirname(PACKAGE_JSON);

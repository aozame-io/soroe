/**
 * Hot story updates in Bun's dev server, from two sources: the preview entry's accept of the story
 * files (a story file that changed itself) and the story files' own accept, which `web-catalog dev`
 * adds (a component or other module the story imports changed; see src/storyHot.ts). Both can fire
 * for one save, so the modules of one update are handed to the preview together, once.
 */

/** Where the story files' own accept finds us (`globalThis[Symbol.for(HOT_HOOK)]`). */
export const HOT_HOOK = 'web-catalog.hot';

type Apply = (updated: Record<string, unknown>) => void;

/**
 * `files` maps each story file as Bun names it (absolute path) to its key in the index
 * (`./src/Button.stories.ts`). Returns the function both accepts call with a file and its new module.
 */
export function hotUpdates(
  files: Record<string, string>,
  apply: Apply,
): (file: string, mod: unknown) => void {
  const entries = Object.entries(files);
  // The path in the story file's accept is Bun's, which may name the folder another way (symlinks).
  const keyOf = (file: string): string | undefined =>
    files[file] ?? entries.find(([, rel]) => file.endsWith(rel.slice(1)))?.[1];
  let pending: Record<string, unknown> | undefined;
  const add = (file: string, mod: unknown): void => {
    const key = keyOf(file);
    if (key === undefined || mod === undefined) return;
    if (pending === undefined) {
      const batch: Record<string, unknown> = {};
      pending = batch;
      queueMicrotask(() => {
        pending = undefined;
        apply(batch);
      });
    }
    pending[key] = mod;
  };
  Reflect.set(globalThis, Symbol.for(HOT_HOOK), add);
  return add;
}

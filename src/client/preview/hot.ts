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
 * `stories` pairs each story file as Bun names it (absolute path) with its key in the index
 * (`./src/Button.stories.ts`). The story files' own accept calls the hook with a file and its new
 * module; the returned function takes the entry's accept, with the modules in `stories` order.
 */
export function hotUpdates(
  stories: [file: string, key: string][],
  apply: Apply,
): (mods: unknown[]) => void {
  const files = Object.fromEntries(stories);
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
  return (mods) => {
    for (const [i, mod] of mods.entries()) add(stories[i]?.[0] ?? '', mod);
  };
}

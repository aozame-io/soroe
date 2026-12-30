/**
 * The name a story file gives its component (`component: Button` in the meta), kept for the code
 * shown to the reader. A built catalog is minified, so the function's own `name` is a letter there;
 * the bundler appends a line to each story file that tells the name here (src/compile/indexer/storySources.ts).
 */

/** `globalThis[Symbol.for(COMPONENT_NAMES)]`: component → its name in the story file. */
export const COMPONENT_NAMES = 'soroe.componentNames';

export function registeredName(component: unknown): string | undefined {
  const names: unknown = Reflect.get(globalThis, Symbol.for(COMPONENT_NAMES));
  if (!(names instanceof WeakMap)) return undefined;
  if (typeof component !== 'function' && (typeof component !== 'object' || component === null))
    return undefined;
  const name: unknown = names.get(component);
  return typeof name === 'string' ? name : undefined;
}

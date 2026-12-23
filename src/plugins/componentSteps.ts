/**
 * The Vite config's part in `.vue` and `.svelte` files, which soroe's own plugins compile: the
 * project's Vite plugins see the source before and the JavaScript after, as in Vite.
 */
type Step = (code: string, path: string) => Promise<string>;
export type Steps = {
  /** On the component's source; undefined when no plugin does anything there. */
  source: Step | undefined;
  /** On the compiled module. */
  module: Step;
};

// On globalThis: Bun may load the plugins apart from the server's copy of this module
const STEPS = Symbol.for('soroe.vite.components');

function all(): Map<string, Steps> {
  const existing: unknown = Reflect.get(globalThis, STEPS);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Map に入れるのは setComponentSteps だけ
  if (existing instanceof Map) return existing as Map<string, Steps>;
  const created = new Map<string, Steps>();
  Reflect.set(globalThis, STEPS, created);
  return created;
}

export function setComponentSteps(root: string, steps: Steps): void {
  all().set(root, steps);
}

const inPackage = /[\\/]node_modules[\\/]/u;

/** The steps for the component at `path`, in the project at `root`; none for packages. */
export const componentSteps = (root: string, path: string): Partial<Steps> =>
  inPackage.test(path) ? {} : (all().get(root) ?? {});

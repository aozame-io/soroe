/** Which files of the project a story file takes its components from. */
import type { StoryComponents } from './storyComponents';

export const COMPONENT_FILE = /\.[cm]?[jt]sx?$/u;
const transpiler = new Bun.Transpiler({ loader: 'tsx' });

/**
 * The files that a story file imports, and which of them an import stands for. They are files of
 * the project: also those behind an alias, or in another package of the workspace.
 */
export function importedFiles(
  src: string,
  dir: string,
  found: StoryComponents,
): { files: string[]; fileOf: (spec: string) => string | undefined } {
  // Of the packages and aliases only those that a component comes from: resolving takes time
  const drawn = new Set(
    [found.component, ...found.subcomponents, ...found.jsx].map(
      (name) => found.bindings.get(name?.split('.')[0] ?? '')?.spec,
    ),
  );
  const known = new Map<string, string | undefined>();
  const resolve = (spec: string): string | undefined => {
    if (!/^[./]/u.test(spec) && !drawn.has(spec)) return undefined;
    try {
      // (a package of the workspace is a link in node_modules; this gives the file itself)
      // oxlint-disable-next-line node/no-sync -- ストーリーの import を 1 つずつ解決するだけ
      const path = Bun.resolveSync(spec, dir);
      return COMPONENT_FILE.test(path) && !path.includes('node_modules') ? path : undefined;
    } catch {
      return undefined;
    }
  };
  const fileOf = (spec: string): string | undefined => {
    if (!known.has(spec)) known.set(spec, resolve(spec));
    return known.get(spec);
  };
  const files = transpiler.scanImports(src).map(({ path }) => fileOf(path));
  return { files: [...new Set(files)].filter((p): p is string => p !== undefined), fileOf };
}

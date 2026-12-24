/** Writes the index.js of the components of a framework (build.ts). */
import { isChunk } from './fold';

const exportsOf = (js: string): string[] => new Bun.Transpiler({ loader: 'js' }).scan(js).exports;

/**
 * index.js of the components that import their CSS: only `export … from`, for each component from its
 * own file. A bundler then need not look into the others, and in React each file is a client
 * component of its own instead of all of them together. `shared` are scripts outside
 * of the folder, which all frameworks take.
 */
export function indexOf(
  files: ReadonlyMap<string, string>,
  shared: readonly { path: string; js: string }[],
): string {
  const left = new Set(exportsOf(files.get('index.js') ?? ''));
  const lines: string[] = [];
  for (const [file, js] of files) {
    if (file === 'index.js' || isChunk(file)) continue;
    const names = exportsOf(js).filter((name) => left.delete(name));
    if (names.length > 0) lines.push(`export { ${names.join(', ')} } from './${file}';`);
  }
  for (const { path, js } of shared) {
    const names = exportsOf(js).filter((name) => left.delete(name));
    if (names.length > 0) lines.push(`export { ${names.join(', ')} } from '${path}';`);
  }
  if (left.size > 0) throw new Error(`not in a file of its own: ${[...left].join(', ')}`);
  return `${lines.toSorted().join('\n')}\n`;
}

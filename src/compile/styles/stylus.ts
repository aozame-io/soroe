/**
 * Stylus, compiled with the project's own `stylus`, as Vite does for Storybook. Stylus finds the
 * imports itself (its API has no hook for that), so they are paths or files in packages.
 */
import { dirname, join, resolve } from 'node:path';

import { isRecord, stringArray } from '../../shared/guards';
import { missingCompiler, projectCompiler } from './compilers';
import type { CompiledCss, StyleSource } from './languages';
import { styleSettings, withAdditionalData } from './settings';

type Renderer = {
  render: () => string;
  deps: () => string[];
  define: (name: string, value: unknown) => void;
};
type Stylus = (source: string, options: Record<string, unknown>) => Renderer;

const asStylus = (v: unknown): Stylus | undefined =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- stylus の export は関数 1 つ（公開 API）
  typeof v === 'function' ? (v as Stylus) : undefined;

/** The `node_modules` of `dir` and of the folders above it. */
function packageFolders(dir: string): string[] {
  const up = dirname(dir);
  return [join(dir, 'node_modules'), ...(up === dir ? [] : packageFolders(up))];
}

export async function compileStylus(
  { file, source }: StyleSource,
  root: string,
): Promise<CompiledCss> {
  const stylus = await projectCompiler(['stylus'], root, asStylus);
  if (stylus === undefined) throw missingCompiler(file, 'Stylus', 'stylus');
  const dir = dirname(file);
  const { additionalData, define, paths, ...options } = styleSettings(root).stylus ?? {};
  const renderer = stylus(await withAdditionalData(source, file, additionalData), {
    ...options,
    filename: file,
    paths: [dir, ...(stringArray(paths) ?? []), ...packageFolders(dir)],
  });
  Object.entries(isRecord(define) ? define : {}).forEach(([name, value]) => {
    renderer.define(name, value);
  });
  const css = renderer.render();
  return { css, files: renderer.deps().map((path) => resolve(path)) };
}

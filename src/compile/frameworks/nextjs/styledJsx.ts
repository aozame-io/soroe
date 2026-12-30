/**
 * Styled JSX (`<style jsx>` and `styled-jsx/css`), compiled by the project's own Next.js, whose SWC
 * build has the transform. Storybook runs every file through it; here only the files that use
 * Styled JSX go, and JSX itself is left to Bun, so everything else stays as fast.
 */
import { dirname, join } from 'node:path';

import type { PluginBuilder } from 'bun';

import { isRecord } from '../../../shared/guards';
import { packageDir } from '../../bundler/singleCopy';

const USES = /<style\b[^>]*\sjsx\b|\bstyled-jsx\/(?:css|macro)\b/u;

/** True if `source` has something for the Styled JSX transform. */
export const usesStyledJsx = (source: string): boolean => USES.test(source);

type Swc = {
  loadBindings: () => Promise<unknown>;
  transform: (source: string, options: Record<string, unknown>) => Promise<{ code: string }>;
};

const isSwc = (v: unknown): v is Swc =>
  isRecord(v) && typeof v['loadBindings'] === 'function' && typeof v['transform'] === 'function';

const compilers = new Map<string, Promise<Swc>>();

async function loadSwc(root: string): Promise<Swc> {
  const next = packageDir('next', root);
  if (next === undefined)
    throw new Error('Styled JSX is compiled by Next.js: install "next" in this project');
  const mod: unknown = await import(join(next, 'dist/build/swc/index.js'));
  const swc = isRecord(mod) && !isSwc(mod) ? mod['default'] : mod;
  if (!isSwc(swc)) throw new Error('Styled JSX: this version of Next.js has no SWC compiler');
  await swc.loadBindings();
  return swc;
}

function swcOf(root: string): Promise<Swc> {
  let swc = compilers.get(root);
  if (swc === undefined) {
    swc = loadSwc(root);
    compilers.set(root, swc);
  }
  return swc;
}

export async function compileStyledJsx(
  source: string,
  file: string,
  root: string,
): Promise<string> {
  const { transform } = await swcOf(root);
  const typescript = /\.[cm]?tsx?$/u.test(file);
  const { code } = await transform(source, {
    filename: file,
    sourceMaps: 'inline',
    isModule: true,
    module: { type: 'es6' },
    styledJsx: {},
    jsc: {
      target: 'esnext',
      parser: typescript
        ? { syntax: 'typescript', tsx: !file.endsWith('.ts'), decorators: true }
        : { syntax: 'ecmascript', jsx: true },
      transform: { react: { runtime: 'preserve' } },
    },
  });
  return code;
}

export function setupStyledJsx(build: PluginBuilder, root: string): void {
  // Next.js brings styled-jsx: with strict node_modules only Next.js itself can see it
  build.onResolve({ filter: /^styled-jsx(?:\/.*)?$/u }, ({ path, importer }) => {
    if (packageDir('styled-jsx', dirname(importer)) !== undefined) return undefined;
    const next = packageDir('next', root);
    // oxlint-disable-next-line node/no-sync -- dev サーバーのプラグインの onResolve は同期で答える
    return next === undefined ? undefined : { path: Bun.resolveSync(path, next) };
  });
  build.onLoad({ filter: /\.[cm]?[jt]sx?$/u }, async ({ path }) => {
    if (path.includes('/node_modules/')) return undefined;
    const source = await Bun.file(path).text();
    if (!usesStyledJsx(source)) return undefined;
    return { contents: await compileStyledJsx(source, path, root), loader: 'jsx' };
  });
}

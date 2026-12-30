/** Projects with stylesheets, for the tests of src/compile/styles. */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dirs: string[] = [];

/** A project inside the repository, so it finds the repository's `postcss` and `sass`. */
export async function project(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(import.meta.dir, '../../examples/vanilla/.tmp-'));
  dirs.push(dir);
  await Promise.all(Object.entries(files).map(([name, text]) => Bun.write(join(dir, name), text)));
  return dir;
}

/** An empty folder outside the repository, where no package is installed. */
export async function outside(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-styles-'));
  dirs.push(dir);
  return dir;
}

export async function removeProjects(): Promise<void> {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
}

/** A PostCSS plugin that turns `color: brand` into `color: <to>` and says it read `src/**`. */
export const BRAND = `const brand = ({ to = 'teal' } = {}) => ({
  postcssPlugin: 'brand',
  Declaration(d) { if (d.value === 'brand') d.value = to; },
  OnceExit(root, { result }) {
    result.messages.push({ type: 'dir-dependency', plugin: 'brand', dir: __dirname + '/src', glob: '**/*.ts' });
    result.messages.push({ type: 'dependency', plugin: 'brand', file: __dirname + '/tokens.json' });
    if (to === 'warn') result.warn('careful');
  },
});
brand.postcss = true;
module.exports = brand;
`;

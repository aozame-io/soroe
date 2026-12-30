/** Projects with a Vite config, for the tests of src/compile/vite. They use the repository's Vite. */
import { withVite } from '../../src/compile/vite';
import { type Container, containerOf } from '../../src/compile/vite/container';
import type { Mode, ViteProject } from '../../src/compile/vite/types';
import { loadConfig } from '../../src/server/config/config';
import type { ResolvedConfig } from '../../src/server/config/resolvedConfig';
import { project } from './styleProject';

export const SOROE_CONFIG =
  "export default { renderer: 'vanilla', stories: ['src/*.stories.ts'] };";

/** Writes `files` and reads the project as `soroe build` (or `dev`) does. */
export async function readProject(
  files: Record<string, string>,
  mode: Mode = 'production',
): Promise<ResolvedConfig> {
  const root = await project({ 'soroe.config.ts': SOROE_CONFIG, ...files });
  return withVite(await loadConfig(root), mode);
}

export type Opened = { root: string; vite: ViteProject; container: Container };

export async function openVite(
  files: Record<string, string>,
  mode: Mode = 'production',
): Promise<Opened> {
  const { root, vite } = await readProject(files, mode);
  if (vite === undefined) throw new Error('the project has no Vite config');
  return { root, vite, container: containerOf(vite) };
}

/** A project whose vite.config.js has the plugins written in `plugins`. */
export const openPlugins = (plugins: string, files: Record<string, string> = {}): Promise<Opened> =>
  openVite({ ...files, 'vite.config.js': `export default { plugins: [${plugins}] };` });

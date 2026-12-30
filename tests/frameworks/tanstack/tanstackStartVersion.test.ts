/** The warning about a TanStack Start older than the mocks (src/compile/frameworks/tanstack/startVersion.ts). */
import { afterAll, afterEach, expect, spyOn, test } from 'bun:test';

import { frameworkPlugins } from '../../../src/compile/vite/frameworks';
import { loadConfig } from '../../../src/server/config/config';
import { log } from '../../../src/shared/log';
import { outside, project, removeProjects } from '../../support/styleProject';

const warn = spyOn(log, 'warn').mockImplementation(() => undefined);
afterEach(() => warn.mockClear());
afterAll(async () => {
  warn.mockRestore();
  await removeProjects();
});

const withStart = (version: string): Promise<string> =>
  project({
    'node_modules/@tanstack/react-start/package.json': JSON.stringify({
      name: '@tanstack/react-start',
      version,
    }),
  });

/** What a project at `root` is told when its Vite plugins are read. */
async function told(root: string, framework = '@storybook/tanstack-react'): Promise<unknown[][]> {
  const config = await loadConfig(
    await project({
      'soroe.config.ts': `export default { framework: '${framework}', renderer: 'react', stories: [] };`,
    }),
  );
  await frameworkPlugins([], config, root, {});
  return warn.mock.calls;
}

test.each(['1.167.15', '1.99.0', '0.0.1', '1.167.16-beta.1'])('%s is too old', async (version) => {
  expect(await told(await withStart(version))).toEqual([
    [`@tanstack/react-start ${version} is too old for Soroe: install 1.167.16 or newer`],
  ]);
});

test.each(['1.167.16', '1.170.3', '2.0.0'])('%s is fine', async (version) => {
  expect(await told(await withStart(version))).toEqual([]);
});

test('says nothing to a project without Start, or that is not a TanStack project', async () => {
  expect(await told(await outside())).toEqual([]);
  expect(await told(await withStart('1.0.0'), '@storybook/react-vite')).toEqual([]);
});

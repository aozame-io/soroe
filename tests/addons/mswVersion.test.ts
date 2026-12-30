/** The warning about an MSW older than the MSW addon needs (src/compile/bundler/oldPackage.ts). */
import { afterAll, afterEach, expect, spyOn, test } from 'bun:test';

import { resolveAddons } from '../../src/server/config/addonResolve';
import { log } from '../../src/shared/log';
import { outside, project, removeProjects } from '../support/styleProject';

const ADDON = '@soroe/soroe/addons/msw';

const warn = spyOn(log, 'warn').mockImplementation(() => undefined);
afterEach(() => warn.mockClear());
afterAll(async () => {
  warn.mockRestore();
  await removeProjects();
});

const withMsw = (version: string): Promise<string> =>
  project({ 'node_modules/msw/package.json': JSON.stringify({ name: 'msw', version }) });

/** What the project at `root` is told when its `addons` are read. */
async function told(root: string, addons: string[]): Promise<unknown[][]> {
  await resolveAddons(root, addons, {});
  return warn.mock.calls;
}

test.each(['1.3.5', '2.7.6'])('%s is too old', async (version) => {
  expect(await told(await withMsw(version), [ADDON])).toEqual([
    [`msw ${version} is too old for Soroe: install 2.8.0 or newer`],
  ]);
});

test.each(['2.8.0', '2.15.0', '3.0.13'])('%s is fine', async (version) => {
  expect(await told(await withMsw(version), [ADDON])).toEqual([]);
});

test('says nothing to a project without MSW, or that does not use the addon', async () => {
  expect(await told(await outside(), [ADDON])).toEqual([]);
  expect(await told(await withMsw('1.3.5'), [])).toEqual([]);
});

test('the name of the Storybook addon stands for the bundled one, unless its package is installed', async () => {
  const root = await outside();
  await Bun.write(`${root}/node_modules/msw/package.json`, '{ "name": "msw", "version": "2.7.6" }');
  expect(await told(root, ['msw-storybook-addon'])).toHaveLength(1);
  warn.mockClear();
  // This repository has the package, which brings its own needs
  expect(await told(await withMsw('2.7.6'), ['msw-storybook-addon'])).toEqual([]);
});

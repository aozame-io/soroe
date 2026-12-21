import { afterAll, expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Linter, type Rule } from 'eslint';

import noUninstalledAddons, { packageOf } from '../src/rules/no-uninstalled-addons';
import { run } from './ruleTester';

const dir = mkdtempSync(join(tmpdir(), 'wc-eslint-addons-'));
const pkg = join(dir, 'package.json');
writeFileSync(
  pkg,
  JSON.stringify({
    dependencies: { 'web-catalog': '0.0.1' },
    devDependencies: { '@acme/addon-x': '1.0.0' },
  }),
);
const noDeps = join(dir, 'empty.json');
writeFileSync(noDeps, '{}');
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const options = [{ packageJsonLocation: pkg }];

test('packageOf', () => {
  expect(packageOf('web-catalog/addons/themes')).toBe('web-catalog');
  expect(packageOf('@acme/addon-x/preset')).toBe('@acme/addon-x');
  expect(packageOf('./local-addon')).toBeUndefined();
  expect(packageOf(String.raw`C:\addons\x`)).toBeUndefined();
  expect(packageOf('file:///addons/x')).toBeUndefined();
});

run('no-uninstalled-addons', noUninstalledAddons, {
  valid: [
    {
      code: "export default defineConfig({ addons: ['web-catalog/addons/themes', { name: '@acme/addon-x/preset' }, './local'] });",
      options,
    },
    {
      code: "const config = defineConfig({ addons: ['web-catalog/addons/links'] }); export default config;",
      options,
    },
    {
      code: "export default { addons: ['missing'] };",
      options: [{ packageJsonLocation: pkg, ignore: ['missing'] }],
    },
    { code: "export default { stories: ['src/**'] };", options },
    {
      code: 'export default { addons: [] };',
      options: [{ packageJsonLocation: join(dir, 'nope.json') }],
    },
    { code: 'export default { addons: [x, { options: {} }, { name: x }, ...more] };', options },
    { code: 'export default addons;', options },
    { code: 'export default config();', options },
    { code: "export const stories = ['x'];", options },
    { code: "export const addons = ['web-catalog/addons/design'];", options },
    { code: 'export function f() {}', options },
    { code: 'module.exports = { addons: ["@acme/addon-x"] };', options },
  ],
  invalid: [
    {
      code: "export default defineConfig({ addons: ['@acme/addon-y', { name: 'addon-z' }] });",
      options,
      errors: [
        {
          messageId: 'addonIsNotInstalled',
          data: { addonName: '@acme/addon-y', packageJsonPath: pkg },
        },
        { messageId: 'addonIsNotInstalled', data: { addonName: 'addon-z', packageJsonPath: pkg } },
      ],
    },
    {
      code: "export default { addons: ['web-catalog/addons/themes'] } satisfies Config;",
      options: [{ packageJsonLocation: noDeps }],
      errors: [{ messageId: 'addonIsNotInstalled' }],
    },
    {
      code: "module.exports = { addons: ['typo-addon'] };",
      options,
      errors: [{ messageId: 'addonIsNotInstalled' }],
    },
    {
      code: "export const addons = ['typo-addon'];",
      options,
      errors: [{ messageId: 'addonIsNotInstalled' }],
    },
  ],
});

test('a package.json that cannot be read stops the run with a clear message', () => {
  const linter = new Linter();
  const config = {
    plugins: {
      'web-catalog': {
        rules: { 'no-uninstalled-addons': noUninstalledAddons as unknown as Rule.RuleModule },
      },
    },
    rules: {
      'web-catalog/no-uninstalled-addons': [
        'error',
        { packageJsonLocation: join(dir, 'nope.json') },
      ],
    },
  } satisfies Linter.Config;
  expect(() => linter.verify("export default { addons: ['x'] };", config)).toThrow(
    /is not a package\.json file/u,
  );
});

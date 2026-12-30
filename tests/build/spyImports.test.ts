/** Stories that import only `fn` do not load Testing Library and chai with it. */
import { afterAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  importsOnlySpies,
  SPY_NAMES,
  spyImportsPlugin,
} from '../../src/compile/mocking/spyImports';
import { buildStatic } from '../../src/server/build/static';
// oxlint-disable-next-line import/no-namespace -- モジュールが出す名前の一覧を比べる
import * as spies from '../../src/story/testing/spy';
// oxlint-disable-next-line import/no-namespace -- 同上
import * as whole from '../../src/test';
import { createPlaySession } from '../../src/ui/preview/play/session';

const work = join(tmpdir(), `soroe-spy-imports-${process.pid}`);
afterAll(() => rm(work, { recursive: true, force: true }));

const TEST = '@soroe/soroe/test';
const only = (code: string, spec = TEST): boolean => importsOnlySpies(code, spec);

describe('importsOnlySpies', () => {
  test('the names are those of the spy module, and the same functions as in the whole one', () => {
    const names = Object.keys(spies).filter((name) => name !== 'onMockCall');
    expect([...SPY_NAMES].toSorted()).toEqual(names.toSorted());
    names.forEach((name) => {
      expect(Reflect.get(whole, name)).toBe(Reflect.get(spies, name));
    });
  });

  test('spies and types alone', () => {
    expect(only(`import { fn } from '${TEST}';`)).toBe(true);
    expect(only(`import{fn as f,spyOn}from"${TEST}";`)).toBe(true);
    expect(only(`import {\n  fn, // a spy\n  type UserEvent,\n  Mock,\n} from '${TEST}';`)).toBe(
      true,
    );
    expect(only(`import type { UserEvent } from '${TEST}';\nimport { fn } from '${TEST}';`)).toBe(
      true,
    );
    expect(only("import { fn } from 'storybook/test';", 'storybook/test')).toBe(true);
  });

  test('anything else reads the whole module', () => {
    expect(only(`import { expect, fn } from '${TEST}';`)).toBe(false);
    expect(only(`import { fn } from '${TEST}';\nimport { within } from '${TEST}';`)).toBe(false);
    expect(only(`import * as t from '${TEST}';`)).toBe(false);
    expect(only(`import t, { fn } from '${TEST}';`)).toBe(false);
    expect(only(`import '${TEST}';`)).toBe(false);
    expect(only(`export { fn } from '${TEST}';`)).toBe(false);
    expect(only(`import { fn } from '${TEST}';\nconst t = await import('${TEST}');`)).toBe(false);
    expect(only("import { fn } from './spies';")).toBe(false);
    expect(only('')).toBe(false);
  });
});

/** The scripts a script of the build loads before it runs, itself included. */
async function loaded(dir: string, name: string, seen = new Set<string>()): Promise<Set<string>> {
  if (seen.has(name)) return seen;
  seen.add(name);
  const code = await Bun.file(join(dir, name)).text();
  const next = [...code.matchAll(/(?:from|import)\s*"\.\/(?<file>[^"]+\.js)"/gu)];
  await Promise.all(next.map((m) => loaded(dir, m.groups?.['file'] ?? '', seen)));
  return seen;
}

async function weights(root: string): Promise<(story: string) => Promise<number>> {
  const outDir = join(root, 'out');
  const { files } = await buildStatic({ cwd: root, outDir, renderer: 'vanilla', quiet: true });
  const assets = join(outDir, 'assets');
  return async (story) => {
    const entry = files.find((f) => f.startsWith(`assets/${story}.stories-`)) ?? '';
    const names = await loaded(assets, entry.slice('assets/'.length));
    return [...names].reduce((sum, name) => sum + Bun.file(join(assets, name)).size, 0);
  };
}

const story = (title: string, spec: string, names: string): string =>
  `import { ${names} } from '${spec}';
export default { title: '${title}', args: { onClick: fn() }, render: () => '<b>hi</b>' };
export const One = {${names.includes('expect') ? ' play: () => expect(1).toBe(1) ' : ''}};
`;

describe('a build', () => {
  test('a module that is no file reads the whole module', async () => {
    const { outputs } = await Bun.build({
      entrypoints: ['made:up'],
      root: join(import.meta.dir, '../..'),
      target: 'browser',
      plugins: [
        spyImportsPlugin(false),
        {
          name: 'made-up',
          setup(build) {
            build.onResolve({ filter: /^made:up$/u }, () => ({ path: 'up', namespace: 'made' }));
            build.onLoad({ filter: /./u, namespace: 'made' }, () => ({
              contents: `import { fn } from '${TEST}'; console.log(fn);`,
              loader: 'js',
            }));
            build.onResolve({ filter: /^@soroe\/soroe\/test$/u }, () => ({
              path: join(import.meta.dir, '../../src/test.ts'),
            }));
          },
        },
      ],
    });
    expect(outputs[0]?.size).toBeGreaterThan(400_000);
  });

  test('only the story that uses expect loads the test libraries', async () => {
    const root = join(work, 'own');
    await Bun.write(join(root, 'Light.stories.ts'), story('Light', TEST, 'fn'));
    await Bun.write(join(root, 'Heavy.stories.ts'), story('Heavy', TEST, 'expect, fn'));
    await Bun.write(join(root, 'soroe.config.ts'), "export default { stories: ['*.stories.ts'] };");
    await linkSoroe(root);
    const weight = await weights(root);
    expect(await weight('Heavy')).toBeGreaterThan(400_000);
    expect(await weight('Light')).toBeLessThan(250_000);
  });

  test('storybook/test is answered the same way in a project with the compat plugin', async () => {
    const root = join(work, 'storybook');
    await Bun.write(join(root, 'Light.stories.ts'), story('Light', 'storybook/test', 'fn'));
    await Bun.write(join(root, 'Heavy.stories.ts'), story('Heavy', 'storybook/test', 'expect, fn'));
    await Bun.write(join(root, 'soroe.config.ts'), "export default { stories: ['*.stories.ts'] };");
    await Bun.write(
      join(root, 'bunfig.toml'),
      '[serve.static]\nplugins = ["@soroe/soroe/storybook-compat"]\n',
    );
    await linkSoroe(root);
    const weight = await weights(root);
    expect(await weight('Heavy')).toBeGreaterThan(400_000);
    expect(await weight('Light')).toBeLessThan(250_000);
  });
});

async function linkSoroe(root: string): Promise<void> {
  await Bun.$`mkdir -p ${join(root, 'node_modules/@soroe')} && ln -s ${join(import.meta.dir, '../..')} ${join(root, 'node_modules/@soroe/soroe')}`.quiet();
}

test('spies are reset before a story although the rest of the module is not loaded', async () => {
  const target = { greet: () => 'hello' };
  spies.spyOn(target, 'greet').mockReturnValue('changed');
  const onClick = spies.fn();
  onClick();
  await createPlaySession().prepare({}, { onClick }, false);
  expect(target.greet()).toBe('hello');
  expect(onClick.mock.calls).toEqual([]);
  expect(onClick.getMockName()).toBe('onClick');
});

import { afterAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

// oxlint-disable-next-line import/no-namespace -- testStories はストーリーファイルの export をまとめて受け取る
import * as AlertStories from '../examples/vanilla/src/Alert.stories';
import { testAllStories, testStories } from '../src/bunTest';
import { loadConfig } from '../src/config';
import { fn, isMock } from '../src/fn';
// oxlint-disable-next-line import/no-namespace -- レンダラーはモジュールの名前空間のまま渡す（生成コードと同じ形）
import * as vanilla from '../src/renderers/vanilla';
import { spyOn } from '../src/spy';
import {
  prepareStories,
  projectPreview,
  registerStoryTests,
  runStory,
  testMode,
  toPreview,
  toRenderer,
  type TestApi,
} from '../src/storyTest';
import { assert } from '../src/testing';
import type { PlayFunction } from '../src/types';
import { storyTestFooter, soroeTest } from '../src/vitest';

// Rendering stories needs a DOM. happy-dom replaces globals such as fetch and Response,
// so it is registered only while this file runs.
GlobalRegistrator.register();
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

type PlayContext = Parameters<PlayFunction>[0];

const examples = join(import.meta.dir, '../examples');

// The bun-test entry registers real bun tests: the example catalogs' stories run as part of this suite.
// react の例の preview は msw-storybook-addon を使う（happy-dom には Service Worker が無い）
await import('../examples/mswNode');
await testAllStories({ cwd: join(examples, 'react'), filter: 'Badge' });
await testStories(AlertStories, { cwd: join(examples, 'vanilla') });

/** A fake test framework that records what was registered. */
function recorder() {
  const tests: { name: string; skip: boolean; run: () => Promise<void> }[] = [];
  const suites: string[] = [];
  const api: TestApi = {
    describe: (name, body) => {
      suites.push(name);
      body();
    },
    test: Object.assign(
      (name: string, run: () => Promise<void>) => tests.push({ name, skip: false, run }),
      { skip: (name: string, run: () => Promise<void>) => tests.push({ name, skip: true, run }) },
    ),
  };
  return { api, tests, suites };
}

describe('testMode', () => {
  test('!test and exclude leave a story out, include narrows, skip skips', () => {
    expect(testMode(['dev'])).toBe('run');
    expect(testMode(['!test'])).toBe('exclude');
    expect(testMode(['a'], { exclude: ['a'] })).toBe('exclude');
    expect(testMode(['a'], { include: ['b'] })).toBe('exclude');
    expect(testMode(['b'], { include: ['b'], skip: ['b'] })).toBe('skip');
  });
});

test('toRenderer and toPreview read module namespaces', () => {
  expect(toRenderer(vanilla).render).toBe(vanilla.render);
  expect(toRenderer({ default: vanilla }).unmount).toBe(vanilla.unmount);
  expect(() => toRenderer({ render: 1 })).toThrow('render() and unmount()');
  expect(toPreview({ default: { a: 1 } })).toEqual({ a: 1 });
  expect(toPreview({ a: 1 })).toEqual({ a: 1 });
});

describe('registerStoryTests', () => {
  const onPress = fn();
  const mod = {
    default: {
      title: 'Fixtures/Box',
      argTypes: { onToggle: { action: 'toggled' } },
      render: (args: Record<string, unknown>) => `<p class="box">${String(args['label'])}</p>`,
      args: { label: 'hi', onPress },
    },
    Plain: {},
    WithPlay: {
      play: async ({ canvasElement, args, step }: PlayContext) => {
        await step('has text', () => {
          assert(canvasElement.textContent === 'hi', 'text');
        });
        const { onToggle } = args;
        // action args without a value get a spy
        assert(isMock(onToggle), 'onToggle is a spy');
        onToggle();
      },
    },
    Broken: {
      play: async ({ step }: PlayContext) => {
        await step('outer', async () => {
          await step('inner', () => {
            throw new Error('nope');
          });
        });
      },
    },
    Hidden: { tags: ['!test'] },
    Later: { tags: ['wip'] },
  };

  test('registers one test per story under the title', async () => {
    const { api, tests, suites } = recorder();
    registerStoryTests(mod, { ...api, renderer: vanilla, tags: { skip: ['wip'] } });
    expect(suites).toEqual(['Fixtures/Box']);
    expect(tests.map((t) => [t.name, t.skip])).toEqual([
      ['Plain', false],
      ['With Play', false],
      ['Broken', false],
      ['Later', true],
    ]);
    const [plain, withPlay, broken] = tests;
    await plain?.run();
    await withPlay?.run();
    await expect(broken?.run()).rejects.toThrow('play step "outer › inner" failed: nope');
    // Every story renders into its own element, which is gone after the test
    expect(document.querySelector('#storybook-root')).toBeNull();
  });

  test('falls back to the given title, and to "Stories" for an empty module', () => {
    const untitled = recorder();
    registerStoryTests(
      { default: {}, A: { render: () => '' } },
      { ...untitled.api, renderer: vanilla, title: 'From/Path' },
    );
    expect(untitled.suites).toEqual(['From/Path']);
    const empty = recorder();
    registerStoryTests({ default: {} }, { ...empty.api, renderer: vanilla });
    expect(empty.suites).toEqual(['Stories']);
  });
});

describe('runStory', () => {
  test('uses the preview: decorators and initial globals', async () => {
    const seen: unknown[] = [];
    const preview = {
      globalTypes: { theme: { defaultValue: 'dark' } },
      decorators: [
        (Story: () => unknown, { globals }: { globals: Record<string, unknown> }) => {
          seen.push(globals['theme']);
          return Story();
        },
      ],
    };
    const [prepared] = prepareStories(
      { default: { title: 'P' }, A: { render: () => '<b>x</b>' } },
      { renderer: vanilla, preview: { default: preview } },
    );
    if (prepared === undefined) throw new Error('no story');
    await runStory(prepared, { renderer: vanilla, preview });
    expect(seen).toEqual(['dark']);
  });

  test('initialGlobals of the run win over the preview, the story globals over both', async () => {
    const seen: unknown[] = [];
    const sizes: number[][] = [];
    const preview = {
      globalTypes: { density: { defaultValue: 'compact' } },
      initialGlobals: { theme: 'light', locale: 'en' },
      decorators: [
        (Story: () => unknown, { globals }: { globals: Record<string, unknown> }) => {
          seen.push([globals['theme'], globals['locale'], globals['density']]);
          return Story();
        },
      ],
    };
    const { api, tests } = recorder();
    registerStoryTests(
      {
        default: { title: 'Globals', render: () => '<b>x</b>' },
        Plain: {},
        Pinned: { globals: { theme: 'contrast', viewport: { value: 'tablet', isRotated: true } } },
        Off: { parameters: { viewport: { disable: true } } },
      },
      {
        ...api,
        renderer: vanilla,
        preview,
        initialGlobals: { theme: 'dark', viewport: { value: 'mobile1' } },
        setViewport: async (width, height) => {
          sizes.push([width, height]);
        },
      },
    );
    // oxlint-disable-next-line no-await-in-loop -- 記録の順番を見るので 1 つずつ走らせる
    for (const t of tests) await t.run();
    expect(seen).toEqual([
      ['dark', 'en', 'compact'],
      ['contrast', 'en', 'compact'],
      ['dark', 'en', 'compact'],
    ]);
    // The story's own viewport, rotated; Storybook's 1200 × 900 without one
    expect(sizes).toEqual([
      [320, 568],
      [1112, 834],
      [1200, 900],
    ]);
  });

  test('spies are restored before each story, unless parameters.test says otherwise', async () => {
    const target = { value: () => 'real' };
    const [plain, kept] = prepareStories(
      {
        default: { title: 'Spies', render: () => '<b>x</b>' },
        Plain: {},
        Kept: { parameters: { test: { restoreMocks: false } } },
      },
      { renderer: vanilla },
    );
    if (plain === undefined || kept === undefined) throw new Error('no story');
    spyOn(target, 'value').mockReturnValue('mocked');
    await runStory(kept, { renderer: vanilla });
    expect(target.value()).toBe('mocked');
    await runStory(plain, { renderer: vanilla });
    expect(target.value()).toBe('real');
  });

  test('fails on accessibility violations when a11y.test is error, unless turned off', async () => {
    const [prepared] = prepareStories(
      {
        default: { title: 'A11y', parameters: { a11y: { test: 'error' } } },
        NoAlt: { render: () => '<img src="x.png">' },
      },
      { renderer: vanilla },
    );
    if (prepared === undefined) throw new Error('no story');
    await expect(runStory(prepared, { renderer: vanilla })).rejects.toThrow('image-alt');
    await runStory(prepared, { renderer: vanilla, a11y: false });
  });
});

test('projectPreview: addons first, the same object for the same modules', () => {
  const addon = { default: { initialGlobals: { theme: 'light', locale: 'en' } } };
  const named = { parameters: { layout: 'centered' } };
  const user = { default: { initialGlobals: { theme: 'dark' } } };
  const preview = projectPreview([addon, named], user);
  expect(preview).toMatchObject({
    initialGlobals: { theme: 'dark', locale: 'en' },
    parameters: { layout: 'centered' },
  });
  expect(projectPreview([addon, named], user)).toBe(preview);
  expect(projectPreview([], undefined)).toMatchObject({ initialGlobals: {} });
});

describe('vitest plugin', () => {
  test('points test.include at the stories globs and appends the footer to stories files', async () => {
    const root = join(examples, 'react');
    const plugin = soroeTest({
      cwd: root,
      tags: { skip: ['wip'] },
      initialGlobals: { theme: 'dark' },
    });
    expect(plugin.transform('x', join(root, 'src/components/Button.stories.tsx'))).toBeUndefined();
    const { test: settings, optimizeDeps } = await plugin.config({ root: examples });
    // What Vite can't discover in browser mode, because a package imports it
    expect(optimizeDeps.include).toContain('react-dom/client');
    expect(optimizeDeps.include).toContain('@soroe/addon-a11y > axe-core');
    expect(settings.include).toEqual(['react/src/**/*.stories.{ts,tsx}']);
    const out = plugin.transform(
      'const a = 1;',
      `${join(root, 'src/components/Button.stories.tsx')}?v=1`,
    );
    expect(out?.code).toStartWith('const a = 1;\n');
    expect(out?.code).toContain(`import * as __wcSelf from "./Button.stories.tsx?soroe-exports";`);
    expect(out?.code).toContain('"title":"components/Button"');
    expect(out?.code).toContain('"skip":["wip"]');
    expect(out?.code).toContain('"initialGlobals":{"theme":"dark"}');
    // Addon previews (a11y checks, locale decorators) are part of the preview
    expect(out?.code).toContain('import * as __wcAddon0 from ');
    // The copy the footer imports registers nothing, or browser mode would test every story twice
    expect(
      plugin.transform('x', join(root, 'src/components/Button.stories.tsx?soroe-exports')),
    ).toBeUndefined();
    expect(plugin.transform('x', join(root, 'src/components/Button.tsx'))).toBeUndefined();
    expect(plugin.transform('x', join(root, 'node_modules/x/a.stories.tsx'))).toBeUndefined();
    expect(plugin.transform('x', join(examples, 'vanilla/src/Alert.stories.ts'))).toBeUndefined();
  });

  test('uses the current directory when vite has no root, and works without a preview file', async () => {
    const plugin = soroeTest();
    const { test: settings } = await plugin.config(undefined);
    expect(settings.include.length).toBeGreaterThan(0);
    const config = await loadConfig(join(examples, 'lit'));
    const footer = storyTestFooter(join(config.root, 'src/TagInput.stories.ts'), config);
    expect(footer).toContain('const __wcUser = undefined;');
    expect(footer).toContain('"title":"TagInput"');
  });
});

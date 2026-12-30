/** Hot updates of story files in the dev server (src/compile/indexer/storyHot.ts, src/compile/bundler/devBunfig.ts, client/preview/hot.ts). */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PluginBuilder } from 'bun';

import {
  decodeStories,
  encodeStories,
  serveBunfig,
  STORIES_ENV,
} from '../../src/compile/bundler/devBunfig';
import {
  hotStory,
  storyFilter,
  storyHotPlugin,
  withSelfAccept,
} from '../../src/compile/indexer/storyHot';
import { HOT_HOOK } from '../../src/story/run/hookNames';
import { hotUpdates } from '../../src/ui/preview/hot';

const root = await mkdtemp(join(tmpdir(), 'soroe-story-hot-'));
afterAll(() => rm(root, { recursive: true, force: true }));

type OnLoad = (args: { path: string }) => Promise<{ contents: string; loader: string } | undefined>;

/** The plugin's onLoad, as the bundler would call it. */
async function onLoadOf(globs: string[]): Promise<{ filter: RegExp; load: OnLoad }> {
  let found: { filter: RegExp; load: OnLoad } | undefined;
  const build = {
    onLoad: (opts: { filter: RegExp }, load: OnLoad) => {
      found = { filter: opts.filter, load };
    },
  } as unknown as PluginBuilder;
  await storyHotPlugin(root, globs).setup(build);
  if (found === undefined) throw new Error('no onLoad');
  return found;
}

describe('story files accept their own hot updates', () => {
  test('the filter takes the file names of the globs', () => {
    const filter = storyFilter(['src/**/*.stories.{ts,tsx}', './docs/?.story.mjs']);
    expect(filter.test('/p/src/a/Button.stories.ts')).toBe(true);
    expect(filter.test('/p/src/a/Button.stories.tsx')).toBe(true);
    expect(filter.test('/p/docs/a.story.mjs')).toBe(true);
    expect(filter.test('/p/src/a/Button.ts')).toBe(false);
    expect(filter.test('/p/src/a/Button.stories.jsx')).toBe(false);
    expect(storyFilter([]).test('/p/a.stories.ts')).toBe(false);
  });

  test("the filter reads Storybook's extglobs", () => {
    const filter = storyFilter(['src/**/*.@(mdx|stories.@(js|ts))', '*.?(x)story.+(m)js']);
    expect(filter.test('/p/src/Button.stories.ts')).toBe(true);
    expect(filter.test('/p/src/Intro.mdx')).toBe(true);
    expect(filter.test('/p/src/Button.stories.tsx')).toBe(false);
    expect(filter.test('/p/a.xstory.mmjs')).toBe(true);
    expect(filter.test('/p/a.story.mjs')).toBe(true);
    expect(filter.test('/p/a.story.js')).toBe(false);
    expect(storyFilter(['*.!(a|b).ts', 'a(b).ts']).test('/p/x.c.ts')).toBe(true);
    expect(storyFilter(['a(b).ts']).test('/p/a(b).ts')).toBe(true);
  });

  test('a story file gets the accept appended; other files are left to the bundler', async () => {
    await Bun.write(join(root, 'src/Button.stories.ts'), 'export default {};\n// last line');
    await Bun.write(join(root, 'other/Button.stories.ts'), 'export default {};');
    await Bun.write(join(root, 'src/Button.stories.svelte'), '<script></script>');
    const { filter, load } = await onLoadOf(['./src/**/*.stories.*']);
    expect(filter.test(join(root, 'src/Button.stories.ts'))).toBe(true);
    const story = await load({ path: join(root, 'src/Button.stories.ts') });
    expect(story?.loader).toBe('ts');
    expect(story?.contents).toStartWith('export default {};\n// last line\n;if (import.meta.hot)');
    expect(story?.contents).toContain(JSON.stringify(join(root, 'src/Button.stories.ts')));
    expect(await load({ path: join(root, 'other/Button.stories.ts') })).toBeUndefined();
    expect(await load({ path: join(root, 'src/Button.stories.svelte') })).toBeUndefined();
  });

  test('plugins that load story files themselves add it through hotStory', async () => {
    await onLoadOf(['src/**/*.stories.ts']);
    const path = join(root, 'src/Card.stories.ts');
    expect(hotStory('code', path)).toBe(withSelfAccept('code', path));
    expect(hotStory('code', join(root, 'src/Card.ts'))).toBe('code');
  });

  test('the appended accept hands the new module to the preview hook', () => {
    const code = withSelfAccept('', '/p/a.stories.ts');
    // Literally `import.meta.hot.accept(...)`: Bun only takes the call written out like this.
    expect(code).toContain('if (import.meta.hot) import.meta.hot.accept((mod) =>');
    expect(code).toContain(`Symbol.for(${JSON.stringify(HOT_HOOK)})]?.("/p/a.stories.ts", mod)`);
  });
});

describe('the preview collects the hot modules of one update', () => {
  test('both accepts of one save make one update; unknown files and empty modules are skipped', async () => {
    const applied: Record<string, unknown>[] = [];
    const accepted = hotUpdates([['/p/src/A.stories.ts', './src/A.stories.ts']], (u) => {
      applied.push(u);
    });
    // The entry's accept: modules in the order of its list (one more than it lists is ignored).
    accepted([{ a: 1 }, { z: 1 }]);
    // The story file's own accept may name the folder through its real path.
    const viaHook: unknown = Reflect.get(globalThis, Symbol.for(HOT_HOOK));
    if (typeof viaHook !== 'function') throw new Error('no hook');
    const hot = (file: string, mod: unknown): void => {
      Reflect.apply(viaHook, undefined, [file, mod]);
    };
    hot('/private/p/src/A.stories.ts', { a: 2 });
    hot('/p/src/B.stories.ts', { b: 1 });
    accepted([undefined]);
    await Promise.resolve();
    expect(applied).toEqual([{ './src/A.stories.ts': { a: 2 } }]);
    hot('/p/src/A.stories.ts', { a: 3 });
    await Promise.resolve();
    expect(applied).toHaveLength(2);
    Reflect.deleteProperty(globalThis, Symbol.for(HOT_HOOK));
  });
});

describe('the bunfig of the dev server', () => {
  test('the story globs travel in the environment', () => {
    expect(decodeStories(encodeStories('/p', ['src/**/*.stories.ts']))).toEqual({
      root: '/p',
      globs: ['src/**/*.stories.ts'],
    });
    expect(decodeStories(undefined)).toEqual({ root: process.cwd(), globs: [] });
    expect(decodeStories('{"globs":[1,"a"]}').globs).toEqual(['a']);
  });

  test('the plugin module reads them', async () => {
    process.env[STORIES_ENV] = encodeStories(root, ['src/**/*.stories.ts']);
    const { default: plugin } = await import('../../src/compile/indexer/storyHotPlugin');
    Reflect.deleteProperty(process.env, STORIES_ENV);
    expect(plugin.name).toBe('soroe:story-hot');
  });

  test('our plugins go around the project ones, which are named so the cache folder finds them', () => {
    const empty = serveBunfig('', root, false);
    expect(empty).toMatch(
      /^\[serve\.static\]\nplugins = \[".*styles\/plugin\.ts", ".*axeFilePlugin\.ts", ".*storyHotPlugin\.ts"\]\n$/u,
    );
    const mocks = serveBunfig('', root, true);
    expect(mocks).toMatch(
      /plugins = \[".*servePlugin\.ts", ".*styles\/plugin\.ts", ".*axeFilePlugin\.ts", ".*storyHotPlugin\.ts"\]/u,
    );
    const own = serveBunfig(
      '[install]\nexact = true\n\n[serve.static]\nplugins = [\n  "./p.ts",\n  "../up.ts",\n  \'/abs/q.ts\',\n  "not-installed-plugin",\n]\nenv = false\n\n[test]\nroot = "."\n',
      root,
      false,
    );
    expect(own).toContain('exact = true');
    expect(own).toContain(
      `plugins = [${JSON.stringify(join(root, 'p.ts'))}, ${JSON.stringify(join(root, '../up.ts'))}, "/abs/q.ts", "not-installed-plugin", `,
    );
    expect(own).toContain('env = false\n\n[test]\nroot = "."\n');
    // Installed plugins resolve from the project.
    const installed = serveBunfig(
      '[serve.static]\nplugins = ["bun-plugin-tailwind"]\n',
      process.cwd(),
      false,
    );
    expect(installed).toContain(join(process.cwd(), 'node_modules/bun-plugin-tailwind'));
    expect(serveBunfig('[serve.static]\n', root, false)).toMatch(
      /^\[serve\.static\]\nplugins = \[[^\]]+\]\n$/u,
    );
  });

  test('React: the automatic JSX runtime, unless the project bunfig sets jsx itself', () => {
    expect(serveBunfig('', root, false, true)).toMatch(/^jsx = "react-jsx"\n\n\[serve\.static\]/u);
    expect(serveBunfig('jsx = "react"\n', root, false, true)).not.toContain('react-jsx');
    expect(serveBunfig('', root, false, false)).not.toContain('jsx');
  });
});

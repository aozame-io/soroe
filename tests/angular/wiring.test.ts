/** How an Angular project is recognised and what the rest of Soroe does for it. */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import type { OnResolveCallback, PluginBuilder } from 'bun';

import { setupSingleCopy } from '../../src/compile/bundler/singleCopy';
import { storybookCompat } from '../../src/compile/compat/plugin';
import { isBuiltinRenderer, resolveRenderer } from '../../src/compile/frameworks/rendererPaths';
import { init } from '../../src/server/cli/init';
import { loadConfig } from '../../src/server/config/config';
import { detectRenderer } from '../../src/server/config/detectRenderer';
import { angularPreset, frameworkRenderer } from '../../src/shared/options/frameworkOptions';
import { ownPath } from '../../src/shared/ownPaths';
import type { StoryContext } from '../../src/shared/types';
import { decorateStory } from '../../src/story/run/compose';
import { reloadedFor } from '../../src/ui/preview/storyUpdates';
import { setupDom } from '../support/dom';
import { angularWorkspace } from './project';

const repo = resolve(import.meta.dir, '../..');
const RENDERER = ownPath('#internal/story/renderers/angular');

describe('recognising an Angular project', () => {
  test('by its dependencies', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-angular-detect-'));
    try {
      await Bun.write(
        join(dir, 'package.json'),
        JSON.stringify({ dependencies: { '@angular/core': '22.0.0', rxjs: '7.8.0' } }),
      );
      expect(await detectRenderer(dir)).toBe('angular');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('`soroe init` writes a story the Angular renderer can show', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-angular-init-'));
    try {
      await Bun.write(
        join(dir, 'package.json'),
        JSON.stringify({ dependencies: { '@angular/core': '22.0.0' } }),
      );
      await init(dir);
      const config = await Bun.file(join(dir, 'soroe.config.ts')).text();
      expect(config).toContain("renderer: 'angular'");
      const story = await Bun.file(join(dir, 'src/stories/Example.stories.ts')).text();
      expect(story).toContain("from '@soroe/soroe/angular'");
      expect(story).toContain('props: args,');
      expect(story).toContain('{{ label }}</button>`');
      const bunfig = await Bun.file(join(dir, 'bunfig.toml')).text();
      expect(bunfig).toContain('plugins = ["@soroe/soroe/plugins/angular"]');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("by Storybook's framework names", () => {
    expect(frameworkRenderer('@storybook/angular', isBuiltinRenderer)).toBe('angular');
    expect(
      frameworkRenderer({ name: '@storybook/angular-vite', options: {} }, isBuiltinRenderer),
    ).toBe('angular');
    expect(isBuiltinRenderer('angular')).toBe(true);
    expect(resolveRenderer('angular', (p) => p)).toBe(RENDERER);
  });

  test('the preset is added for the Angular renderer only, with the project to read', () => {
    const preset = ownPath('#internal/compile/angular/preset');
    expect(angularPreset('react', '/p', undefined)).toEqual([]);
    expect(angularPreset('angular', '/p', '@storybook/angular')).toEqual([
      { name: preset, options: { root: '/p', project: undefined } },
    ]);
    expect(
      angularPreset('angular', '/p', { name: '@storybook/angular', options: { project: 'docs' } }),
    ).toEqual([{ name: preset, options: { root: '/p', project: 'docs' } }]);
  });

  test('the config of a workspace: its global styles and asset folders come along', async () => {
    const { root, remove } = await angularWorkspace({
      'soroe.config.ts': `export default { framework: '@storybook/angular', stories: ['src/**/*.stories.ts'] };\n`,
    });
    try {
      const config = await loadConfig(root);
      expect(config.rendererPath).toBe(RENDERER);
      expect(config.addons.flatMap((a) => a.previewAnnotations)).toContain(
        join(root, 'node_modules/.cache/soroe/angular-project.js'),
      );
      // `public/` is served already (the default); the workspace's other asset folders are added
      expect(config.staticDirs.map((d) => d.to)).toEqual(['/', '/assets/', '/']);
    } finally {
      await remove();
    }
  });
});

describe('Storybook packages', () => {
  test("@storybook/angular and @storybook/angular-vite are Soroe's renderer", async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-angular-compat-'));
    try {
      await Bun.write(
        join(dir, 'entry.ts'),
        [
          "import { moduleMetadata, applicationConfig, componentWrapperDecorator, argsToTemplate } from '@storybook/angular';",
          "import { definePreview, setCompodocJson } from '@storybook/angular-vite';",
          'console.log(moduleMetadata, applicationConfig, componentWrapperDecorator, argsToTemplate, definePreview, setCompodocJson);',
        ].join('\n'),
      );
      const result = await Bun.build({
        entrypoints: [join(dir, 'entry.ts')],
        target: 'browser',
        plugins: [storybookCompat(repo)],
        throw: false,
      });
      expect(result.logs.map(String)).toEqual([]);
      expect(result.success).toBe(true);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('one copy of Angular', () => {
  test("what Soroe's own files import from @angular/* is the project's copy", async () => {
    const root = await mkdtemp(join(tmpdir(), 'soroe-angular-single-'));
    try {
      const pkg = join(root, 'node_modules/@angular/core');
      await Bun.write(
        join(pkg, 'package.json'),
        JSON.stringify({ name: '@angular/core', exports: { '.': { default: './index.mjs' } } }),
      );
      await Bun.write(join(pkg, 'index.mjs'), 'export const VERSION = "project";');
      const resolvers: { filter: RegExp; run: OnResolveCallback }[] = [];
      const builder = {
        config: { root },
        onResolve(options: { filter: RegExp }, run: OnResolveCallback) {
          resolvers.push({ filter: options.filter, run });
        },
      } as unknown as PluginBuilder;
      setupSingleCopy(builder);
      const [single] = resolvers;
      expect(single?.filter.test('@angular/core')).toBe(true);
      expect(single?.filter.test('@angular/platform-browser')).toBe(true);
      expect(single?.filter.test('@angularx/core')).toBe(false);
      const args = {
        path: '@angular/core',
        importer: RENDERER,
      } as Parameters<OnResolveCallback>[0];
      expect(await single?.run(args)).toEqual({
        // Resolving follows symlinks (the temporary folder is one on macOS)
        path: await realpath(join(pkg, 'index.mjs')),
      });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe('the renderer hooks the preview calls', () => {
  test('`rendered` sees what the story itself returned, before the decorators', () => {
    const context = { args: {}, parameters: {} } as StoryContext;
    const seen: unknown[] = [];
    const rendered = (result: unknown): unknown => {
      seen.push(result);
      return { ...(result as object), template: '<made />' };
    };
    const story = decorateStory(
      () => ({ props: { a: 1 } }),
      [(Story): unknown => ({ ...(Story() as object), wrapped: true })],
      { rendered },
    );
    expect(story(context)).toEqual({ props: { a: 1 }, template: '<made />', wrapped: true });
    expect(seen).toEqual([{ props: { a: 1 } }]);
  });
});

describe('a hot update', () => {
  setupDom();

  test('reloads the page for a renderer that asks for it, and only then', () => {
    let reloads = 0;
    const real = globalThis.location;
    Object.defineProperty(globalThis, 'location', {
      configurable: true,
      value: {
        reload: () => {
          reloads += 1;
        },
      },
    });
    try {
      expect(reloadedFor({})).toBe(false);
      expect(reloadedFor({ reloadOnUpdate: false })).toBe(false);
      expect(reloads).toBe(0);
      expect(reloadedFor({ reloadOnUpdate: true })).toBe(true);
      expect(reloads).toBe(1);
    } finally {
      Object.defineProperty(globalThis, 'location', { configurable: true, value: real });
    }
  });
});

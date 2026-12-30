/** What is read from `angular.json`, and what the preset makes of it. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { previewAnnotations, staticDirs } from '../../src/compile/angular/preset';
import { angularProject, emitsMetadata } from '../../src/compile/angular/project';
import { angularWorkspace } from './project';

let root = '';
let remove = async (): Promise<void> => {};

beforeAll(async () => {
  ({ root, remove } = await angularWorkspace());
});
afterAll(async () => {
  await remove();
});

describe('angularProject', () => {
  test('the first application: styles, zone.js, asset folders, Sass include paths', () => {
    expect(angularProject(root)).toEqual({
      styles: [join(root, 'src/styles.css'), join(root, 'src/extra.css')],
      zone: true,
      polyfills: [],
      assets: [
        { from: 'src/assets', to: '/assets' },
        { from: 'public', to: '/static' },
        { from: 'src', to: '/' },
      ],
      includePaths: [join(root, 'src/theme')],
    });
  });

  test('a project picked by name', () => {
    expect(angularProject(root, 'lib')).toEqual({
      styles: [join(root, 'lib.css')],
      zone: false,
      polyfills: [],
      assets: [],
      includePaths: [],
    });
  });

  test('no workspace, a broken one, an empty one, and Nx-style targets', async () => {
    const none = { styles: [], zone: false, polyfills: [], assets: [], includePaths: [] };
    const broken = await angularWorkspace({ 'angular.json': '{ nope' });
    const empty = await angularWorkspace({ 'angular.json': '{}' });
    const targets = await angularWorkspace({
      'angular.json': JSON.stringify({
        projects: {
          odd: 'not a project',
          only: {
            targets: { build: { options: { styles: 'src/styles.css', assets: ['../outside'] } } },
          },
        },
      }),
    });
    try {
      expect(angularProject(join(root, 'src'))).toEqual(none);
      expect(angularProject(broken.root)).toEqual(none);
      expect(angularProject(empty.root)).toEqual(none);
      expect(angularProject(targets.root)).toEqual({
        ...none,
        styles: [join(targets.root, 'src/styles.css')],
      });
    } finally {
      await Promise.all([broken.remove(), empty.remove(), targets.remove()]);
    }
  });

  test('a folder outside the source root is served at the top', async () => {
    const outside = await angularWorkspace({
      'angular.json': JSON.stringify({
        projects: { app: { architect: { build: { options: { assets: ['public'] } } } } },
      }),
    });
    try {
      expect(angularProject(outside.root).assets).toEqual([{ from: 'public', to: '/' }]);
    } finally {
      await outside.remove();
    }
  });
});

describe('a workspace with a Storybook', () => {
  const workspace = (
    storybook: Record<string, unknown>,
    version = '22.3.4',
  ): Promise<{ root: string; remove: () => Promise<void> }> =>
    angularWorkspace({
      'angular.json': JSON.stringify({
        projects: {
          demo: {
            projectType: 'application',
            architect: { build: { options: { styles: ['demo.css'], polyfills: ['zone.js'] } } },
          },
          parts: {
            projectType: 'library',
            sourceRoot: 'parts/src',
            architect: {
              build: {
                builder: '@angular-devkit/build-angular:browser',
                options: {
                  styles: ['parts.css'],
                  polyfills: 'src/polyfills.ts',
                  stylePreprocessorOptions: { includePaths: ['src/theme'] },
                },
              },
              storybook: { builder: '@storybook/angular:start-storybook', options: storybook },
            },
          },
        },
      }),
      'src/polyfills.ts': `import 'zone.js';\n`,
      'node_modules/@angular/core/package.json': JSON.stringify({ version }),
    });
  const read = async (
    storybook: Record<string, unknown>,
    version?: string,
  ): Promise<Record<string, unknown>> => {
    const { root: at, remove: done } = await workspace(storybook, version);
    const project = angularProject(at);
    await done();
    return JSON.parse(JSON.stringify(project).replaceAll(at, '')) as Record<string, unknown>;
  };

  test('its project is taken before the first application, with the build it names', async () => {
    expect(await read({ browserTarget: 'parts:build' })).toEqual({
      styles: ['/parts.css'],
      zone: false,
      polyfills: ['/src/polyfills.ts'],
      assets: [],
      includePaths: ['/src/theme'],
    });
    const demo = await read({ browserTarget: 'demo:build:production' });
    expect(demo['styles']).toEqual(['/demo.css']);
  });

  test('its own styles stand in place of those of the build', async () => {
    const { styles, includePaths } = await read({
      browserTarget: 'parts:build',
      styles: ['.storybook/preview.scss'],
    });
    expect(styles).toEqual(['/.storybook/preview.scss']);
    expect(includePaths).toEqual(['/src/theme']);
  });

  test('zone.js is loaded as Storybook loads it: before Angular 21, unless told otherwise', async () => {
    const zone = async (options: Record<string, unknown>, version: string): Promise<unknown> => {
      const project = await read(options, version);
      return project['zone'];
    };
    expect(await zone({}, '20.3.21')).toBe(true);
    expect(await zone({}, '21.0.0')).toBe(false);
    expect(await zone({ experimentalZoneless: true }, '20.3.21')).toBe(false);
    expect(await zone({ experimentalZoneless: false }, '22.0.0')).toBe(true);
  });
});

describe('emitsMetadata', () => {
  const check = async (files: Record<string, string>): Promise<boolean> => {
    const { root: at, remove: done } = await angularWorkspace(files);
    const found = emitsMetadata(at);
    await done();
    return found;
  };
  const on = '{ "compilerOptions": { "emitDecoratorMetadata": true } }';

  test('is read through `extends`, with or without the ending of the file', async () => {
    expect(await check({ 'tsconfig.json': on })).toBe(true);
    expect(await check({ 'tsconfig.json': '{ "extends": "./a" }', 'a.json': on })).toBe(true);
    expect(
      await check({ 'tsconfig.json': '{ "extends": ["./a.json", "./b"] }', 'a.json': on }),
    ).toBe(true);
    expect(await check({ 'tsconfig.base.json': on })).toBe(true);
  });

  test('is off without it, when a nearer file turns it off, and in a loop', async () => {
    expect(await check({})).toBe(false);
    expect(await check({ 'tsconfig.json': '{ nope' })).toBe(false);
    expect(await check({ 'tsconfig.json': '{ "extends": "./tsconfig" }' })).toBe(false);
    expect(await check({ 'tsconfig.json': '{ "extends": "not-installed/tsconfig" }' })).toBe(false);
    expect(
      await check({
        'tsconfig.json':
          '{ "extends": "./a", "compilerOptions": { "emitDecoratorMetadata": false } }',
        'a.json': on,
      }),
    ).toBe(false);
  });
});

describe('the preset', () => {
  test('the global styles load with the preview, through one generated module', async () => {
    const entries = await previewAnnotations(['/own/preview.ts'], { root });
    const file = join(root, 'node_modules/.cache/soroe/angular-project.js');
    expect(entries).toEqual([file, '/own/preview.ts']);
    // zone.js is not installed in this workspace: only the styles
    expect(await Bun.file(file).text()).toBe(
      `import ${JSON.stringify(join(root, 'src/styles.css'))};\nimport ${JSON.stringify(join(root, 'src/extra.css'))};\nexport {};\n`,
    );
    const written = Bun.file(file).lastModified;
    await previewAnnotations([], { root });
    expect(Bun.file(file).lastModified).toBe(written);
  });

  test('zone.js comes first when the application loads it and it is installed', async () => {
    const zone = join(root, 'node_modules/zone.js');
    await Bun.write(join(zone, 'package.json'), '{"name":"zone.js","main":"index.js"}');
    await Bun.write(join(zone, 'index.js'), 'globalThis.Zone = {};');
    await previewAnnotations([], { root });
    const text = await Bun.file(join(root, 'node_modules/.cache/soroe/angular-project.js')).text();
    expect(text.split('\n')[0]).toContain('node_modules/zone.js/index.js');
  });

  test('a project without global styles adds nothing', async () => {
    expect(await previewAnnotations(['a'], { root, project: 'none' })).not.toEqual(['a']);
    expect(await previewAnnotations(['a'], { root: join(root, 'src') })).toEqual(['a']);
    expect(await previewAnnotations(['a'], {})).toEqual(['a']);
  });

  test('asset folders are served unless the config already serves them', () => {
    expect(staticDirs(['./public', { from: 'other', to: '/o' }], { root })).toEqual([
      './public',
      { from: 'other', to: '/o' },
      { from: 'src/assets', to: '/assets' },
      { from: 'src', to: '/' },
    ]);
    expect(staticDirs([], {})).toEqual([]);
  });
});

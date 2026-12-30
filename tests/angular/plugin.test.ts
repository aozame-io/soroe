/** The Angular plugin: what a source file becomes, in a build and on the dev server. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import type { OnLoadCallback, OnResolveCallback, PluginBuilder } from 'bun';

import angularPlugin, { compileAngular } from '../../src/compile/plugins/angular';
import { refreshResources, resourceText } from '../../src/compile/styles/angularResources';
import { angularWorkspace, CARD } from './project';

let root = '';
let remove = async (): Promise<void> => {};

beforeAll(async () => {
  ({ root, remove } = await angularWorkspace({}, true));
});
afterAll(async () => {
  await remove();
});

describe('compileAngular', () => {
  test('legacy decorators with the constructor types and the docgen', () => {
    const code = compileAngular(CARD, '/p/card.ts');
    // TypeScript's helper for `experimentalDecorators`, without `emitDecoratorMetadata`
    expect(code).toContain('__legacyDecorateClassTS');
    expect(code).not.toContain('design:');
    expect(code).toContain('static ctorParameters = () => [{ type: ɵsoroeTypes0.Greeter');
    // an import only used as a type is dropped, as TypeScript does
    expect(code).toContain('import { Component, Input } from "@angular/core";');
    expect(code).toContain(
      'CardComponent.__docgenInfo = {"displayName":"CardComponent","description":"A card."',
    );
    expect(code).toContain('from "soroe-angular-resource:template:./card.html"');
  });

  test('the caller names the modules of the templates and styles', () => {
    const code = compileAngular(
      CARD,
      '/p/card.ts',
      new Map([['template:./card.html', '/tmp/t.js']]),
    );
    expect(code).toContain('from "/tmp/t.js"');
    expect(code).toContain('from "soroe-angular-resource:style:./card.scss"');
  });
});

describe('a build', () => {
  test('templates and styles become text in the bundle; Sass finds the workspace include paths', async () => {
    const result = await Bun.build({
      entrypoints: [join(root, 'src/card.ts')],
      root,
      target: 'browser',
      external: ['@angular/*'],
      plugins: [angularPlugin],
      throw: false,
    });
    expect(result.logs.map(String)).toEqual([]);
    const text = (await result.outputs[0]?.text()) ?? '';
    expect(text).toContain('`<h3>{{ heading }}</h3>\n`');
    expect(text).toMatch(/h3 \{\n\s+color: #0a7;/u);
    // the constructor's types reach Angular
    expect(text).toContain('static ctorParameters = () => [{ type: Greeter, decorators: [] }]');
    expect(text).toContain('CardComponent.__docgenInfo');
  });

  test('types that are imported and exported like values do not stop it', async () => {
    const files = {
      'src/types.ts': `export type Size = 's' | 'm';\nexport interface Options { size: Size }\nexport const TOKEN = 'options';\n`,
      'src/box.ts': [
        `import { Directive, HostListener, Inject, Input } from '@angular/core';`,
        `import { Options, Size, TOKEN } from './types';`,
        `import { Greeter } from './greeter';`,
        // both on purpose: a type that is exported on, and one no decorator says a word about
        `export { Greeter, Options } from './index';`,
        `@Directive({ selector: '[box]' })`,
        `export class Box {`,
        `  @Input() size: Size = 'm';`,
        `  @Input() set options(value: Options) {}`,
        `  constructor(@Inject(TOKEN) private o: Options, private g: Greeter, private s: Options) {}`,
        `  @HostListener('click', ['$event']) click(event: Size): Options { return this.o; }`,
        `}`,
      ].join('\n'),
      'src/index.ts': `export { Greeter } from './greeter';\nexport { Options } from './types';\n`,
      // no Angular in it, but the tsconfig asks for the types of what is decorated
      'src/measured.ts': [
        `import { Options } from './types';`,
        `const log = (...of: unknown[]): any => of;`,
        `export class Measured {`,
        `  @log`,
        `  run(options: Options): Options { return options; }`,
        `}`,
      ].join('\n'),
      'src/all.ts': `export { Box, Options } from './box';\nexport { Measured } from './measured';\n`,
      'tsconfig.base.json': `{ "compilerOptions": { "experimentalDecorators": true, "emitDecoratorMetadata": true, }, }`,
      'tsconfig.json': `{ "extends": "./tsconfig.base" }`,
    };
    const workspace = await angularWorkspace(files);
    try {
      const result = await Bun.build({
        entrypoints: [join(workspace.root, 'src/all.ts')],
        root: workspace.root,
        target: 'browser',
        external: ['@angular/*'],
        plugins: [angularPlugin],
        throw: false,
      });
      expect(result.logs.filter((log) => log.level === 'error').map(String)).toEqual([]);
      const text = (await result.outputs[0]?.text()) ?? '';
      expect(text).toContain('type: Greeter, decorators: []');
      expect(text).not.toContain('design:');
    } finally {
      await workspace.remove();
    }
  });
});

/** Stands in for Bun's dev server: a builder without entry points, which keeps the loaders. */
function devBuilder(projectRoot: string): {
  builder: PluginBuilder;
  loaders: { filter: RegExp; namespace?: string | undefined; run: OnLoadCallback }[];
  resolvers: OnResolveCallback[];
} {
  const loaders: { filter: RegExp; namespace?: string | undefined; run: OnLoadCallback }[] = [];
  const resolvers: OnResolveCallback[] = [];
  const builder = {
    config: { root: projectRoot },
    onLoad(options: { filter: RegExp; namespace?: string }, run: OnLoadCallback) {
      loaders.push({ ...options, run });
      return builder;
    },
    onResolve(_options: unknown, run: OnResolveCallback) {
      resolvers.push(run);
      return builder;
    },
  } as unknown as PluginBuilder;
  return { builder, loaders, resolvers };
}

describe('the dev server', () => {
  test('each template and style is a module of its own, written anew when its source changes', async () => {
    const { builder, loaders } = devBuilder(root);
    await angularPlugin.setup(builder);
    const source = loaders.find((l) => l.namespace === undefined && l.filter.test('/a/card.ts'));
    const args = { path: join(root, 'src/card.ts') } as Parameters<OnLoadCallback>[0];
    const loaded = (await source?.run(args)) as { contents: string };
    const modules = [
      ...loaded.contents.matchAll(/from "(?<path>[^"]+soroe-angular[^"]+\.js)"/gu),
    ].map((m) => m.groups?.['path'] ?? '');
    expect(modules).toHaveLength(2);
    const [template = '', style = ''] = modules;
    expect(await Bun.file(template).text()).toBe(
      `export default ${JSON.stringify('<h3>{{ heading }}</h3>\n')};\n`,
    );
    expect(await Bun.file(style).text()).toContain('#0a7');

    // the template itself, and a Sass partial the style was made from
    await Bun.write(join(root, 'src/card.html'), '<h4>{{ heading }}</h4>\n');
    await Bun.write(join(root, 'src/theme/_tokens.scss'), '$brand: #c03;\n');
    await refreshResources(root, [
      join(root, 'src/card.html'),
      join(root, 'src/theme/_tokens.scss'),
    ]);
    expect(await Bun.file(template).text()).toContain('<h4>');
    expect(await Bun.file(style).text()).toContain('#c03');

    // another project's change, or a file nothing was made from, writes nothing
    const before = Bun.file(template).lastModified;
    await refreshResources('/elsewhere', [join(root, 'src/card.html')]);
    await refreshResources(root, [join(root, 'src/greeter.ts')]);
    expect(Bun.file(template).lastModified).toBe(before);
  });

  test('a half-written style keeps what the page has', async () => {
    const { builder, loaders } = devBuilder(root);
    await angularPlugin.setup(builder);
    const source = loaders.find((l) => l.namespace === undefined && l.filter.test('/a/card.ts'));
    await source?.run({ path: join(root, 'src/card.ts') } as Parameters<OnLoadCallback>[0]);
    await Bun.write(join(root, 'src/card.scss'), 'h3 { color: ');
    const errors: string[] = [];
    const { log } = await import('../../src/shared/log');
    const original = log.error;
    log.error = (message: string) => {
      errors.push(message);
    };
    try {
      await refreshResources(root, [join(root, 'src/card.scss')]);
    } finally {
      log.error = original;
    }
    expect(errors).toHaveLength(1);
  });

  test('files of packages, and files without Angular decorators, are left to Bun', async () => {
    const { builder, loaders } = devBuilder(root);
    await angularPlugin.setup(builder);
    const source = loaders.find((l) => l.namespace === undefined && l.filter.test('/a/card.ts'));
    const run = async (path: string): Promise<unknown> =>
      source?.run({ path } as Parameters<OnLoadCallback>[0]);
    await Bun.write(join(root, 'src/plain.ts'), 'export const a = 1;\n');
    expect(await run(join(root, 'src/plain.ts'))).toBeUndefined();
    expect(await run(join(root, 'node_modules/x/card.ts'))).toBeUndefined();
    expect(source?.filter.test('/a/types.d.ts')).toBe(false);
  });
});

describe('resourceText', () => {
  test('plain CSS is read as it is; urls next to the file are inlined', async () => {
    await Bun.write(join(root, 'src/dot.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    await Bun.write(join(root, 'src/plain.css'), 'a { color: red }\n');
    await Bun.write(join(root, 'src/bg.css'), 'a { background: url(./dot.svg) }\n');
    const plain = await resourceText('style', join(root, 'src/plain.css'), root);
    expect(plain.text).toBe('a { color: red }\n');
    const withUrl = await resourceText('style', join(root, 'src/bg.css'), root);
    expect(withUrl.text).toContain('url("data:image/svg+xml');
  });
});

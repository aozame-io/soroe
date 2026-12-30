import { describe, expect, test } from 'bun:test';
import { realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';

import {
  ownDir,
  type OwnModule,
  ownPath,
  PACKAGE_JSON,
  PACKAGE_ROOT,
} from '../../src/shared/ownPaths';

const ROOT = realpathSync(resolve(import.meta.dir, '../..'));

describe('ownPaths', () => {
  test('resolves own modules through the imports map, picking the extension', () => {
    expect(ownPath('#internal/ui/manager/main')).toBe(join(ROOT, 'src/ui/manager/main.ts'));
    expect(ownPath('#internal/story/renderers/react')).toBe(
      join(ROOT, 'src/story/renderers/react.tsx'),
    );
    expect(ownPath('#internal/compile/frameworks/sveltekit/mocks/state.svelte.ts')).toBe(
      join(ROOT, 'src/compile/frameworks/sveltekit/mocks/state.svelte.ts'),
    );
    expect(ownPath('#internal/ui/preview/styles.css')).toBe(
      join(ROOT, 'src/ui/preview/styles.css'),
    );
  });

  test('ownDir is the folder of the module', () => {
    expect(ownDir('#internal/ui/mdx/jsx-runtime')).toBe(join(ROOT, 'src/ui/mdx'));
  });

  test('package root and package.json', () => {
    expect(PACKAGE_ROOT).toBe(ROOT);
    expect(PACKAGE_JSON).toBe(join(ROOT, 'package.json'));
  });

  test('a module that does not exist fails loudly', () => {
    expect(() => ownPath('#internal/nope/missing')).toThrow();
  });

  test('every #internal and #ui specifier written in src resolves to a file', async () => {
    const files = await Array.fromAsync(new Bun.Glob('src/**/*.{ts,tsx}').scan(ROOT));
    const codes = await Promise.all(files.map((file) => Bun.file(join(ROOT, file)).text()));
    const found = [...codes.join('\n').matchAll(/'(#(?:internal|ui)\/[^'`$]+)'/gu)];
    const specs = new Set(found.map((m) => m[1] ?? ''));
    expect(specs.size).toBeGreaterThan(20);
    const exists = await Promise.all(
      [...specs].map((spec) => Bun.file(ownPath(spec as OwnModule)).exists()),
    );
    expect(exists.every(Boolean)).toBe(true);
  });

  test('template specifiers (mock tables) resolve too', async () => {
    const { default: nextPlugin } = await import('../../src/compile/frameworks/nextjs/plugin');
    expect(nextPlugin.name).toBe('soroe:nextjs');
    ['image', 'link', 'navigation', 'router', 'head', 'script', 'dynamic'].forEach((name) => {
      expect(ownPath(`#internal/compile/frameworks/nextjs/mocks/${name}`)).toMatch(/\.tsx?$/u);
    });
    ['navigation', 'stores.svelte.ts', 'environment', 'paths', 'forms', 'state.svelte.ts'].forEach(
      (name) => {
        expect(ownPath(`#internal/compile/frameworks/sveltekit/mocks/${name}`)).toMatch(/\.ts$/u);
      },
    );
  });
});

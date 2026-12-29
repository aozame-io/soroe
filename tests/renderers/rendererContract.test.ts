/* oxlint-disable import/no-namespace -- レンダラーのモジュールの形（export の名前と型）そのものを確かめる */
/**
 * Every renderer is a module read by its export names (src/types.ts `RendererModule`). Nothing ties
 * a renderer's file to that type when it is loaded (src/story/storyRun.ts `toRenderer`), so a hook
 * under a name the preview does not read, or a hook that a metaframework's renderer forgot to pass
 * on, would be ignored without a word. The types are checked by `mise run typecheck`; the names by
 * reading the files, without running them (each framework wants the page to itself).
 */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import type * as Next from '../../src/frameworks/nextjs/renderer';
import type * as Nuxt from '../../src/frameworks/nuxt/renderer';
import type * as SvelteKit from '../../src/frameworks/sveltekit/renderer';
import type * as TanStack from '../../src/frameworks/tanstack/renderer';
import type * as Angular from '../../src/renderers/angular';
import type * as Hono from '../../src/renderers/hono';
import type * as Lit from '../../src/renderers/lit';
import type * as Preact from '../../src/renderers/preact';
import type * as React from '../../src/renderers/react';
import type * as Svelte from '../../src/renderers/svelte';
import type * as Vanilla from '../../src/renderers/vanilla';
import type * as Vue from '../../src/renderers/vue';
import type { RendererModule } from '../../src/types';

type Conforms<T extends RendererModule> = T;
/** The hooks of the contract that `Base` has and `Wrapper` does not pass on. */
type Dropped<Wrapper, Base> = Exclude<keyof Base & keyof RendererModule, keyof Wrapper>;
type None<T extends never> = T;

/** Checked by the type checker only. */
export type Checked = [
  Conforms<typeof React>,
  Conforms<typeof Preact>,
  Conforms<typeof Hono>,
  Conforms<typeof Vanilla>,
  Conforms<typeof Vue>,
  Conforms<typeof Svelte>,
  Conforms<typeof Lit>,
  Conforms<typeof Angular>,
  Conforms<typeof Next>,
  Conforms<typeof TanStack>,
  Conforms<typeof Nuxt>,
  Conforms<typeof SvelteKit>,
  None<Dropped<typeof Next, typeof React>>,
  None<Dropped<typeof TanStack, typeof React>>,
  None<Dropped<typeof Nuxt, typeof Vue>>,
  None<Dropped<typeof SvelteKit, typeof Svelte>>,
];

/** The names the preview reads from a renderer. */
const CONTRACT = [
  'render',
  'configure',
  'unmount',
  'decorated',
  'rendered',
  'fastRefresh',
  'remountOnUpdate',
  'reloadOnUpdate',
  'defaultRender',
  'jsx',
  'written',
  'sourceSnippet',
  'extractArgTypes',
] as const satisfies readonly (keyof RendererModule)[];
/** Fails to compile when `RendererModule` gets a hook that is not listed above. */
export type Listed = None<Exclude<keyof RendererModule, (typeof CONTRACT)[number]>>;

/** What a renderer's file exports besides the contract: its public API for stories and addons. */
const EXTRAS: Record<string, string[]> = {
  'renderers/vue.ts': ['setup', 'vueRenderer'],
  'renderers/svelte.ts': ['defineMeta', 'definePreview'],
  'renderers/lit.ts': ['spreadArgs'],
  'renderers/angular.ts': [
    'applicationConfig',
    'argsToTemplate',
    'componentWrapperDecorator',
    'definePreview',
    'moduleMetadata',
    'setCompodocJson',
  ],
};

const FILES = [
  'renderers/react.tsx',
  'renderers/preact.tsx',
  'renderers/hono.tsx',
  'renderers/vanilla.ts',
  'renderers/vue.ts',
  'renderers/svelte.ts',
  'renderers/lit.ts',
  'renderers/angular.ts',
];

test('a renderer exports the hooks of the contract and its listed extras, nothing under another name', async () => {
  const transpiler = new Bun.Transpiler({ loader: 'tsx' });
  const found = await Promise.all(
    FILES.map(async (file) => {
      const text = await Bun.file(join(import.meta.dir, '../../src', file)).text();
      const unknown = transpiler
        .scan(text)
        .exports.filter((name) => !CONTRACT.some((hook) => hook === name))
        .filter((name) => !(EXTRAS[file] ?? []).includes(name));
      return { file, unknown };
    }),
  );
  expect(found.filter(({ unknown }) => unknown.length > 0)).toEqual([]);
});

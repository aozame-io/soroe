/**
 * Svelte and Lit docgen beside what Storybook 11.0.7 reports for the same files
 * (tests/fixtures/storybook-docgen/{svelte,lit}): arg types, descriptions, the API text and the
 * stories' snippets. Rows where Soroe says something else on purpose are not in the fixtures;
 * they are spelled out here.
 */
import { describe, expect, test } from 'bun:test';
import { join, resolve } from 'node:path';

import { cemApiDescription } from '../../src/compile/docgen/cemApi';
import { elementFinder, storyTags } from '../../src/compile/docgen/elements';
import { svelteDocgen } from '../../src/compile/docgen/svelte';
import {
  svelteApiDescription,
  svelteArgTypes,
  svelteInfo,
} from '../../src/compile/docgen/svelteInfo';
import { litSnippet } from '../../src/server/manifest/litSnippet';
import { svelteSnippet } from '../../src/server/manifest/svelteSnippet';
import { cemArgTypes } from '../../src/shared/docgen/cemArgTypes';
import type { ArgTypes } from '../../src/shared/types';
import { readJson } from '../support/helpers';

const FIXTURES = resolve(import.meta.dir, '../fixtures/storybook-docgen');

type Component = {
  file: string;
  description?: string;
  argTypes: ArgTypes;
  apiDescription?: string;
};
type Actual = {
  description: string | undefined;
  argTypes: ArgTypes;
  apiDescription: string | undefined;
};

const expected = async (kind: string): Promise<Record<string, Component>> =>
  (
    (await readJson(join(FIXTURES, kind, 'expected.json'))) as {
      components: Record<string, Component>;
    }
  ).components;

/** What `actual` says of the rows and texts the fixture has. */
function compare(name: string, want: Component, actual: Actual): void {
  const rows = Object.fromEntries(Object.keys(want.argTypes).map((k) => [k, actual.argTypes[k]]));
  expect({ name, rows }).toEqual({ name, rows: want.argTypes });
  if (want.description !== undefined) expect(actual.description).toBe(want.description);
  if (want.apiDescription !== undefined) expect(actual.apiDescription).toBe(want.apiDescription);
}

async function svelte(file: string): Promise<ReturnType<typeof svelteDocgen>> {
  const path = join(FIXTURES, 'svelte', file);
  return svelteDocgen(await Bun.file(path).text(), path, file.replace('.svelte', ''));
}

const lit = async (tag: string, file: string) => {
  const find = await elementFinder(FIXTURES);
  return find(tag, join(FIXTURES, 'lit', file));
};

const summaries = (rows: ArgTypes): Record<string, unknown> =>
  Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, r.table?.type?.summary]));

type Snippets = { stories: Record<string, { snippet: string; warning?: string }> };

async function stories(path: string): Promise<{ code: string; want: Snippets['stories'] }> {
  const code = await Bun.file(join(FIXTURES, `${path}.stories.ts`)).text();
  const { stories: want } = (await readJson(join(FIXTURES, `${path}.stories.json`))) as Snippets;
  return { code, want };
}

describe('Svelte, beside Storybook 11.0.7', () => {
  test('arg types, descriptions and the API text', async () => {
    const want = await expected('svelte');
    expect(Object.keys(want)).toHaveLength(8);
    await Promise.all(
      Object.entries(want).map(async ([name, c]) => {
        const d = await svelte(c.file);
        compare(name, c, {
          description: d.description,
          argTypes: svelteArgTypes(d),
          apiDescription: svelteApiDescription(d),
        });
      }),
    );
  });

  test('what is kept as written, where Storybook prints the type its own way', async () => {
    const kitchen = summaries(svelteArgTypes(await svelte('Kitchen.svelte')));
    expect(kitchen).toMatchObject({
      config: '{ a: number; b?: string }',
      literalOrText: '"a" | number',
    });
    // Storybook: unknown
    expect(summaries(svelteArgTypes(await svelte('Generic.svelte')))).toMatchObject({ pick: 'T' });
    const api = svelteApiDescription(await svelte('Legacy.svelte'));
    expect(api).toContain('close: CustomEvent<string>; // on:close');
    expect(api).toContain('/** Opened. */');
  });

  test('a component with nothing to say has no docgen', async () => {
    const none = await svelte('None.svelte');
    expect(svelteInfo(none)).toBeUndefined();
    expect(svelteApiDescription(none)).toBeUndefined();
    expect(svelteInfo(await svelte('Plain.svelte'))?.displayName).toBe('Plain');
  });

  test.each(['Kitchen', 'Values'])('snippets of %s', async (name) => {
    const { code, want } = await stories(`svelte/${name}`);
    const actual = Object.fromEntries(
      Object.keys(want).map((story) => {
        const { snippet, warning } = svelteSnippet(code, story, 'Kitchen');
        return [story, warning === undefined ? { snippet } : { snippet, warning }];
      }),
    );
    expect(actual as unknown).toEqual(want);
    expect(svelteSnippet(code, 'Plain', undefined).warning).toContain('no component');
  });
});

describe('custom elements, beside Storybook 11.0.7', () => {
  test('arg types, descriptions and the API text', async () => {
    const want = await expected('lit');
    expect(Object.keys(want)).toEqual(['fx-kitchen', 'fx-statics', 'fx-vanilla']);
    await Promise.all(
      Object.entries(want).map(async ([tag, c]) => {
        const d = await lit(tag, c.file);
        if (d === undefined) throw new Error(`no ${tag}`);
        compare(tag, c, {
          description: d.description,
          argTypes: cemArgTypes(d),
          apiDescription: cemApiDescription(d),
        });
      }),
    );
  });

  test('`static properties` get the types of their `declare` fields; Storybook loses them', async () => {
    const d = await lit('fx-statics', 'statics.ts');
    const rows = d === undefined ? {} : cemArgTypes(d);
    expect(summaries(rows)).toMatchObject({
      label: 'string',
      tags: 'string[]',
      noAttr: '{ a: string }',
      bare: 'string',
    });
    expect(rows['label']?.description).toBe('The label.');
    expect(rows['noAttr']?.table?.category).toBe('properties');
    // internal state is no attribute
    expect(rows['hiddenOne']?.table?.category).toBe('properties');
  });

  test('a JavaScript element, typed by JSDoc; Storybook finds none', async () => {
    const d = await lit('fx-js', 'plainjs.js');
    expect(d?.description).toBe('JS element.');
    expect(cemApiDescription(d ?? { ...EMPTY })).toBe(
      [
        '## Attributes',
        '',
        '```',
        'export type FxJsAttributes = {',
        "  kind?: 'a' | 'b' = 'a';",
        '  /** The label. */',
        "  label?: string = 'x';",
        '  /** How big. */',
        '  size?: number = 1;',
        '}',
        '```',
        '',
        '## Events',
        '',
        '```',
        'export type FxJsEvents = {',
        '  /** Picked */',
        '  pick: Event;',
        '}',
        '```',
      ].join('\n'),
    );
  });

  test.each(['kitchen', 'render', 'layout'])('snippets of %s', async (name) => {
    const { code, want } = await stories(`lit/${name}`);
    const tag = storyTags(code).component;
    const d = await lit('fx-kitchen', 'kitchen.ts');
    const actual = Object.fromEntries(
      Object.keys(want).map((story) => {
        const { snippet, warning } = litSnippet(code, story, tag, d);
        return [story, warning === undefined ? { snippet } : { snippet, warning }];
      }),
    );
    expect(actual as unknown).toEqual(want);
  });
});

const EMPTY = {
  name: '',
  members: [],
  attributes: [],
  events: [],
  slots: [],
  cssProperties: [],
  cssParts: [],
  cssStates: [],
};

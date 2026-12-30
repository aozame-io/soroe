/** What docgen reads from the script of a Svelte component (src/compile/docgen/svelteSource.ts). */
import { describe, expect, test } from 'bun:test';

import { defaultText, inferred, resolved, typedef } from '../../src/compile/docgen/svelteSource';

describe('defaults', () => {
  test('literals are printed, functions are only named', () => {
    const script = "const SIZE = 'm';\nconst same = SIZE;\nfunction onPick() {}\nconst list = [1];";
    const shown = (raw: string): string | undefined => defaultText(raw, script);
    expect(['1', "'a'", 'true', '[1, 2]', 'undefined'].map(shown)).toEqual([
      '1',
      '"a"',
      'true',
      '[1, 2]',
      undefined,
    ]);
    expect(['onPick', '() => 1', 'async (a) => a'].map(shown)).toEqual([
      'function',
      'function',
      'function',
    ]);
    // a constant of the script, also through another one
    expect(['SIZE', 'same'].map(shown)).toEqual(['"m"', '"m"']);
    // a list behind a name, and a name from elsewhere, are not worth showing as they are
    expect(shown('list')).toBe(shown('imported'));
    expect(shown('list')).not.toBe('[1]');
  });

  test('constants that go round in circles end', () => {
    const script = 'const a = b;\nconst b = a;';
    expect(defaultText('a', script)).toBe(defaultText('unknown', script));
  });

  test('the type of a prop that has only a default', () => {
    const names = ["'a'", '-1', 'false', '() => 1', '[1]', '{ a: 1 }', 'other', undefined];
    expect(names.map((value) => inferred(value)?.name)).toEqual([
      'string',
      'number',
      'boolean',
      'Function',
      'any[]',
      'object',
      'any',
      'any',
    ]);
  });
});

describe('types', () => {
  test('a @typedef lists its props as tags or as a type', () => {
    const script = `
      /**
       * @typedef {Object} Tagged
       * @property {string} label - What it says
       * @property {number} [size=2]
       */
      /** @typedef {{ tone: string, wide?: boolean }} Inline */
      /** @typedef {Object} Empty */
    `;
    const tagged = typedef('Tagged', script);
    expect(tagged?.get('label')).toMatchObject({ required: true, description: 'What it says' });
    expect(tagged?.get('size')).toMatchObject({ required: false, defaultValue: { value: '2' } });
    const inline = typedef('Inline', script);
    expect([...(inline ?? [])].map(([name, prop]) => [name, prop.required])).toEqual([
      ['tone', true],
      ['wide', false],
    ]);
    expect(typedef('Missing', script)).toBeUndefined();
  });

  test('aliases in a union are looked up, and unions inside it are flattened', () => {
    const src = "type Tone = 'info' | Loud;\ntype Loud = 'warn' | 'error';\ntype Box = { a: 1 };";
    const ctx = { path: '/x/A.svelte', src, depth: 0 };
    const alias = (name: string): { name: string; raw: string } => ({ name, raw: name });
    const union = { name: 'union', value: [alias('Tone'), alias('Box'), alias('Unknown')] };
    const found = resolved(union, ctx);
    expect(found.value).toMatchObject([
      { raw: '"info"' },
      { raw: '"warn" | "error"' },
      { name: 'Box' },
      { name: 'Unknown' },
    ]);
  });
});

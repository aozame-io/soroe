/** What docgen reads from a custom element's class (src/compile/docgen/{classSource,classMembers,customElement}.ts). */
import { describe, expect, test } from 'bun:test';

import { blank, blankTemplates, closing } from '../../src/compile/docgen/blank';
import { cemApiDescription } from '../../src/compile/docgen/cemApi';
import { elementDeclaration, registeredTags } from '../../src/compile/docgen/customElement';
import { cemArgTypes } from '../../src/shared/docgen/cemArgTypes';
import type { ArgTypes } from '../../src/shared/types';

/** The declaration of the only element in `src`. */
function read(src: string): NonNullable<ReturnType<typeof elementDeclaration>> {
  const ctx = { path: '/x/el.ts', src, depth: 0 };
  const [[tag, name] = ['', '']] = [...registeredTags(ctx)];
  const d = elementDeclaration(tag, name, ctx);
  if (d === undefined) throw new Error('no element');
  return d;
}

const types = (rows: ArgTypes): Record<string, unknown> =>
  Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, r.table?.type?.summary]));

describe('reading a class', () => {
  test('types: written, from JSDoc, from the initializer, from the `type` option', () => {
    const rows = cemArgTypes(
      read(`
        class A extends HTMLElement {
          @property({ type: Object }) opts;
          @property({ type: String }) raw;
          @property({ type: Array }) many = [];
          @property() when = new Date();
          @property() on = !0;
          @property() cast = null as string | null;
          @property() obj = { a: 1 };
          /** @type {'x' | 'y'} */
          @property() pick = 'x';
          @property() fn: (a: string) => void;
          @property() list: ('a' | 'b')[] = [];
          @property() both: string | (() => void);
          @property() mix: 'a' | number;
          @property() flagOrNumber: boolean | number;
          @property() arr: ReadonlyArray<number>;
        }
        customElements.define('x-a', A);
      `),
    );
    expect(types(rows)).toMatchObject({
      raw: 'string',
      when: 'Date',
      on: 'boolean',
      cast: 'string | null',
      pick: "'x' | 'y'",
      fn: '(a: string) => void',
    });
    const kinds = Object.fromEntries(
      Object.entries(rows).map(([k, r]) => [k, typeof r.type === 'object' ? r.type.name : r.type]),
    );
    expect(kinds).toMatchObject({
      opts: 'object',
      many: 'array',
      when: 'date',
      obj: 'object',
      pick: 'enum',
      fn: 'function',
      list: 'array',
      both: 'string',
      mix: 'other',
      flagOrNumber: 'other',
      arr: 'array',
    });
    expect(rows['list']).toMatchObject({ control: { type: 'multi-select' }, options: ['a', 'b'] });
    // a default that is code is not shown
    expect(rows['when']?.table?.defaultValue).toEqual({});
  });

  test('types in parentheses, and unions of a literal with a wider type', () => {
    const rows = cemArgTypes(
      read(`
        class A extends HTMLElement {
          @property() size: ('s' | 'm') | ('l' | undefined);
          @property() open: 'auto' | string;
          @property() handler: Function;
          @property() maybe: ((a: string) => void) | undefined;
          @property() make: new () => Date;
          @property() either: (a: 'x' | 'y') => 1 | 2;
          @property() mode: 'off' | (() => void);
          @property() grid: (1 | 2)[];
        }
        customElements.define('x-u', A);
      `),
    );
    const kinds = Object.entries(rows).map(([k, { type, control, options }]) => {
      const name = typeof type === 'object' ? type.name : type;
      return [k, [name, ...(control === undefined ? [] : [control, options])]];
    });
    expect(Object.fromEntries(kinds)).toEqual({
      size: ['enum'],
      open: ['string'],
      handler: ['function'],
      maybe: ['function'],
      make: ['function'],
      either: ['function'],
      mode: ['other', false, undefined],
      grid: ['array', { type: 'multi-select' }, [1, 2]],
    });
    expect(rows['size']?.type).toEqual({ name: 'enum', value: ['s', 'm', 'l'] });
  });

  test('members that look odd: overloads, static blocks, computed names, regular expressions', () => {
    const d = read(`
      const Sheet = {};
      @customElement('x-odd') class Odd extends HTMLElement {
        static { init({ a: '}' }); }
        static styles = [Sheet];
        [Symbol.iterator]() { return null }
        #hidden = 1;
        'quoted-name' = 2;
        find(a: string): string;
        find(a: number): number;
        find(a: unknown) { return /[}'"]/.test(String(a)) ? 1 / 2 : 0 }
        async load<T extends { id: string }>({ a, b }: { a: 1, b: 2 }, [c] = []) { }
        *walk() {}
        arrow = (x) => {
          return x
        }
        after = 'here'
      }
    `);
    expect(d.members.map((m) => m.name)).toEqual([
      '#hidden',
      'after',
      'arrow',
      'find',
      'load',
      'quoted-name',
      'walk',
    ]);
    const rows = cemArgTypes(d);
    expect(rows['#hidden']).toBeUndefined();
    expect(types(rows)['find-method']).toBe('(a: string) => string');
    expect(types(rows)['load-method']).toBe(
      '({ a, b }: { a: 1, b: 2 }, [c]: array = []) => Promise<void>',
    );
    expect(cemApiDescription(d)).toContain("'quoted-name'?: number = 2;");
  });

  test('events: dispatched ones, not the ones in comments; `@fires` describes them', () => {
    const d = read(
      `
      /**
       * @fires {CustomEvent<number>} picked - A choice
       * @fires
       * @deprecated
       * @cssprop {<color>} [--tint=blue] - Tint
       * @cssprop {<number>} --n
       * @attr {string} extra - Only an attribute
       */
      export default class extends HTMLElement {
        go() {
          // this.dispatchEvent(new Event('old'))
          this.dispatchEvent(new InputEvent('typed'));
          this.dispatchEvent(new Event('picked'));
        }
      }
      customElements.define('x-e', X);
    `.replace('export default class', 'class X'),
    );
    expect(d.deprecated).toBe(true);
    const rows = cemArgTypes(d);
    expect(types(rows)).toMatchObject({
      'picked-event': 'CustomEvent<number>',
      'typed-event': 'InputEvent',
    });
    expect(Object.keys(rows)).not.toContain('old-event');
    expect(rows['--tint']).toMatchObject({
      control: { type: 'color' },
      table: { defaultValue: { summary: 'blue' } },
    });
    expect(rows['--n']?.type).toEqual({ name: 'number' });
    expect(rows['extra']?.description).toBe('Only an attribute');
  });

  test('a class expression, a default export and a class that is not there', () => {
    const at = (src: string, name: string) =>
      elementDeclaration('x-y', name, { path: '/x/y.ts', src, depth: 0 });
    expect(at('export const Y = class extends HTMLElement { a = 1 };', 'Y')?.members).toHaveLength(
      1,
    );
    expect(at('class Z { b = 1 }\nexport default Z;', 'default')?.members).toHaveLength(1);
    expect(at('export default class { c = 1 }', 'default')?.members).toHaveLength(1);
    expect(at('export const n = 1;', 'Y')).toBeUndefined();
    expect(at('const Y = 1;', 'Y')).toBeUndefined();
  });

  test('blanked text keeps offsets, and the code inside templates when asked', () => {
    // oxlint-disable-next-line no-template-curly-in-string -- 読ませるソースの文字列
    const src = 'a("}") + `x${b(`${c}`)}y` / 2 // d\n+ /[/}]/g';
    const { code, comments } = blank(src);
    expect(code).toHaveLength(src.length);
    expect(code).not.toMatch(/[bcd}]/u);
    expect(comments).toHaveLength(1);
    const kept = blankTemplates(src);
    expect(kept).toHaveLength(src.length);
    expect(kept.indexOf('c}')).toBe(src.indexOf('c}'));
    expect(kept).not.toContain('y');
    expect(closing('(a[0])', 0)).toBe(5);
    expect(closing('(', 0)).toBe(1);
  });
});

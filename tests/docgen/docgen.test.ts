/**
 * Docgen read from source text (src/compile/docgen/): the component shapes JSX files use, the TypeScript
 * type forms props are written in, Vue `<script setup>` macros, and parity with what Storybook
 * 11.0.7's docgen reports for the shop-admin React catalog (tests/fixtures/storybook-docgen).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { docComment, jsDoc } from '../../src/compile/docgen/jsDoc';
import { componentDocs, destructuredDefaults } from '../../src/compile/docgen/react';
import { propsOfType, type DocgenProp } from '../../src/compile/docgen/types';
import { vueDocgen } from '../../src/compile/docgen/vue';
import { describeType, isArrow, splitTop, stripComments } from '../../src/shared/docgen/source';
import { readJson } from '../support/helpers';

const docsOf = (src: string, path = '/x/C.tsx') =>
  Object.fromEntries(componentDocs(src, path).map((d) => [d.name, d]));
const propsOf = (src: string, name: string): Record<string, DocgenProp> =>
  docsOf(src)[name]?.info.props ?? {};

describe('describeType', () => {
  test('primitives, literal unions and booleans', () => {
    expect(describeType('string')).toEqual({ name: 'string' });
    expect(describeType("'a' | 'b' | undefined")).toEqual({
      name: 'enum',
      raw: '"a" | "b"',
      value: [{ value: '"a"' }, { value: '"b"' }],
    });
    expect(describeType('1')).toEqual({ name: 'enum', raw: '1', value: [{ value: '1' }] });
    expect(describeType('true | false')).toEqual({ name: 'boolean', raw: 'true | false' });
    expect(describeType('true')).toEqual({ name: 'boolean', raw: 'true' });
  });

  test('unions, functions, arrays and objects', () => {
    expect(describeType('string | number')).toMatchObject({
      name: 'union',
      value: [{ name: 'string' }, { name: 'number' }],
    });
    expect(describeType('(id: string) => void')).toEqual({
      name: '(id: string) => void',
      raw: '(id: string) => void',
    });
    expect(describeType('((id: string) => void)').name).toBe('(id: string) => void');
    expect(describeType('Item[]').name).toBe('Item[]');
    expect(describeType('Array<Item>').name).toBe('Array<Item>');
    expect(describeType('{ a: 1 }').name).toBe('object');
    expect(describeType('Record<string, number>').name).toBe('object');
    expect(describeType('Product')).toEqual({ name: 'Product', raw: 'Product' });
  });

  test('source helpers', () => {
    expect(isArrow('<T>(a: T) => T')).toBe(true);
    expect(isArrow('(string)')).toBe(false);
    expect(splitTop('A | (B | C) | D<E | F>', '|')).toEqual(['A', '(B | C)', 'D<E | F>']);
    expect(stripComments('a /* b */ c // d\ne')).toBe('a  c \ne');
    const src = '/** The button. */\nexport function Button() {}';
    expect(docComment(src, src.indexOf('export'))).toBe('The button.');
    expect(destructuredDefaults("a, b = 'x', c: d = 1, ...rest")).toEqual(
      new Map([
        ['b', "'x'"],
        ['c', '1'],
      ]),
    );
  });
});

describe('componentDocs', () => {
  test('function, arrow, FC, memo and forwardRef components', () => {
    const src = `
type P = { /** Shown text */ label: string; size?: 'sm' | 'lg' };
/** A plain function. */
export function A({ label, size = 'sm' }: P) { return null; }
export const B = ({ label }: P) => null;
export const C: React.FC<P> = (props) => null;
export const D = memo(function D(props: P) { return null; });
export const E = forwardRef<HTMLButtonElement, P>((props, ref) => null);
const F = (props: { n?: number }) => null;
export default F;
const theme = (a: number) => a;
const Store = create(a, b);
`;
    const docs = docsOf(src);
    expect(Object.keys(docs).toSorted()).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
    expect(docs['A']?.info.description).toBe('A plain function.');
    expect(docs['A']?.info.props['label']).toEqual({
      required: true,
      description: 'Shown text',
      type: { name: 'string' },
    });
    expect(docs['A']?.info.props['size']?.defaultValue).toEqual({ value: "'sm'" });
    ['B', 'C', 'D', 'E'].forEach((name) => {
      expect(Object.keys(docs[name]?.info.props ?? {})).toEqual(['label', 'size']);
    });
    expect(docs['F']?.exported).toBe('default');
    expect(docs['A']?.exported).toBe('A');
  });

  test('interfaces, extends, intersections and utility types', () => {
    const src = `
interface Base { id: string; /** Hidden? */ hidden?: boolean }
interface Props extends Base, Pick<Extra, 'tone'> { title: string; onPick(id: string): void }
type Extra = { tone?: 'a' | 'b'; other: number };
type Status = 'ok' | 'bad';
export function A(props: Props & { status: Status }) { return null; }
export function B(props: Partial<Omit<Props, 'id'>>) { return null; }
export function C(props: Required<Pick<Base, 'hidden'>>) { return null; }
export function D(props: Readonly<PropsWithChildren<{ x: number }>>) { return null; }
export function E(props: Foo.Bar) { return null; }
`;
    expect(Object.keys(propsOf(src, 'A'))).toEqual([
      'id',
      'hidden',
      'tone',
      'title',
      'onPick',
      'status',
    ]);
    expect(propsOf(src, 'A')['onPick']?.type.name).toBe('Function');
    expect(propsOf(src, 'A')['status']?.type).toMatchObject({ name: 'enum', raw: '"ok" | "bad"' });
    expect(propsOf(src, 'B')['title']?.required).toBe(false);
    expect(propsOf(src, 'B')['id']).toBeUndefined();
    expect(propsOf(src, 'C')['hidden']?.required).toBe(true);
    expect(Object.keys(propsOf(src, 'D'))).toEqual(['x', 'children']);
    expect(propsOf(src, 'E')).toEqual({});
  });

  test('members keep their doc comments beside another type', () => {
    const src = `
/** Not this one */
type Props = /* native */ ComponentProps<'input'> & {
  /** Marks a value, \`a & b\`. */
  invalid?: boolean;
};
export function A({ invalid = false, ...rest }: Props) { return null; }
export function B(props: { /** Left | right */ a: 1 } | { /** Other */ a: 2 }) { return null; }`;
    expect(propsOf(src, 'A')).toMatchObject({
      invalid: { description: 'Marks a value, `a & b`.', defaultValue: { value: 'false' } },
    });
    expect(propsOf(src, 'B')['a']?.description).toBe('Left | right');
  });

  test('a props type whose parameters have defaults', () => {
    const src = `
export type TagsProps<Id extends string = string> = { items: readonly Id[]; onRemove?: (id: Id) => void };
export function Tags<Id extends string>({ items }: TagsProps<Id>) { return null; }
type ListProps<T extends Map<string, () => void> = Map<string, () => void>> = { of: T };
export function List({ of }: ListProps) { return null; }
`;
    expect(Object.keys(propsOf(src, 'Tags'))).toEqual(['items', 'onRemove']);
    expect(Object.keys(propsOf(src, 'List'))).toEqual(['of']);
  });

  describe('types imported from other files', () => {
    let dir = '';
    beforeAll(async () => {
      dir = await mkdtemp(join(tmpdir(), 'soroe-docgen-'));
      await writeFile(
        join(dir, 'types.ts'),
        "export type Kind = 'x' | 'y';\nexport interface Shared { kind: Kind }\n",
      );
      await writeFile(join(dir, 'index.ts'), "export * from './types';\n");
    });
    afterAll(() => rm(dir, { recursive: true, force: true }));

    test('follows named imports, re-exports and aliases', () => {
      const src = `import type { Shared as S } from './types';
import { Kind } from './index';
export function A(props: S & { also: Kind }) { return null; }`;
      const [doc] = componentDocs(src, join(dir, 'A.tsx'));
      expect(doc?.info.props['kind']?.type).toMatchObject({ name: 'enum', raw: '"x" | "y"' });
      expect(doc?.info.props['also']?.type).toMatchObject({ name: 'enum' });
      expect(
        propsOfType('Missing', "import { Missing } from './nope';", join(dir, 'A.tsx')),
      ).toEqual({});
    });
  });
});

describe('vueDocgen', () => {
  test('defineProps with withDefaults, and typed emits', () => {
    const info = vueDocgen(
      `withDefaults(defineProps<{ label: string; size?: 'sm' | 'lg' }>(), { size: 'sm' });
const emit = defineEmits<{ click: []; 'update:value': [v: string] }>();`,
      '/x/B.vue',
      'B',
    );
    expect(info?.props['size']).toMatchObject({ required: false, defaultValue: { value: "'sm'" } });
    expect(info?.props['label']?.required).toBe(true);
    expect(Object.keys(info?.events ?? {})).toEqual(['click', 'update:value']);
  });

  test('destructured defaults, call-signature and array emits', () => {
    const info = vueDocgen(
      `const { n = 3 } = defineProps<{ n?: number }>();
defineEmits<{ (e: 'save', id: string): void; (e: 'close'): void }>();`,
      '/x/B.vue',
      'B',
    );
    expect(info?.props['n']?.defaultValue).toEqual({ value: '3' });
    expect(Object.keys(info?.events ?? {})).toEqual(['save', 'close']);
    expect(Object.keys(vueDocgen('defineEmits([\'a\', "b"])', '/x', 'B')?.events ?? {})).toEqual([
      'a',
      'b',
    ]);
    expect(vueDocgen('const x = 1;', '/x', 'B')).toBeUndefined();
  });
});

type Expected = Record<
  string,
  {
    file: string;
    props: Record<string, { required: boolean; type: string; values?: string[]; default?: string }>;
  }
>;

/** Our docgen in the fixture's terms (Storybook's react docgen output for the same files). */
function summary(prop: DocgenProp): {
  required: boolean;
  type: string;
  values?: string[];
  default?: string;
} {
  const { type } = prop;
  const values = Array.isArray(type.value)
    ? type.value.map((v) => ('value' in v && typeof v.value === 'string' ? v.value : ''))
    : undefined;
  return {
    required: prop.required,
    type: type.name === 'Function' || isArrow(type.name) ? 'func' : type.name,
    ...(type.name === 'enum' && values !== undefined ? { values } : {}),
    ...(prop.defaultValue === undefined ? {} : { default: prop.defaultValue.value }),
  };
}

describe('parity with Storybook 11.0.7', () => {
  test('the shop-admin React components get the props, types, enums and defaults Storybook reports', async () => {
    const expected = (await readJson(
      resolve(import.meta.dir, '../fixtures/storybook-docgen/react.json'),
    )) as Expected;
    const root = resolve(import.meta.dir, '../../examples/apps/react');
    const sources = new Map(
      await Promise.all(
        Object.values(expected).map(
          async ({ file }) => [file, await Bun.file(join(root, file)).text()] as const,
        ),
      ),
    );
    Object.entries(expected).forEach(([name, { file, props }]) => {
      const doc = componentDocs(sources.get(file) ?? '', join(root, file)).find(
        (d) => d.name === name,
      );
      const actual = Object.fromEntries(
        Object.entries(doc?.info.props ?? {}).map(([k, p]) => [k, summary(p)]),
      );
      expect({ name, props: actual }).toEqual({ name, props });
    });
  });
  test('JSDoc: descriptions stop at the first tag, and `@default` gives the default, as Storybook reads them', async () => {
    const dir = resolve(import.meta.dir, '../fixtures/storybook-docgen/jsdoc');
    const expected = (await readJson(join(dir, 'expected.json'))) as {
      description: string;
      props: Record<string, { description: string; default?: string }>;
    };
    const path = join(dir, 'Tagged.tsx');
    const [doc] = componentDocs(await Bun.file(path).text(), path);
    expect(doc?.info.description).toBe(expected.description);
    const actual = Object.fromEntries(
      Object.entries(doc?.info.props ?? {}).map(([k, p]) => [
        k,
        {
          description: p.description,
          ...(p.defaultValue === undefined ? {} : { default: p.defaultValue.value }),
        },
      ]),
    );
    expect(actual).toEqual(expected.props);
  });
});

test('jsDoc keeps multi-line tags out of the description and collects them', () => {
  const src =
    '/**\n * Text.\n * @deprecated Use x\n *   instead.\n * @param a first\n * @param b second\n */\nX';
  expect(jsDoc(src, src.length - 1)).toEqual({
    description: 'Text.',
    tags: { deprecated: ['Use x\n  instead.'], param: ['a first', 'b second'] },
  });
  expect(jsDoc('x', 1)).toEqual({ description: '', tags: {} });
});

/** Docgen: props whose type is made from a constant (`(typeof SIZES)[number]`) get its values as choices. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { angularInfo } from '../../src/compile/angular/docgen';
import { angularClasses } from '../../src/compile/angular/jit';
import { elementDeclaration } from '../../src/compile/docgen/customElement';
import { componentDocs } from '../../src/compile/docgen/react';
import { svelteDocgen } from '../../src/compile/docgen/svelte';
import { svelteArgTypes } from '../../src/compile/docgen/svelteInfo';
import { vueDocgen } from '../../src/compile/docgen/vue';
import { sbType } from '../../src/shared/docgen/argTypes';
import { cemArgTypes } from '../../src/shared/docgen/cemArgTypes';
import type { ArgTypes } from '../../src/shared/types';

const dir = await mkdtemp(join(tmpdir(), 'soroe-const-values-'));
await Bun.write(
  join(dir, 'statuses.ts'),
  [
    `import { MORE } from './more';`,
    `export const STATUSES = [`,
    `  // the first, one`,
    `  'todo',`,
    `  "in-progress", /* 'no' */`,
    `  ...MORE,`,
    `] as const satisfies readonly string[];`,
    `export type Status = (typeof STATUSES)[number];`,
  ].join('\n'),
);
await Bun.write(join(dir, 'more.ts'), `export const MORE = ['done', 'todo'] as const;\n`);
await Bun.write(join(dir, 'index.ts'), `export * from './statuses';\n`);
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

const path = join(dir, 'Badge.tsx');
const STATUS = ['todo', 'in-progress', 'done'];

/** The choices of a prop typed `type` in a file that starts with `head`, or the kind of its type. */
function choices(type: string, head = ''): unknown {
  const src = `${head}\ntype Props = { it?: ${type} };\nexport const Badge = (p: Props) => null;\n`;
  const prop = componentDocs(src, path)[0]?.info.props['it'];
  if (prop === undefined) throw new Error('no prop');
  const read = sbType(prop.type);
  return read.name === 'enum' ? read.value : read.name;
}

describe('a list', () => {
  const sizes = `const SIZES = ['s', 'm'] as const;`;

  test('in the same file, with and without a name for the type', () => {
    expect(choices('(typeof SIZES)[number]', sizes)).toEqual(['s', 'm']);
    expect(choices('typeof SIZES[number]', sizes)).toEqual(['s', 'm']);
    expect(choices('Size', `${sizes}\ntype Size = (typeof SIZES)[number];`)).toEqual(['s', 'm']);
    expect(choices('(typeof N)[number]', 'export const N = [1, -2] as const;')).toEqual([1, -2]);
  });

  test('imported, or behind an imported type (the list is looked up from the file of the type)', () => {
    const list = `import { STATUSES as ALL } from './statuses';`;
    expect(choices('(typeof ALL)[number]', list)).toEqual(STATUS);
    expect(choices('Status', `import type { Status } from './statuses';`)).toEqual(STATUS);
    expect(choices('Status', `import { type Status } from '.';`)).toEqual(STATUS);
  });

  test('next to other parts of a union', () => {
    expect(choices("(typeof SIZES)[number] | 'full' | undefined", sizes)).toEqual([
      's',
      'm',
      'full',
    ]);
    expect(choices('null | (typeof SIZES)[number]', sizes)).toEqual([null, 's', 'm']);
  });

  test('as a declaration file writes it', () => {
    const list = 'export declare const SIZES: readonly ["s", "m"];';
    expect(choices('(typeof SIZES)[number]', list)).toEqual(['s', 'm']);
  });

  test('no choices when the values are not fixed, or not all can be read', () => {
    const type = '(typeof SIZES)[number]';
    expect(choices(type, `const SIZES = ['s', 'm'];`)).toBe('other');
    expect(choices(type, `const SIZES: Size[] = ['s', 'm'];`)).toBe('other');
    expect(choices(type, `const SIZES = ['s', other] as const;`)).toBe('other');
    expect(choices(type, `const SIZES = ['s', ...GONE] as const;`)).toBe('other');
    expect(choices(type, `const SIZES = ['s', ...SIZES] as const;`)).toBe('other');
    expect(choices(type, 'const SIZES = [] as const;')).toBe('other');
    expect(choices(type)).toBe('other');
    // an array of them is still an array
    expect(choices('(typeof SIZES)[number][]', sizes)).toBe('array');
  });
});

describe('an object', () => {
  const tones = `const Tone = {
    Info: 'blue', // 'no'
    'very-bad': 'red',
    3: 'green',
  } as const;`;

  test('its keys, and its values', () => {
    expect(choices('keyof typeof Tone', tones)).toEqual(['Info', 'very-bad', 3]);
    expect(choices('(typeof Tone)[keyof typeof Tone]', tones)).toEqual(['blue', 'red', 'green']);
    const named = `${tones}\ntype Tone = (typeof Tone)[keyof typeof Tone];`;
    expect(choices('Tone', named)).toEqual(['blue', 'red', 'green']);
  });

  test('keys need no `as const`, and are read past any value and through a spread', () => {
    const icons = `const base = { up: 1 };
      const icons = { ...base, home: <Home a={1} />, draw(a, b) {}, short, mix: a +
        b, async go() {} };`;
    expect(choices('keyof typeof icons', icons)).toEqual([
      'up',
      'home',
      'draw',
      'short',
      'mix',
      'go',
    ]);
  });

  test('no choices when a key or a value can not be read', () => {
    expect(choices('keyof typeof a', 'const a = { [x]: 1, b: 2 };')).toBe('other');
    expect(choices('keyof typeof a', 'const a: Record<string, number> = { b: 2 };')).toBe('other');
    const values = '(typeof a)[keyof typeof a]';
    expect(choices(values, `const a = { b: 'x' };`)).toBe('other');
    expect(choices(values, `const a = { b: x() } as const;`)).toBe('other');
    expect(choices(values, `const o = {} as const;\nconst a = { ...o, b: 1 } as const;`)).toBe(
      'other',
    );
    const two = `const a = { b: 'x', c: 'y' } as const;\nconst d = { b: 1 } as const;`;
    expect(choices('(typeof a)[keyof typeof d]', two)).toBe('other');
  });
});

describe('the other frameworks', () => {
  const head = `import { STATUSES, type Status } from './statuses';`;
  const list = '(typeof STATUSES)[number]';
  const valuesIn = (rows: ArgTypes | undefined, name: string): unknown => {
    const type = rows?.[name]?.type;
    return typeof type === 'object' ? Reflect.get(type, 'value') : type;
  };

  test('Vue: defineProps and defineModel', () => {
    const src = `${head}\ndefineProps<{ a: ${list}; b: Status }>();\nconst c = defineModel<${list}>('c');\nconst d = defineModel<Status>('d');`;
    const props = vueDocgen(src, join(dir, 'Badge.vue'), 'Badge')?.props ?? {};
    const read = Object.values(props).map((p) => sbType(p.type).value);
    expect(read).toEqual([STATUS, STATUS, STATUS, STATUS]);
  });

  test('Svelte: $props and export let', () => {
    const rows = (script: string): ArgTypes =>
      svelteArgTypes(
        svelteDocgen(
          `<script lang="ts">\n${head}\n${script}\n</script>`,
          join(dir, 'Badge.svelte'),
          'Badge',
        ),
      );
    const runes = rows(`let { a, b }: { a: ${list}; b: Status | null } = $props();`);
    const legacy = rows(`export let a: ${list};\nexport let b: Status;`);
    expect([runes, legacy].map((r) => [r['a']?.options, r['b']?.options])).toEqual([
      [STATUS, STATUS],
      [STATUS, STATUS],
    ]);
  });

  test('custom elements', () => {
    const src = `${head}\nclass X extends HTMLElement {\n  @property() a: ${list};\n  @property() b: Status;\n}`;
    const found = elementDeclaration('x-el', 'X', { path: join(dir, 'x.ts'), src, depth: 0 });
    if (found === undefined) throw new Error('no element');
    const rows = cemArgTypes(found);
    expect(['a', 'b'].map((name) => valuesIn(rows, name))).toEqual([STATUS, STATUS]);
  });

  test('Angular: @Input and input()', () => {
    const src = `${head}\n@Component({ selector: 'x', template: '' })\nexport class X {\n  @Input() a: ${list};\n  b = input<${list}>('todo');\n  @Input() c: Status;\n}\n`;
    const [cls] = angularClasses(src);
    if (cls === undefined) throw new Error('no class');
    const rows = angularInfo(cls, { path: join(dir, 'x.ts'), src, depth: 0 })?.argTypes;
    expect(['a', 'b', 'c'].map((name) => valuesIn(rows, name))).toEqual([STATUS, STATUS, STATUS]);
  });
});

/** Editing modules by their syntax tree (src/compile/plugins/ast.ts, edits.ts) and the stubs of server-only modules. */
import { describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- プロジェクトの Vite を、モジュールの形のまま渡す
import * as realVite from 'vite';

import {
  child,
  exportsOf,
  isNode,
  nameOf,
  nodes,
  parseModule,
  references,
  removeDeadCode,
  walk,
} from '../../../src/compile/plugins/ast';
import { Edits, listItem } from '../../../src/compile/plugins/edits';

const vite: Record<string, unknown> = { ...realVite };

async function parse(code: string, id = '/app/a.tsx') {
  const parsed = await parseModule(vite, code, id);
  if (parsed === undefined) throw new Error('does not parse');
  return parsed;
}

// oxlint-disable-next-line typescript/no-deprecated -- Vite 8.3 までは、これで読む
const { parseAst } = realVite;

async function typeOf(code: string, id: string): Promise<string> {
  const { moduleType } = await parse(code, id);
  return moduleType;
}

describe('parseModule', () => {
  test('TypeScript and JSX are read as they are; JSX in a .js file too', async () => {
    const ts = await parse('export const a: number = 1;', '/app/a.ts?v=1');
    expect(ts).toMatchObject({ code: 'export const a: number = 1;', moduleType: 'ts' });
    expect(ts.program.type).toBe('Program');
    expect(await typeOf('export const a = <p/>;', '/app/a.js')).toBe('jsx');
    expect(await typeOf('export const a = 1;', '/app/a.mts')).toBe('ts');
    expect(await typeOf('export const a = 1;', '/app/a')).toBe('jsx');
  });

  test('Vite 8 before 8.4 reads every language with parseAst; positions count as JavaScript does', async () => {
    const code = "const s = '日本語😀'; export const a: number = 1;";
    const read = async (one: Record<string, unknown>): Promise<unknown[]> => {
      const parsed = await parseModule(one, code, '/app/a.ts');
      const [, second] = nodes(parsed?.program, 'body');
      const broken = await parseModule(one, 'export const = ;', '/app/a.ts');
      return [code.slice(second?.start, second?.end), parsed?.moduleType, broken];
    };
    const expected = ['export const a: number = 1;', 'ts', undefined];
    expect(await read(vite)).toEqual(expected);
    expect(await read({ parseAst, rolldownVersion: '1.0.0' })).toEqual(expected);
  });

  test('code that does not parse gives nothing', async () => {
    expect(await parseModule(vite, 'export const = ;', '/app/a.ts')).toBeUndefined();
    expect(await parseModule({}, 'export const a = 1;', '/app/a.ts')).toBeUndefined();
    expect(await parseModule({ parseAst: () => 'no tree' }, 'let a;', '/app/a.js')).toBeUndefined();
  });

  test('a Vite that parses JavaScript only gets the module compiled first', async () => {
    const seen: unknown[] = [];
    const old = {
      parseAst: (code: string, options: { lang: string }) => {
        if (/: number/u.test(code)) throw new Error('TypeScript');
        return parseAst(code, options as never);
      },
      transformWithEsbuild: async (code: string, file: string, options: unknown) => {
        seen.push(file, options);
        return { code: code.replace(': number', '') };
      },
    };
    const parsed = await parseModule(old, 'export const a: number = 1;', '/app/a.ts');
    expect(parsed).toMatchObject({ code: 'export const a = 1;', moduleType: 'js' });
    expect(seen).toEqual(['module.ts', { sourcemap: false, jsx: 'automatic' }]);
    // Plain JavaScript needs no compiling, even there
    expect(await parseModule(old, 'let a = <p/>;', '/app/a.js')).toMatchObject({
      moduleType: 'jsx',
    });
    expect(seen).toHaveLength(2);
    // What the compiler refuses, or answers without code
    const failing = {
      ...old,
      transformWithEsbuild: async () => {
        throw new Error('no');
      },
    };
    expect(await parseModule(failing, 'let a: number;', '/app/a.ts')).toBeUndefined();
    const empty = { ...old, transformWithEsbuild: async () => 'text' };
    expect(await parseModule(empty, 'let a: number;', '/app/a.ts')).toBeUndefined();
    expect(
      await parseModule({ parseAst: old.parseAst }, 'let a: number;', '/a.ts'),
    ).toBeUndefined();
  });
});

describe('reading the tree', () => {
  test('nodes, child, nameOf, walk', async () => {
    const { program } = await parse("import a from 'x'; const b = { c: 1 };");
    const [first, second] = nodes(program, 'body');
    expect(first?.type).toBe('ImportDeclaration');
    expect(nameOf(child(first, 'source'))).toBe('x');
    expect(nameOf(child(child(second, 'declarations'), 'id'))).toBe('b');
    expect(nodes(undefined, 'body')).toEqual([]);
    expect(nodes(program, 'nothing')).toEqual([]);
    expect(child(program, 'nothing')).toBeUndefined();
    expect(nameOf(undefined)).toBeUndefined();
    expect(isNode(null)).toBe(false);
    expect(isNode({ type: 'X', start: 0, end: 1 })).toBe(true);
    const all: string[] = [];
    walk(program, (node) => {
      all.push(node.type);
      // Not entered
      return node.type !== 'VariableDeclaration';
    });
    expect(all).toContain('ImportDefaultSpecifier');
    expect(all).toContain('VariableDeclaration');
    expect(all).not.toContain('ObjectExpression');
  });

  test('references: reads of a binding, not names of properties, imports or attributes', async () => {
    const { program } = await parse(`
      import { a as b, c } from 'x';
      const o = { c, d: b, [c]: 1, e() {} };
      o.c; o[d]; <Tag.c d={b} />;
      class K { d = 1; [c]() {} }
      export { o as d };
    `);
    const found = references(program);
    expect(found.has('a')).toBe(false);
    expect(found.get('b')).toHaveLength(2);
    // the shorthand, the two computed keys
    expect(found.get('c')).toHaveLength(3);
    // only `o[d]`
    expect(found.get('d')).toHaveLength(1);
    expect(found.has('e')).toBe(false);
    expect(found.get('Tag')).toHaveLength(1);
    // the object, `o.c`, `o[d]`, the export
    expect(found.get('o')).toHaveLength(4);
  });

  test('exportsOf: values only', async () => {
    const { program } = await parse(
      `export const a = 1, b = 2; export function c() {} export class D {}
       export type T = 1; export interface I {} const e = 1; type U = 2;
       export { e, e as f, type U, e as default }; export type { T as V }; export * from './x';`,
      '/app/a.ts',
    );
    expect(exportsOf(program)).toEqual({ named: ['a', 'b', 'c', 'D', 'e', 'f'], hasDefault: true });
    const other = await parse('export default function () {}; export const [x] = [1];');
    expect(exportsOf(other.program)).toEqual({ named: [], hasDefault: true });
    const none = await parse('const a = 1;');
    expect(exportsOf(none.program)).toEqual({
      named: [],
      hasDefault: false,
    });
  });
});

describe('Edits', () => {
  test('replace, remove, insert, append; an edit inside a removed part goes with it', () => {
    const edits = new Edits('const a = 1; const b = 2;');
    expect(edits.changed).toBe(false);
    expect(edits.toString()).toBe('const a = 1; const b = 2;');
    edits.remove({ start: 3, end: 3 });
    expect(edits.changed).toBe(false);
    edits.replace({ start: 10, end: 11 }, '10');
    edits.insert(6, 'aa');
    edits.remove({ start: 13, end: 25 });
    edits.replace({ start: 23, end: 24 }, '20');
    expect(edits.source({ start: 6, end: 7 })).toBe('a');
    expect(edits.isGone({ start: 19, end: 20 })).toBe(true);
    expect(edits.isGone({ start: 6, end: 7 })).toBe(false);
    expect(edits.toString()).toBe('const aaa = 10; ');
    edits.append("import x from 'x';");
    expect(edits.toString()).toBe("const aaa = 10; \n;import x from 'x';\n");
    const added = new Edits('a');
    added.append('b;');
    expect(added.changed).toBe(true);
  });

  test('listItem: an item with its comma', async () => {
    const code = 'const a = 1, b = 2, c = 3;';
    const { program } = await parse(code);
    const all = nodes(child(program, 'body'), 'declarations');
    const cut = (index: number): string => {
      const span = listItem(all, all[index] ?? program);
      return code.slice(0, span.start) + code.slice(span.end);
    };
    expect(cut(0)).toBe('const b = 2, c = 3;');
    expect(cut(1)).toBe('const a = 1, c = 3;');
    expect(cut(2)).toBe('const a = 1, b = 2;');
    const single = await parse('const z = 1;');
    const [only] = nodes(child(single.program, 'body'), 'declarations');
    expect(listItem([only ?? program], only ?? program)).toBe(only ?? program);
  });
});

describe('removeDeadCode', () => {
  async function after(code: string, gone: string): Promise<string> {
    const { program } = await parse(code, '/app/a.ts');
    const edits = new Edits(code);
    const at = code.indexOf(gone);
    edits.remove({ start: at, end: at + gone.length });
    removeDeadCode(program, edits);
    return edits
      .toString()
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '')
      .join('\n');
  }

  test('what only the removed code read goes, one after the other', async () => {
    const out = await after(
      `import fs, { readFile, stat } from 'node:fs';
       import * as path from 'node:path';
       import type { A, B } from '../../checks/types';
       import def, { other } from './both';
       import 'side-effect';
       const TABLE = 'users';
       const query = \`select \${TABLE}\`;
       function read(id: string): A { return fs.read(query + id + path.sep + readFile.name) as A; }
       const started = start();
       const { x } = { x: 1 };
       const list = [TABLE, -1, { k: TABLE, [TABLE]: 1, m() {} }, TABLE || 1, this, import.meta, function () {}];
       const holes = [, 1];
       let unused;
       export const size = () => stat.length + other;
       export const user = () => read('1');`,
      "export const user = () => read('1');",
    );
    expect(out).toBe(
      [
        "import { stat } from 'node:fs';",
        "import { other } from './both';",
        "import 'side-effect';",
        // Running `start()` may matter; a pattern and an array with holes are left alone too
        'const started = start();',
        'const { x } = { x: 1 };',
        'const holes = [, 1];',
        'export const size = () => stat.length + other;',
      ].join('\n'),
    );
  });

  test('a default import stays without the named ones, and a type import stays a type import', async () => {
    const out = await after(
      `import def, { gone } from './both';
       import * as all from './all';
       import type { A, B } from './types';
       export const a = (): A => def;
       export const b = (): B => gone + all.x;`,
      'export const b = (): B => gone + all.x;',
    );
    expect(out).toBe(
      [
        "import def from './both';",
        "import type { A } from './types';",
        'export const a = (): A => def;',
      ].join('\n'),
    );
  });

  test('a function that only calls itself is unread; one that another keeps is not', async () => {
    const out = await after(
      `function loop() { return loop(); }
       function used() { return 1; }
       export const keep = () => used();
       export const drop = () => loop();`,
      'export const drop = () => loop();',
    );
    expect(out).toBe('function used() { return 1; }\nexport const keep = () => used();');
  });
});

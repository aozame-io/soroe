/** What the Angular plugin tells dependency injection about a constructor. */
import { describe, expect, test } from 'bun:test';

import { importsOf } from '../../src/compile/angular/ctorParameters';
import { jitSource } from '../../src/compile/angular/jit';
import { blank } from '../../src/compile/docgen/blank';

const imports = (src: string): Record<string, unknown> =>
  Object.fromEntries(importsOf(src, blank(src).code));

const compiled = (params: string, before = ''): string =>
  jitSource(`${before}\n@Injectable()\nexport class A {\n  constructor(${params}) {}\n}\n`).code;
const written = (params: string, before = ''): string =>
  /static ctorParameters = \(\) => \[(?<list>.*)\];/u.exec(compiled(params, before))?.groups?.[
    'list'
  ] ?? '';

describe('importsOf', () => {
  test('named, default and namespace imports, by the name in the file', () => {
    expect(
      imports(
        `import A, { B, C as D, type E } from './a';\nimport * as N from "n";\nimport F, * as G from 'f';`,
      ),
    ).toEqual({
      A: { spec: './a', name: 'default' },
      B: { spec: './a', name: 'B' },
      D: { spec: './a', name: 'C' },
      N: { spec: 'n', name: '*' },
      F: { spec: 'f', name: 'default' },
      G: { spec: 'f', name: '*' },
    });
  });

  test('leaves out type imports, side effects, import() and what a comment or a string says', () => {
    expect(
      imports(
        [
          `import type { T } from './t';`,
          `import type U from './u';`,
          `import './polyfills';`,
          `// import { X } from './x';`,
          `const text = "import { Y } from './y'";`,
          `const z = import('./z');`,
          `import {\n  // the service\n  Kept,\n} from './kept';`,
        ].join('\n'),
      ),
    ).toEqual({ Kept: { spec: './kept', name: 'Kept' } });
  });
});

describe('ctorParameters', () => {
  test('an imported class is read from its module, which has no mistake for a name that is only a type', () => {
    const code = compiled(
      'private readonly a: Greeter, b: Store<State> | null, c: Def',
      `import { Greeter, Store as S } from './a';\nimport { Store } from './store';\nimport Def from './def';`,
    );
    expect(code).toContain(
      '[{ type: ɵsoroeTypes0.Greeter, decorators: [] }, { type: ɵsoroeTypes1.Store, decorators: [] }, { type: ɵsoroeTypes2.default, decorators: [] }]',
    );
    expect(code).toContain('import * as ɵsoroeTypes0 from "./a";');
    expect(code).toContain('import * as ɵsoroeTypes2 from "./def";');
  });

  test('beside @Inject and @Attribute the type is not asked for', () => {
    expect(
      written(
        `@Inject(TOKEN) @Optional() a: Options, @Attribute('b') b: string`,
        `import { Options } from './a';`,
      ),
    ).toBe(
      `{ type: undefined, decorators: [{ type: Inject, args: [TOKEN] }, { type: Optional, args: [] }] }, { type: undefined, decorators: [{ type: Attribute, args: ['b'] }] }`,
    );
  });

  test('a class of the file or of the page, if there is one at run time', () => {
    expect(written('a: Local')).toBe(
      `{ type: typeof Local === 'undefined' ? undefined : Local, decorators: [] }`,
    );
    expect(written('a: NS.Foo', `import * as NS from './ns';`)).toBe(
      '{ type: NS.Foo, decorators: [] }',
    );
  });

  test.each([
    'a: string',
    'a: A | B',
    `a: 'x' | null`,
    'a: () => void',
    'a: { b: C }',
    'a',
    'a: C[]',
  ])('no class: %s', (param) => {
    expect(written(param)).toBe('{ type: undefined, decorators: [] }');
  });

  test('defaults, comments, line breaks and commas inside a parameter', () => {
    expect(
      written(
        `\n    // first, the greeter\n    @Inject(forwardRef(() => B)) private b: B,\n    /* then */ public c?: Map<string, C>,\n    d: D = new D(1, 2),\n  `,
      ),
    ).toBe(
      [
        '{ type: undefined, decorators: [{ type: Inject, args: [forwardRef(() => B)] }] }',
        `{ type: typeof Map === 'undefined' ? undefined : Map, decorators: [] }`,
        `{ type: typeof D === 'undefined' ? undefined : D, decorators: [] }`,
      ].join(', '),
    );
  });

  test('nothing without parameters, and a list the class writes itself stays', () => {
    expect(compiled('')).not.toContain('ctorParameters');
    const own = `@Injectable()\nclass A {\n  static ctorParameters = () => [];\n  constructor(a: B) {}\n}`;
    expect(jitSource(own).code).toBe(own);
  });

  test('of overloads, the one with a body', () => {
    const { code } = jitSource(
      `@Injectable()\nclass A {\n  constructor(a: B);\n  constructor(a: C) {}\n}`,
    );
    expect(code).toContain('undefined : C,');
    expect(code).not.toContain('undefined : B,');
  });
});

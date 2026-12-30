/**
 * How docgen picks the component a story file documents (Storybook's findMatchingComponent), and the
 * type forms package declarations use (JSDoc tags mid-line, unions, indexed access, conditionals).
 */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { jsDoc } from '../../src/compile/docgen/jsDoc';
import {
  mainComponent,
  readStory,
  storyComponents,
} from '../../src/compile/docgen/storyComponents';
import { propsOfType } from '../../src/compile/docgen/types';
import { describeType } from '../../src/shared/docgen/source';

describe('type reading', () => {
  test('JSDoc tags mid-line, outside code and inline tags', () => {
    const at = (src: string) => jsDoc(src, src.indexOf('const'));
    expect(at('/** Size @default `@x` 1 */\nconst a = 1;')).toEqual({
      description: 'Size',
      tags: { default: ['`@x` 1'] },
    });
    expect(at('/** See {@link X} and `a @b` */\nconst a = 1;').description).toBe(
      'See {@link X} and `a @b`',
    );
  });

  test('React. is dropped from names; unions, indexed access, conditionals', () => {
    expect(describeType('React.ReactNode')).toEqual({ name: 'ReactNode', raw: 'ReactNode' });
    const src = 'type A = { a: string; b?: number };\ntype B = { a?: string; c: 1 };';
    expect(Object.keys(propsOfType('A | B', src, '/x.ts'))).toEqual(['a']);
    expect(propsOfType('A | B', src, '/x.ts')['a']?.required).toBe(false);
    expect(Object.keys(propsOfType("{ props: A; x: 1 }['props']", src, '/x.ts'))).toEqual([
      'a',
      'b',
    ]);
    expect(propsOfType("{ props: A }['nope']", src, '/x.ts')).toEqual({});
    expect(propsOfType('C extends string ? A : B', src, '/x.ts')).toEqual({});
    expect(Object.keys(propsOfType('Wrap<C, A>', src, '/x.ts'))).toEqual(['a', 'b']);
    expect(propsOfType('Wrap<{ a: 1 }>', src, '/x.ts')).toEqual({});
  });
});

describe('the component a story file documents', () => {
  const pick = (src: string, fallback = 'x') => mainComponent(storyComponents(src), fallback);

  test("the meta's component, else the title's JSX component, the outermost first", () => {
    expect(pick("import { A } from 'a';\nexport default { component: A, title: 'B' };")).toBe('A');
    const title = (t: string) =>
      `import { Pill, PillsInput } from 'ui';\nexport default { title: '${t}' };`;
    // fragments don't count as wrapping, elements do
    const jsx = `${title('PillsInput')}\nconst p = <><Pill /></>;\nexport const S = () => <div><PillsInput>{p}</PillsInput></div>;`;
    expect(pick(jsx)).toBe('Pill');
    // JSX inside an attribute value is inside the element; `=>` there doesn't end the tag
    const depths = storyComponents(
      'const S = () => <Item icon={<ItemIcon a={() => 1} />}>x</Item>;\nconst T = <Other />;',
    ).depths();
    expect([...depths]).toEqual([
      ['Item', 0],
      ['ItemIcon', 1],
      ['Other', 0],
    ]);
    // no title: the file's path
    expect(pick("import B from 'b';\nexport const S = () => <B x={a < b} />;", 'stories/B')).toBe(
      'B',
    );
  });

  test('members match by their import; components declared in the file and types are skipped', () => {
    expect(
      pick(
        "import { Radio } from 'ui';\nexport default { title: 'Radio' };\nexport const S = () => <div><Radio.Group /></div>;",
      ),
    ).toBe('Radio.Group');
    expect(
      pick(
        "import type { Local } from 'ui';\nconst Local = () => null;\nexport default { title: 'Local' };\nexport const S = () => <Local />;",
      ),
    ).toBeUndefined();
    const found = storyComponents(
      "import Def, { type T, A as B } from 'ui';\nexport default { subcomponents: { One: B, Two: Def } };",
    );
    expect([...found.bindings]).toEqual([
      ['Def', { spec: 'ui', imported: 'default' }],
      ['B', { spec: 'ui', imported: 'A' }],
    ]);
    expect(found.subcomponents).toEqual([
      { name: 'One', local: 'B' },
      { name: 'Two', local: 'Def' },
    ]);
  });

  test('subcomponents: shorthand, quoted names, members, casts, comments, an object of the file', () => {
    const subs = (src: string): string[] =>
      storyComponents(src).subcomponents.map((s) => `${s.name}=${s.local}`);
    const list = `{
      Item, // each row, with a comma
      'Menu.Label': Label,
      Popup: Menu.Popup as ComponentType<unknown>, /* A: B, */
      ...rest,
      made: make(),
    }`;
    const all = ['Item=Item', 'Menu.Label=Label', 'Popup=Menu.Popup'];
    expect(subs(`export default { subcomponents: ${list} };`)).toEqual(all);
    expect(subs(`const parts: Parts = ${list};\nexport default { subcomponents: parts };`)).toEqual(
      all,
    );
    expect(subs('export default { subcomponents: elsewhere };')).toEqual([]);
  });
});

test('a story file is read once, and again when its text changed', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-read-story-'));
  try {
    const file = join(root, 'Button.stories.tsx');
    await Bun.write(file, "import { Button } from './Button';\nexport const A = () => <Button />;");
    const first = await readStory(root, file);
    expect(first.main).toBe('Button');
    expect(first.imports).toContain('./Button');
    expect(await readStory(root, file)).toBe(first);
    await Bun.write(file, "import { Card } from 'ui';\nexport default { component: Card };");
    const next = await readStory(root, file);
    expect([next.main, next.imports]).toEqual(['Card', ['ui']]);
    // `<T>(…) =>` opens a tag in a .tsx file only
    const plain = join(root, 'Plain.stories.ts');
    await Bun.write(
      plain,
      "import { pick } from './pick';\nconst first = <T>(all: T[]) => {\n  const [one] = all;\n  return pick(one);\n};",
    );
    const { imports } = await readStory(root, plain);
    expect(imports).toEqual(['./pick']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

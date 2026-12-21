import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
/**
 * Docgen of components that packages export, read from their declaration files as Storybook 11
 * reads them with TypeScript (tests/fixtures/docgen-package/ui is a package shaped like a design
 * system: polymorphic components, factories, statics, style props), and how a story file's
 * component is picked when the meta names none.
 */
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { prepareStory } from '../src/compose';
import { argTypesFromDocgen } from '../src/docgen/argTypes';
import { readModule, substitute, typeParams, typesEntry } from '../src/docgen/declarations';
import { packageComponentDoc } from '../src/docgen/packages';
import { inferredComponent, registerDocgen, type DocgenRow } from '../src/docgen/registry';
import { writeDocgenModules } from '../src/docgen/sidecar';
import { describeType, jsDoc } from '../src/docgen/source';
import { mainComponent, storyComponents } from '../src/docgen/storyComponents';
import { propsOfType } from '../src/docgen/types';

let root = '';
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'wc-docgen-pkg-'));
  await mkdir(join(root, 'node_modules/@acme'), { recursive: true });
  await cp(
    join(import.meta.dir, 'fixtures/docgen-package/ui'),
    join(root, 'node_modules/@acme/ui'),
    {
      recursive: true,
    },
  );
});
afterAll(() => rm(root, { recursive: true, force: true }));

const docOf = (name: string, member?: string) =>
  packageComponentDoc('@acme/ui', name, root, member);
const propsOf = (name: string, member?: string) =>
  Object.keys(docOf(name, member)?.info.props ?? {});

describe('packageComponentDoc', () => {
  test('a polymorphic component: its props, the shared ones of both signatures, JSDoc defaults', () => {
    const doc = docOf('Button');
    expect(doc?.info.displayName).toBe('Button');
    expect(doc?.info.description).toBe('A button.');
    expect(propsOf('Button')).toEqual([
      'className',
      'hiddenFrom',
      'unstyled',
      'classNames',
      'size',
      'children',
      'component',
      'renderRoot',
    ]);
    const props = doc?.info.props ?? {};
    // the alias of a literal union shows as the union, one that isn't keeps its name
    expect(props['hiddenFrom']?.type.name).toBe('enum');
    expect(props['size']).toMatchObject({
      description: 'Controls button `height`',
      defaultValue: { value: "'sm'" },
      type: { name: 'ButtonSize' },
    });
    expect(props['children']?.type.name).toBe('ReactNode');
    // `ref` is left out, as Storybook's tables do
    expect(props['ref']).toBeUndefined();
    // a generic interface gets its arguments
    expect(props['classNames']?.type.raw).toContain('"root" | "label"');
  });

  test('bulk props: more than 30 from one package type are hidden unless it is the props type', () => {
    // a factory's props type is an intersection: its 33 own props are hidden, BoxProps' are not
    expect(propsOf('TextInput')).toEqual(['component', 'renderRoot', 'className', 'hiddenFrom']);
    // `function Wide(props: WideProps)`: the props type itself is never hidden
    expect(propsOf('Wide')).toHaveLength(34);
    expect(propsOf('Wide')).not.toContain('s0');
  });

  test('functions with destructured props, FC, statics and call signatures', () => {
    expect(docOf('Trap')?.info.props).toEqual({
      children: {
        required: true,
        description: 'Element to trap focus in',
        type: { name: 'ReactNode', raw: 'ReactNode' },
      },
      active: {
        required: false,
        description: 'Whether the trap is active',
        type: { name: 'boolean' },
        defaultValue: { value: 'true' },
      },
    });
    expect(propsOf('Radio')).toEqual(['label']);
    expect(docOf('Radio', 'Group')?.info.displayName).toBe('Radio.Group');
    expect(propsOf('Radio', 'Group')).toEqual(['value']);
    expect(propsOf('Trap', 'Initial')).toEqual(['auto']);
    // `extend: (c) => …` is a property, not the component's signature
    expect(propsOf('Combo')).toEqual(['label']);
    expect(docOf('Radio', 'Nope')).toBeUndefined();
    expect(docOf('Nope')).toBeUndefined();
    expect(packageComponentDoc('@acme/missing', 'Button', root)).toBeUndefined();
  });
});

describe('declarations', () => {
  test('typesEntry: exports types, a sibling declaration, the types field, subpaths', async () => {
    expect(typesEntry('@acme/ui', root)).toEndWith('@acme/ui/lib/index.d.mts');
    expect(typesEntry('@acme/nothing', root)).toBeUndefined();
    const pkg = join(root, 'node_modules/plain');
    await mkdir(join(pkg, 'dist'), { recursive: true });
    await writeFile(
      join(pkg, 'package.json'),
      '{"name":"plain","main":"dist/index.js","types":"types/main.d.ts"}',
    );
    await writeFile(join(pkg, 'dist/index.js'), 'export {};');
    expect(typesEntry('plain', root)).toEndWith('plain/types/main.d.ts');
    await writeFile(join(pkg, 'dist/side.js'), 'export {};');
    await writeFile(join(pkg, 'dist/side.d.ts'), 'export {};');
    expect(typesEntry('plain/dist/side.js', root)).toEndWith('plain/dist/side.d.ts');
    const sub = join(root, 'node_modules/sub');
    await mkdir(join(sub, 'esm'), { recursive: true });
    await writeFile(
      join(sub, 'package.json'),
      '{"name":"sub","exports":{"./x":{"default":{"types":"./x.d.ts","default":"./esm/x.js"}},".":"./esm/x.js"}}',
    );
    await writeFile(join(sub, 'esm/x.js'), 'export {};');
    expect(typesEntry('sub/x', root)).toEndWith('sub/x.d.ts');
    expect(typesEntry('sub', root)).toBeUndefined();
    // a default export is named after the import
    const def = join(root, 'node_modules/deflt');
    await mkdir(def, { recursive: true });
    await writeFile(
      join(def, 'package.json'),
      '{"name":"deflt","types":"index.d.ts","main":"index.js"}',
    );
    await writeFile(join(def, 'index.js'), 'export default 1;');
    await writeFile(
      join(def, 'index.d.ts'),
      'declare function Thing(props: { a?: string }): null;\nexport default Thing;\n',
    );
    const doc = packageComponentDoc('deflt', 'default', root);
    expect(doc?.info.displayName).toBe('deflt');
    expect(Object.keys(doc?.info.props ?? {})).toEqual(['a']);
  });

  test('readModule follows packages only from inside a package', () => {
    const inside = join(root, 'node_modules/@acme/ui/lib/index.d.mts');
    expect(readModule(inside, '@acme/ui')?.path).toBe(inside);
    expect(readModule(join(root, 'src/a.ts'), '@acme/ui')).toBeUndefined();
    expect(readModule(inside, './core/index.js')?.path).toEndWith('lib/core/index.d.ts');
    expect(readModule(inside, './core/index.js')?.path).toEndWith('lib/core/index.d.ts');
  });

  test('type parameters and their substitution', () => {
    expect(typeParams('P extends X = D, Q')).toEqual([{ name: 'P', fallback: 'D' }, { name: 'Q' }]);
    expect(substitute("P['a'] | Q | 'P'", 'P, Q = string', ['Props'])).toBe(
      "Props['a'] | string | 'P'",
    );
  });
});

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
    ).jsxDepth;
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
    expect(found.subcomponents).toEqual(['B', 'Def']);
  });
});

describe('story files with package components', () => {
  test('docgen modules carry the matched component, imported by name in production', async () => {
    const dir = join(root, 'src');
    await mkdir(dir, { recursive: true });
    await writeFile(
      join(dir, 'Button.stories.tsx'),
      "import { Button, Radio } from '@acme/ui';\nexport default { title: 'Button', subcomponents: { Group: Radio.Group } };\nexport const S = () => <Button>x</Button>;\n",
    );
    await writeFile(
      join(dir, 'Local.tsx'),
      'export function Local(p: { a?: string }) { return null; }\n',
    );
    await writeFile(
      join(dir, 'Local.stories.tsx'),
      "import { Local } from './Local';\nexport default {};\nexport const S = () => <Local />;\n",
    );
    const files = ['Button.stories.tsx', 'Local.stories.tsx'].map((f) => join(dir, f));
    const dev = await writeDocgenModules(root, join(root, 'cache'), files, false);
    const devCode = await Bun.file(dev.get(files[0] ?? '') ?? '').text();
    expect(devCode).toContain('[null, "Button", {"displayName":"Button"');
    expect(devCode).toMatch(/"Button".*, true\]/u);
    expect(devCode).toContain('"displayName":"Radio.Group"');
    const localCode = await Bun.file(dev.get(files[1] ?? '') ?? '').text();
    expect(localCode).toMatch(/"Local".*, true\]/u);
    const prod = await writeDocgenModules(root, join(root, 'cache'), files, true);
    const prodCode = await Bun.file(prod.get(files[0] ?? '') ?? '').text();
    expect(prodCode).toContain('import { Button as c0_ } from "@acme/ui";');
    expect(prodCode).toContain('[{ "Button": c0_ }, "Button"');
  });

  test("a meta without component gets the matched component's arg types", () => {
    const info = docOf('Trap')?.info;
    if (info === undefined) throw new Error('no docgen');
    const meta = { title: 'Trap' };
    const rows: DocgenRow[] = [[null, 'Trap', info, true]];
    registerDocgen({ default: meta }, rows);
    expect(inferredComponent(meta)).toMatchObject({ displayName: 'Trap' });
    expect(inferredComponent({})).toBeUndefined();
    const prepared = prepareStory('S', {}, meta, {}, 'Trap', {
      extractArgTypes: argTypesFromDocgen,
    });
    expect(Object.keys(prepared.argTypes)).toEqual(['children', 'active']);
    // with a component of its own (a package's displayName differs), the main row is tied to it
    const component = Object.assign(() => null, { displayName: '@acme/ui/Trap' });
    registerDocgen({ default: { component } }, rows);
    expect(argTypesFromDocgen(component)).toHaveProperty('active');
  });
});

/**
 * Docgen of components that packages export, read from their declaration files as Storybook 11
 * reads them with TypeScript (tests/fixtures/docgen-package/ui is a package shaped like a design
 * system: polymorphic components, factories, statics, style props), and how a story file's
 * component is picked when the meta names none.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readModule, substitute, typeParams } from '../../src/compile/docgen/declarations';
import { packageDocgenHandler, pendingPrewarm } from '../../src/compile/docgen/packageEndpoint';
import { packageComponentDoc } from '../../src/compile/docgen/packages';
import { typesEntry } from '../../src/compile/docgen/packageTypes';
import { writeDocgenModules } from '../../src/compile/docgen/sidecar';
import { argTypesFromDocgen } from '../../src/shared/docgen/argTypes';
import {
  inferredComponent,
  registerDocgen,
  type DocgenRow,
} from '../../src/shared/docgen/registry';
import { prepareStory } from '../../src/story/run/compose';

let root = '';
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-docgen-pkg-'));
  await mkdir(join(root, 'node_modules/@acme'), { recursive: true });
  await cp(
    join(import.meta.dir, '../fixtures/docgen-package/ui'),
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
    // dev: the page asks the dev server for package docgen when it opens the story
    const devCode = await Bun.file(dev.get(files[0] ?? '') ?? '').text();
    expect(devCode).toContain(
      'await fetch("/__soroe/docgen?spec=%40acme%2Fui&name=Button&from=src")',
    );
    expect(devCode).toContain('[[null, "Button", p0, true]]');
    expect(devCode).toContain('name=Radio&from=src&member=Group');
    const handler = packageDocgenHandler(() => root);
    const ask = async (query: string): Promise<unknown> =>
      handler(new Request(`http://x/__soroe/docgen?${query}`)).json();
    expect(await ask('spec=%40acme%2Fui&name=Button&from=src')).toMatchObject({
      displayName: 'Button',
    });
    expect(await ask('spec=%40acme%2Fui&name=Radio&from=src&member=Group')).toMatchObject({
      displayName: 'Radio.Group',
    });
    // folders outside the project are not looked up from; unknown components are null
    expect(await ask('spec=%40acme%2Fui&name=Button&from=..%2F..')).toBeNull();
    expect(await ask('spec=%40acme%2Fui&name=Nope')).toBeNull();
    // the dev modules queued their package components to be read while the server is idle
    expect(pendingPrewarm()).toBeGreaterThan(0);
    // the queue starts after 1 s of quiet; poll instead of sleeping a fixed time (slow CI runners)
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- ポーリングなので順番に待つ
    for (let i = 0; i < 100 && pendingPrewarm() > 0; i += 1) await Bun.sleep(50);
    expect(pendingPrewarm()).toBe(0);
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

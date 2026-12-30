/**
 * The name of a component in the code shown to the reader. A built catalog is minified, so a
 * component without `displayName` or docgen would be `<u … />` there: the story file tells the name
 * its meta gives the component.
 */
import { afterAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { componentRegistration } from '../../src/compile/indexer/storySources';
import { runTests } from '../../src/server/runner/runner';
import { COMPONENT_NAMES, registeredName } from '../../src/shared/csf/componentNames';
import { componentName } from '../../src/story/renderers/componentName';

const repo = join(import.meta.dir, '../..');
const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

test('the name is read from the meta: an identifier or a member, nothing else', () => {
  const named = (meta: string): string | undefined =>
    /\.set\(c, "(?<name>[^"]+)"\)/u.exec(componentRegistration(`export default ${meta};`) ?? '')
      ?.groups?.['name'];
  expect(named('{ title: "A", component: Button }')).toBe('Button');
  expect(named('{ component: Form.Field, args: {} }')).toBe('Form.Field');
  expect(named("{ component: 'my-element' }")).toBeUndefined();
  expect(named('{ component: memo(Button) }')).toBeUndefined();
  expect(named('{ args: { component: Inner } }')).toBeUndefined();
  expect(named('{ component }')).toBeUndefined();
});

test('the registered name comes after displayName and before the name of the function', () => {
  const names = new WeakMap<object, string>();
  Reflect.set(globalThis, Symbol.for(COMPONENT_NAMES), names);
  const u = (): null => null;
  const shown = Object.assign((): null => null, { displayName: 'Shown' });
  expect(componentName(u)).toBe('u');
  names.set(u, 'Button');
  names.set(shown, 'Other');
  expect(registeredName(u)).toBe('Button');
  expect(componentName(u)).toBe('Button');
  expect(componentName(shown)).toBe('Shown');
  expect(registeredName('button')).toBeUndefined();
});

test('a built catalog knows the name of a component that the story file declares', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-names-'));
  made.push(dir);
  await mkdir(join(dir, 'node_modules/@soroe'), { recursive: true });
  await Promise.all(
    [
      ['@soroe/soroe', repo],
      ['react', join(repo, 'node_modules/react')],
      ['react-dom', join(repo, 'node_modules/react-dom')],
    ].map(async ([name = '', target = '']) =>
      symlink(target, join(dir, 'node_modules', name), 'dir'),
    ),
  );
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    "export default { renderer: 'react', stories: ['src/**/*.stories.tsx'] };\n",
  );
  await Bun.write(
    join(dir, 'src/Button.stories.tsx'),
    `function Button({ label }: { label: string }) {
  return <button>{label}</button>;
}
const meta = { component: Button, args: { label: 'Save' } };
export default meta;
export const Basic = {
  play: async () => {
    const names = Reflect.get(globalThis, Symbol.for('soroe.componentNames'));
    const name = names?.get(meta.component);
    if (name !== 'Button' || meta.component.name === 'Button')
      throw new Error('registered: ' + name + ', function: ' + meta.component.name);
  },
};
`,
  );
  const summary = await runTests({ cwd: dir, quiet: true });
  expect(summary.results.map((r) => `${r.status} ${r.error ?? ''}`)).toEqual(['passed ']);
}, 60_000);

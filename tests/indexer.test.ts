import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../src/config';
import { docsStories } from '../src/docsStories';
import { analyzeCsf, buildIndex, extractStorySource, topLevelProps } from '../src/indexer';
import { toTitleSpec } from '../src/storiesSpec';

const csf = `
import { Button } from './Button';
import { fn } from '@soroe/soroe';

const meta = {
  title: 'Inputs/Button',
  component: Button,
  tags: ['autodocs', 'beta'],
  args: { nested: { title: 'not me' }, onClick: fn() },
  excludeStories: ['mockData'],
} satisfies Meta<typeof Button>;
export default meta;

export const mockData = { a: 1 };

export const Primary: Story = { args: { primary: true } };

export const Renamed = {
  name: 'Custom name',
  render: (args) => <Button {...args} />,
};

export function Legacy(args) {
  return <Button {...args} />;
}
Legacy.storyName = 'Old school';
`;

describe('analyzeCsf lookups that are found once per file', () => {
  test('first assignment wins, members of other objects and similar names are not mixed up', () => {
    const code = `
export default { title: 'T' };
export const A = {};
A.storyName = 'First';
A.name = 'Second';
export const AB = {};
other.AB.name = 'From member';
export const C = {};
C.names = 'not a name';
C.play2 = () => {};
export const D = {};
D.play = async () => {};
export async function E() {}
`;
    const info = analyzeCsf(code, 'x.stories.ts', 'x.stories.ts');
    const by = new Map(info.stories.map((s) => [s.exportName, s]));
    expect(info.stories.map((s) => s.exportName)).toEqual(['A', 'AB', 'C', 'D', 'E']);
    expect(by.get('A')?.name).toBe('First');
    expect(by.get('AB')?.name).toBe('From member');
    expect(by.get('C')?.name).toBe('C');
    expect(by.get('C')?.tags).toEqual([]);
    expect(by.get('D')?.tags).toEqual(['play-fn']);
    // an async function has no source to show (only plain declarations do)
    expect(by.get('E')?.source).toBeUndefined();
  });

  test('two files in a row do not share what was found', () => {
    const a = analyzeCsf(
      `export default {};\nexport const S = {};\nS.storyName = 'In a';`,
      'a.ts',
      'a.ts',
    );
    const b = analyzeCsf(`export default {};\nexport const S = { name: 'In b' };`, 'b.ts', 'b.ts');
    expect(a.stories[0]?.name).toBe('In a');
    expect(b.stories[0]?.name).toBe('In b');
  });
});

describe('analyzeCsf', () => {
  const info = analyzeCsf(csf, 'Button.stories.tsx', 'src/Button.stories.tsx');

  test('reads meta title and tags without executing', () => {
    expect(info.title).toBe('Inputs/Button');
    expect(info.tags).toEqual(['autodocs', 'beta']);
  });

  test('lists stories in source order with names', () => {
    expect(info.stories.map((s) => [s.exportName, s.name])).toEqual([
      ['Primary', 'Primary'],
      ['Renamed', 'Custom name'],
      ['Legacy', 'Old school'],
    ]);
  });

  test('includeStories / excludeStories as RegExp literals, as in Storybook', () => {
    const names = (meta: string): string[] =>
      analyzeCsf(
        `export default { ${meta} };\nexport const mockData = {};\nexport const Primary = {};\nexport const Secondary = {};`,
        'x.stories.ts',
        'src/x.stories.ts',
      ).stories.map((s) => s.exportName);
    expect(names('excludeStories: /.*Data$/')).toEqual(['Primary', 'Secondary']);
    expect(names('includeStories: /^[A-Z]/u')).toEqual(['Primary', 'Secondary']);
    expect(names('includeStories: /^p/i, excludeStories: ["mockData"]')).toEqual(['Primary']);
    expect(names('includeStories: ["Secondary"]')).toEqual(['Secondary']);
    // anything else (a variable, an invalid pattern) filters nothing
    expect(names('excludeStories: pattern')).toEqual(['mockData', 'Primary', 'Secondary']);
    expect(names('excludeStories: /(/')).toEqual(['mockData', 'Primary', 'Secondary']);
  });

  test('falls back to path-based title', () => {
    const i = analyzeCsf(
      'export default {}; export const A = {};',
      'x.stories.ts',
      'src/widgets/Card.stories.ts',
      [toTitleSpec('src/**/*.stories.ts')],
    );
    expect(i.title).toBe('widgets/Card');
  });

  test('export default object literal', () => {
    const i = analyzeCsf(
      `export default { title: "Direct/Title" }; export const A = {};`,
      'x.stories.ts',
      'x.stories.ts',
    );
    expect(i.title).toBe('Direct/Title');
  });

  test('extractStorySource', () => {
    expect(extractStorySource(csf, 'Primary')).toBe(
      'export const Primary: Story = { args: { primary: true } };',
    );
    expect(extractStorySource(csf, 'Legacy')).toContain('return <Button {...args} />;');
  });

  test("comments in the meta (with an apostrophe: it's) do not hide the keys after them", () => {
    const i = analyzeCsf(
      [
        'const meta: Meta = {',
        "  title: 'Handle',",
        "  // `color` is bound as an attribute: it's not reflected",
        '  render: (args) => html`<x-handle></x-handle>`,',
        "  /* the helper isn't a story */",
        "  excludeStories: ['anchoredHandle'],",
        "  tags: ['migrated'],",
        '};',
        'export default meta;',
        'export const anchoredHandle = () => null;',
        'export const Playground = {};',
      ].join('\n'),
      'x.stories.ts',
      'src/x.stories.ts',
    );
    expect(i.stories.map((s) => s.exportName)).toEqual(['Playground']);
    expect(i.tags).toEqual(['migrated']);
  });

  test('topLevelProps ignores nested keys', () => {
    const props = topLevelProps(`{ a: 'x', nested: { title: 'no' }, list: ['p', "q"] }`);
    expect([...props.keys()]).toEqual(['a', 'nested', 'list']);
  });
});

describe('buildIndex', () => {
  test('indexes the react example', async () => {
    const config = await loadConfig(join(import.meta.dir, '../examples/react'));
    const { index, errors, files } = await buildIndex(config);
    expect(errors).toEqual([]);
    // 5 CSF files + 2 MDX pages (both are lazily imported by the preview)
    expect(files.length).toBe(7);
    expect(index.entries['components-button--primary']).toMatchObject({
      title: 'Components/Button',
      exportName: 'Primary',
      type: 'story',
    });
    expect(index.entries['components-button--with-icon']?.name).toBe('With icon');
    expect(index.entries['components-button--docs']?.type).toBe('docs');
    expect(index.entries['patterns-loginform--invalid-submit']).toBeDefined();
  });
});

test('CSF files sharing a title share one docs page', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-shared-title-'));
  try {
    await Bun.write(
      join(root, 'src/a.stories.ts'),
      "export default { title: 'Shared', tags: ['autodocs'] };\nexport const One = {};",
    );
    await Bun.write(
      join(root, 'src/b.stories.ts'),
      "export default { title: 'Shared', tags: ['autodocs'] };\nexport const Two = {};",
    );
    const { index, errors } = await buildIndex(await loadConfig(root));
    expect(errors).toEqual([]);
    expect(Object.keys(index.entries)).toEqual(['shared--docs', 'shared--one', 'shared--two']);
    expect(index.entries['shared--docs']?.importPath).toBe('./src/a.stories.ts');
    // the docs page renders the stories of both files
    const docs = index.entries['shared--docs'];
    if (docs === undefined) throw new Error('no docs entry');
    expect(docsStories(index, docs).map((e) => [e.id, e.importPath])).toEqual([
      ['shared--one', './src/a.stories.ts'],
      ['shared--two', './src/b.stories.ts'],
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Markdown pages: *.docs.md joins its component, docs/*.md is titled by path and heading', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-md-title-'));
  try {
    await Bun.write(join(root, 'src/components/Card.docs.md'), '# Usage\n\nText');
    await Bun.write(join(root, 'docs/intro.md'), '# Welcome\n');
    const { index, errors } = await buildIndex(await loadConfig(root));
    expect(errors).toEqual([]);
    expect(Object.values(index.entries).map((e) => [e.title, e.name])).toEqual([
      ['components/Card', 'Usage'],
      ['intro', 'Welcome'],
    ]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('same title but different meta ids get separate docs pages', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-meta-id-'));
  try {
    await Bun.write(
      join(root, 'src/a.stories.ts'),
      "export default { title: 'Shared', id: 'shared-a', tags: ['autodocs'] };\nexport const One = {};",
    );
    await Bun.write(
      join(root, 'src/b.stories.ts'),
      "export default { title: 'Shared', id: 'shared-b', tags: ['autodocs'] };\nexport const Two = {};",
    );
    const { index, errors } = await buildIndex(await loadConfig(root));
    expect(errors).toEqual([]);
    const ids = (docsId: string): string[] => {
      const docs = index.entries[docsId];
      if (docs === undefined) throw new Error(`no ${docsId}`);
      return docsStories(index, docs).map((e) => e.id);
    };
    expect(ids('shared-a--docs')).toEqual(['shared-a--one']);
    expect(ids('shared-b--docs')).toEqual(['shared-b--two']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('docs pages come from the autodocs tag, as in Storybook (preview, meta or story)', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-autodocs-'));
  const docsIds = async (): Promise<string[]> => {
    const { index } = await buildIndex(await loadConfig(root));
    return Object.values(index.entries)
      .filter((e) => e.type === 'docs')
      .map((e) => e.id);
  };
  try {
    await Bun.write(
      join(root, 'src/a.stories.ts'),
      "export default { title: 'A' };\nexport const One = {};",
    );
    await Bun.write(
      join(root, 'src/b.stories.ts'),
      "export default { title: 'B', tags: ['!autodocs'] };\nexport const One = {};",
    );
    await Bun.write(
      join(root, 'src/c.stories.ts'),
      "export default { title: 'C' };\nexport const One = { tags: ['autodocs'] };",
    );
    expect(await docsIds()).toEqual(['c--docs']);
    await Bun.write(
      join(root, '.soroe/preview.ts'),
      "const preview = { tags: ['autodocs'] };\nexport default preview;",
    );
    expect(await docsIds()).toEqual(['a--docs', 'c--docs']);
    const { index } = await buildIndex(await loadConfig(root));
    expect(index.entries['a--docs']?.tags).toEqual(['dev', 'test', 'manifest', 'autodocs']);
    // CSF Factories のプレビューも、書き方によらず同じ
    for (const code of [
      "export default definePreview({ tags: ['autodocs'] });",
      "const preview = definePreview({ tags: ['autodocs'] });\nexport default preview;",
    ]) {
      /* oxlint-disable no-await-in-loop -- 同じファイルを書き換えて読む */
      await Bun.write(join(root, '.soroe/preview.ts'), code);
      expect(await docsIds()).toEqual(['a--docs', 'c--docs']);
      /* oxlint-enable no-await-in-loop */
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

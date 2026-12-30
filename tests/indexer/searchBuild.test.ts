/** The file the sidebar's search reads, from the build and from the dev server. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { buildStatic } from '../../src/server/build/static';
import { loadConfig, type ConfigOverrides } from '../../src/server/config/config';
import { startDevServer } from '../../src/server/dev/server';
import { collectSearch } from '../../src/server/manifest/searchBuild';
import { SEARCH_FILE } from '../../src/shared/search/parts';
import { toParts } from '../../src/shared/search/partsModel';

const root = join(tmpdir(), `soroe-search-${process.pid}`);
const options: ConfigOverrides = { renderer: 'react' };

const lines = (json: unknown): string[] =>
  toParts(json).map((p) => `${p.kind} ${p.id} | ${p.name} | ${p.text}`);
async function searchOf(over: ConfigOverrides = {}): Promise<string[]> {
  const config = await loadConfig(root, { ...options, ...over });
  const { index } = await buildIndex(config);
  return lines(await collectSearch(config, index));
}

beforeAll(async () => {
  await Bun.write(join(root, 'package.json'), '{}');
  await mkdir(join(root, 'node_modules'), { recursive: true });
  await Promise.all(
    ['react', 'react-dom', 'scheduler'].map((name) =>
      symlink(join(import.meta.dir, '../../node_modules', name), join(root, 'node_modules', name)),
    ),
  );
  await Bun.write(
    join(root, 'src/Chip.tsx'),
    `type Props = {
  /** Shown *inside* the chip. */
  label: string;
  dense?: boolean;
  internal?: string;
};
/** A small label. */
export function Chip({ label }: Props) { return <i>{label}</i>; }
`,
  );
  await Bun.write(
    join(root, 'src/Chip.stories.tsx'),
    `import { Chip } from './Chip';
export default {
  title: 'Data/Chip',
  component: Chip,
  tags: ['autodocs'],
  args: { label: 'a', extra: 1 },
  argTypes: {
    dense: { description: 'Less ' + "room" },
    internal: { table: { disable: true } },
  },
  parameters: { docs: { subtitle: 'For filters' } },
};
/** With its **default** look. */
export const Plain = {};
export const Long = { parameters: { docs: { description: { story: 'Cut off\\nafter a line' } } } };
export const Computed = { parameters: { docs: { description: { story: makeText() } } } };
`,
  );
  await Bun.write(
    join(root, 'src/Hidden.stories.tsx'),
    `export default { title: 'Hidden', tags: ['!manifest'], parameters: { docs: { description: { component: 'Not for agents' } } } };
export const One = { render: () => null };
`,
  );
  await Bun.write(join(root, 'docs/guide.md'), '---\ntitle: Guide\n---\n# Start\n\nRead this.\n');
});
afterAll(() => rm(root, { recursive: true, force: true }));

describe('the texts of a catalog', () => {
  const everything = [
    'page guide--start | Start | Read this.',
    'component data-chip | Chip | For filters A small label.',
    'prop data-chip | label | Shown inside the chip.',
    'prop data-chip | dense | Less room',
    'prop data-chip | extra | ',
    'story data-chip--plain | Plain | With its default look.',
    'story data-chip--long | Long | Cut off after a line',
    'component hidden | Hidden | Not for agents',
  ];

  test('pages, components, props and stories, with what the story file says of them', async () => {
    expect(await searchOf()).toEqual(everything);
  });

  test('the build writes it, with and without the manifests', async () => {
    const outDir = join(root, 'out');
    // oxlint-disable-next-line no-restricted-syntax -- 同じフォルダーに順に書き出す
    for (const componentsManifest of [true, false]) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await buildStatic({
        ...options,
        cwd: root,
        outDir,
        quiet: true,
        features: { componentsManifest },
      });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(lines(await Bun.file(join(outDir, SEARCH_FILE)).json())).toEqual(everything);
    }
  });

  test('the dev server makes it when asked, and again after a file changed', async () => {
    const dev = await startDevServer({ ...options, cwd: root, port: 0 });
    try {
      const read = async (): Promise<string[]> => {
        const local = 'http://localhost:7007';
        const res = await fetch(`${dev.url}${SEARCH_FILE}`, { headers: { origin: local } });
        // another catalog on this machine may compose this one
        expect(res.headers.get('access-control-allow-origin')).toBe(local);
        return lines(await res.json());
      };
      expect(await read()).toEqual(everything);
      const rebuilt = dev.rebuild();
      await Bun.write(join(root, 'docs/guide.md'), '---\ntitle: Guide\n---\n# Start\n\nChanged.\n');
      await rebuilt;
      expect(await read()).toContain('page guide--start | Start | Changed.');
    } finally {
      await dev.close();
    }
  });
});

test('a file of another shape has no texts', () => {
  expect(toParts({ v: 2, parts: [] })).toEqual([]);
  expect(toParts('no')).toEqual([]);
  expect(toParts({ v: 1, parts: [{ kind: 'page', id: 'a' }, null] })).toEqual([]);
});

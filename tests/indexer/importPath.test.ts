import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { importPathOf } from '../../src/compile/indexer/storiesSpec';
import { writePreviewEntry } from '../../src/server/build/builder';
import { loadConfig } from '../../src/server/config/config';

test("stories outside the project get Storybook's importPath (`../lib/...`) and a matching importer", async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-outside-'));
  try {
    const app = join(dir, 'app');
    await Bun.write(
      join(app, 'soroe.config.ts'),
      "export default { stories: [{ directory: '../lib', titlePrefix: 'Lib' }] };\n",
    );
    await Bun.write(
      join(dir, 'lib/chip.stories.ts'),
      'export default {};\nexport const Basic = {};\n',
    );
    const config = await loadConfig(app);
    const { index, files } = await buildIndex(config);
    expect(index.entries['lib-chip--basic']?.importPath).toBe('../lib/chip.stories.ts');
    const entry = await Bun.file(await writePreviewEntry(config, files)).text();
    expect(entry).toContain('"../lib/chip.stories.ts":');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('importPathOf keeps ./ and ../ paths, and puts ./ before the rest', () => {
  expect(importPathOf('src/a.stories.ts')).toBe('./src/a.stories.ts');
  expect(importPathOf('../lib/a.stories.ts')).toBe('../lib/a.stories.ts');
});

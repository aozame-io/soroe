/** The dev endpoint of the Astro support after an edit: Bun keeps imported modules, so they must be dropped. */
import { expect, test } from 'bun:test';
import { mkdtemp, rm, utimes } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { toRequest } from '../../../src/compile/frameworks/astro/key';
import { astroId } from '../../../src/compile/frameworks/astro/plugin';
import { astroHandler } from '../../../src/compile/frameworks/astro/server';
import { loadConfig } from '../../../src/server/config/config';

const root = resolve(import.meta.dir, '../../../examples/astro');

test('renders the file and what it imports as they are now', async () => {
  const config = await loadConfig(root);
  const handle = astroHandler(() => config);
  const dir = await mkdtemp(join(root, '.tmp-'));
  try {
    const page = join(dir, 'Page.astro');
    const helper = join(dir, 'words.ts');
    const draw = async (): Promise<string> => {
      const res = await handle(
        new Request('http://x/', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(toRequest(astroId(page), {})),
        }),
      );
      return res.text();
    };
    await Bun.write(helper, "export const word = 'before';\n");
    await Bun.write(page, "---\nimport { word } from './words';\n---\n<p>{word}</p>\n");
    expect(await draw()).toContain('before');
    await Bun.write(helper, "export const word = 'after';\n");
    // A time of its own: both writes can fall into the same millisecond
    await utimes(helper, new Date(), new Date(Date.now() + 5000));
    expect(await draw()).toContain('after');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

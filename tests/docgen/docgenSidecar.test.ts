/** The docgen modules the build writes beside each story file (sidecar), and who imports them. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  DOCGEN_IMPORT,
  docgenImporter,
  writeDocgenModules,
} from '../../src/compile/docgen/sidecar';
import type { ResolvedConfig } from '../../src/server/config/resolvedConfig';
import type { DocgenRow } from '../../src/shared/docgen/registry';

describe('sidecar modules', () => {
  let root = '';
  beforeAll(async () => {
    root = await mkdtemp(join(tmpdir(), 'soroe-sidecar-'));
    await mkdir(join(root, 'src'));
    await writeFile(
      join(root, 'src/Button.tsx'),
      "export function Button({ label = 'x' }: { label?: string }) { return null; }\n",
    );
    await writeFile(join(root, 'src/util.ts'), 'export const helper = 1;\n');
    await writeFile(
      join(root, 'src/Button.stories.tsx'),
      "import { Button } from './Button';\nimport { helper } from './util';\nimport { x } from 'pkg';\nimport { y } from './missing';\nexport default { component: Button };\n",
    );
    await writeFile(
      join(root, 'src/Plain.stories.ts'),
      "import { helper } from './util';\nexport default {};\n",
    );
    await writeFile(join(root, 'src/Page.mdx'), '# Page\n');
  });
  afterAll(() => rm(root, { recursive: true, force: true }));

  const files = () =>
    ['src/Button.stories.tsx', 'src/Plain.stories.ts', 'src/Page.mdx'].map((f) => join(root, f));

  test('dev modules hold names only; production ones import the component modules', async () => {
    const cache = join(root, 'cache');
    const dev = await writeDocgenModules(root, cache, files(), false);
    expect([...dev.keys()]).toEqual([join(root, 'src/Button.stories.tsx')]);
    const devCode = await Bun.file(dev.get(join(root, 'src/Button.stories.tsx')) ?? '').text();
    expect(devCode).toContain('[null, "Button", {"displayName":"Button"');
    expect(devCode).toContain('"defaultValue":{"value":"\'x\'"}');
    const prod = await writeDocgenModules(root, cache, files(), true);
    const prodFile = prod.get(join(root, 'src/Button.stories.tsx')) ?? '';
    expect(prodFile).toContain('docgen-static');
    const mod = (await import(prodFile)) as { default: DocgenRow[] };
    const [row] = mod.default;
    expect(row?.[1]).toBe('Button');
    expect(typeof Reflect.get(row?.[0] as object, 'Button')).toBe('function');
    // unchanged output is not rewritten
    await writeDocgenModules(root, cache, files(), true);
  });

  test('importers load the docgen beside the story, unless docgen is off or not JSX', async () => {
    const config = {
      root,
      cacheDir: join(root, 'cache'),
      docgen: true,
      renderer: 'react',
    } as ResolvedConfig;
    const story = join(root, 'src/Button.stories.tsx');
    const importer = await docgenImporter(config, files(), false);
    expect(importer(story, story)).toContain('registerDocgen(m, d.default)');
    expect(importer(join(root, 'src/Plain.stories.ts'), 'p')).toBe('() => import("p")');
    const off = await docgenImporter({ ...config, docgen: false }, files(), false);
    expect(off(story, story)).toBe(`() => import(${JSON.stringify(story)})`);
    const vue = await docgenImporter({ ...config, renderer: 'vue' }, files(), false);
    expect(vue(story, story)).not.toContain('registerDocgen');
    expect(DOCGEN_IMPORT).toContain('docgen/registry');
  });
});

/** Stories' source travels with the story file's module, not index.json (src/compile/indexer/storySources.ts). */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { withStorySources } from '../../src/compile/indexer/storySources';
import { STORY_SOURCES } from '../../src/story/run/hookNames';
import { originalSource } from '../../src/ui/preview/storySources';

const dir = await mkdtemp(join(tmpdir(), 'soroe-story-sources-'));
afterAll(() => rm(dir, { recursive: true, force: true }));
const file = '/p/src/Button.stories.ts';
const code = `export default { title: 'Button' };
export const Primary = { args: { label: 'Hi' } };
export function Plain() { return 'x'; }
export async function Later() { return 'y'; }
`;

describe('story sources', () => {
  test('the appended line registers each story with a source under its index path', async () => {
    const out = withStorySources('// bundled module', file, '/p', code);
    expect(out).toStartWith('// bundled module\n');
    const registry = new Map<string, Record<string, string>>();
    Reflect.set(globalThis, Symbol.for(STORY_SOURCES), registry);
    const mod = join(dir, 'module.ts');
    await Bun.write(mod, out);
    await import(mod);
    expect(Object.keys(registry.get('./src/Button.stories.ts') ?? {})).toEqual([
      'Primary',
      'Plain',
    ]);
    const entry = { importPath: './src/Button.stories.ts', exportName: 'Primary' };
    expect(originalSource(entry)).toBe("export const Primary = { args: { label: 'Hi' } };");
    // an async function story has none; older indexes still carry `source`
    expect(originalSource({ ...entry, exportName: 'Later' })).toBeUndefined();
    expect(originalSource({ ...entry, exportName: 'Later', source: 'old' })).toBe('old');
    expect(originalSource(undefined)).toBeUndefined();
    Reflect.deleteProperty(globalThis, Symbol.for(STORY_SOURCES));
    expect(originalSource(entry)).toBeUndefined();
  });

  test('files without stories are left as they are', () => {
    expect(withStorySources('x', '/p/a.stories.ts', '/p', 'export default {};')).toBe('x');
  });
});

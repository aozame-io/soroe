import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { changedFiles } from '../../src/server/project/git';
import { runTools } from '../../src/server/tools/cli';
import { pick } from '../support/helpers';

/**
 * A small project in a git repository:
 * src/Card/Card.stories.tsx → src/Card/index.ts → src/Card/Card.tsx → src/Icon.tsx
 * src/Page.stories.tsx → src/Page.vue → src/Card/index.ts
 */
const root = await mkdtemp(join(tmpdir(), 'soroe-stories-tools-'));
afterAll(() => rm(root, { recursive: true, force: true }));

const files: Record<string, string> = {
  'soroe.config.ts': "export default { renderer: 'react', stories: ['src/**/*.stories.tsx'] };",
  '.soroe/preview.ts': 'export default {};',
  'src/Icon.tsx': 'export const Icon = () => null;',
  'src/Card/Card.tsx': "import { Icon } from '../Icon';\nexport const Card = () => Icon();",
  'src/Card/index.ts': "export { Card } from './Card';",
  'src/Card/Card.stories.tsx':
    "import { Card } from '.';\nexport default { component: Card };\nexport const Basic = {};\nexport const Wide = {};",
  'src/Page.vue': '<script setup lang="ts">\nimport { Card } from \'./Card\';\n</script>',
  'src/Page.stories.tsx':
    "import Page from './Page.vue';\nimport 'react';\nimport './broken.jsx';\nexport default { component: Page };\nexport const Home = {};",
  'src/orphan.tsx': 'export const Orphan = () => null;',
  'src/orphan2.tsx': 'export const Orphan2 = () => null;',
  // read as JSX; the syntax error leaves its imports out instead of failing
  'src/broken.jsx': 'export const = ;',
};

const sh = async (...args: string[]): Promise<void> => {
  const proc = Bun.spawn(args, { cwd: root, stdout: 'ignore', stderr: 'ignore' });
  if ((await proc.exited) !== 0) throw new Error(`${args.join(' ')} failed`);
};

beforeAll(async () => {
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)));
  await sh('git', 'init', '-q', '-b', 'main');
  await sh('git', 'add', '.');
  await sh('git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'init');
});

let calls = 0;
async function tools(...args: string[]): Promise<{ code: number; out: string }> {
  calls += 1;
  const output = join(root, '.out', `${String(calls)}.txt`);
  const code = await runTools([...args, '--cwd', root, '-o', output]);
  const out = await Bun.file(output).text();
  return { code, out: out.trimEnd() };
}

describe('stories find-by-component', () => {
  test('lists the stories by import distance, through barrels and Vue files', async () => {
    const { code, out } = await tools(
      'stories',
      'find-by-component',
      '--componentPaths',
      '["src/Icon.tsx"]',
    );
    expect(code).toBe(0);
    expect(out).toBe(
      [
        'src/Icon.tsx:',
        '→ 2 stories across 1 component, distances 3..3 (d3=2)',
        'distance 3:',
        '  - `card--basic`: Card / Basic (`./src/Card/Card.stories.tsx`)',
        '  - `card--wide`: Card / Wide (`./src/Card/Card.stories.tsx`)',
        '  (+1 more story at distance 4 hidden by `maxDistance: 3`.)',
      ].join('\n'),
    );
  });

  test('a barrel stands for its component; maxDistance hides the far stories', async () => {
    const { out } = await tools(
      'stories',
      'find-by-component',
      '--componentPaths',
      `["${join(root, 'src/Card/Card.tsx')}"]`,
      '--maxDistance',
      '1',
    );
    expect(out).toContain('distance 1:\n  - `card--basic`');
    // Page.vue imports the barrel, which Card.tsx stands for too
    expect(out).toContain('(+1 more story at distance 2 hidden by `maxDistance: 1`.)');
  });

  test('story files, missing paths, files without stories, everything hidden', async () => {
    const { out } = await tools(
      'stories',
      'find-by-component',
      '--input',
      '{"componentPaths":["src/Page.stories.tsx","src/nope.tsx","src/orphan.tsx"]}',
    );
    expect(out).toContain('→ 1 story across 1 component, distances 0..0 (d0=1)');
    expect(out).toContain(
      'src/nope.tsx: path does not exist on disk — re-check the path you sent.',
    );
    expect(out).toContain('src/orphan.tsx: no stories found');
    const far = await tools(
      'stories',
      'find-by-component',
      '--componentPaths',
      '["src/Icon.tsx"]',
      '--maxDistance',
      '1',
    );
    expect(far.out).toBe(
      'src/Icon.tsx: no stories within `maxDistance: 1` — +3 more stories at distances 3..4 hidden by `maxDistance: 1`.',
    );
    const barrel = await tools(
      'stories',
      'find-by-component',
      '--componentPaths',
      '["src/Card/index.ts"]',
    );
    expect(barrel.out).toContain('distances 1..2 (d1=2, d2=1)');
    const broken = await tools(
      'stories',
      'find-by-component',
      '--componentPaths',
      '["src/broken.jsx"]',
    );
    expect(broken.out).toContain('d1=1');
    const help = await tools('stories', '--help');
    expect(help.out).toContain('stories find-by-component');
    const none = await tools('stories', 'find-by-component', '--componentPaths', '[]');
    expect(none.out).toBe('No component paths provided.');
  });
});

describe('stories changed', () => {
  test('nothing changed', async () => {
    const { out } = await tools('stories', 'changed');
    expect(out).toBe('No new, modified, or related stories detected.');
  });

  test('new, modified and related stories, config and unreachable files', async () => {
    await Bun.write(
      join(root, 'src/Card/Card.tsx'),
      (files['src/Card/Card.tsx'] ?? '').replace('=> Icon()', '=> [Icon()]'),
    );
    await Bun.write(
      join(root, 'src/Badge.stories.tsx'),
      'export default {};\nexport const One = {};',
    );
    await Bun.write(join(root, 'src/orphan.tsx'), '// edited');
    await Bun.write(join(root, 'src/orphan2.tsx'), '// edited');
    await Bun.write(join(root, '.soroe/preview.ts'), '// edited');
    try {
      const { out } = await tools('stories', 'changed');
      expect(out).toStartWith('Detected 4 changed stories (1 new, 2 modified, 1 related).');
      expect(out).toContain('New stories:\n- `badge--one`');
      expect(out).toContain('Modified stories:\n- `card--basic`');
      expect(out).toContain('Related stories:\n- `page--home`');
      expect(out).toContain(
        'Changed config files, which can affect every story: `.soroe/preview.ts`.',
      );
      expect(out).toContain('`src/orphan.tsx`');
      // the closing note points at reviews, including the stories of the unreachable files
      expect(out).toContain(
        '\n\nNext: when the user (or the agent instructions of the project) asked for a review, or the user asked to see the stories of the change, call **bunx soroe tools review create** curating these story IDs and any you found for the files listed above.',
      );
      const json = await tools('stories', 'changed', '--json');
      const data: unknown = JSON.parse(json.out);
      expect(pick(data, 'counts')).toEqual({ new: 1, modified: 2, affected: 1 });
    } finally {
      await sh('git', 'checkout', '.');
      await sh('git', 'clean', '-fdq');
    }
  });

  test('--since: what the branch committed, and refs git does not know', async () => {
    await sh('git', 'checkout', '-q', '-b', 'feature');
    await Bun.write(join(root, 'src/Icon.tsx'), 'export const Icon = () => 1;');
    await sh('git', 'add', '.');
    await sh('git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'icon');
    const { out } = await tools('stories', 'changed', '--since', 'main');
    expect(out).toStartWith(
      'Detected 3 changed stories since `main` (0 new, 2 modified, 1 related).',
    );
    expect(out).toContain('curating these story IDs. A review shows');
    const bad = await tools('stories', 'changed', '--since', 'nope');
    expect(bad.code).toBe(1);
    expect(bad.out).toBe('`nope` is not a git ref (a branch, tag or commit) in this repository.');
    const dash = await tools('stories', 'changed', '--since', '--x');
    expect(dash.code).toBe(1);
  });
});

test('changedFiles outside a git repository says so', async () => {
  const outside = await mkdtemp(join(tmpdir(), 'soroe-no-git-'));
  try {
    expect(await changedFiles(outside)).toBe(
      'Change detection needs git: this project is not in a git repository.',
    );
  } finally {
    await rm(outside, { recursive: true, force: true });
  }
});

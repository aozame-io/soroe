/** Next.js: a `process.env.X` that is not set is `undefined` in the browser, in a build as on the dev server. */
import { afterAll, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { runTests } from '../../src/server/runner/runner';

const repo = join(import.meta.dir, '../..');
const made: string[] = [];

afterAll(async () => {
  await Promise.all(made.map(async (dir) => rm(dir, { recursive: true, force: true })));
});

const STORY = `function Banner() {
  const api = process.env.NEXT_PUBLIC_API ?? 'no api';
  const missing = process.env.NEXT_PUBLIC_MISSING ?? 'no public value';
  const other = process.env.ANALYTICS_ID ?? 'no id';
  return <p data-banner>{[api, missing, other, process.env.NODE_ENV === undefined ? 'no mode' : 'mode'].join(' | ')}</p>;
}
export default { component: Banner };
export const Basic = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const text = canvasElement.querySelector('[data-banner]')?.textContent;
    if (text !== 'https://api.example | no public value | no id | mode') throw new Error(String(text));
  },
};
`;

test.each([
  ['a build', false],
  ['the dev bundle', true],
])(
  'unset variables are undefined in %s, and set ones keep their value',
  async (_, development) => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-next-env-'));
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
    const files = {
      'soroe.config.ts': `import { nextjs } from '@soroe/soroe/nextjs';\nexport default { ...nextjs({ root: import.meta.dir }) };\n`,
      'bunfig.toml':
        '[serve.static]\nplugins = ["@soroe/soroe/nextjs/plugin"]\nenv = "NEXT_PUBLIC_*"\n',
      '.env': 'NEXT_PUBLIC_API=https://api.example\n',
      'src/Banner.stories.tsx': STORY,
    };
    await Promise.all(
      Object.entries(files).map(async ([rel, text]) => Bun.write(join(dir, rel), text)),
    );
    const summary = await runTests({ cwd: dir, quiet: true, development });
    expect(summary.results.map((r) => `${r.status} ${r.error ?? ''}`)).toEqual(['passed ']);
  },
  60_000,
);

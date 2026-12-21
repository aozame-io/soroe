/**
 * Copies Mantine's own *.story.tsx files (pinned tag) into a fixture and points their
 * relative imports at the published @mantine/* packages, so both tools bundle the real
 * npm dependencies (recharts, dayjs, floating-ui, ...) instead of Mantine's monorepo sources.
 * Files that still cannot be bundled are dropped from BOTH tools and listed in excluded.json.
 *
 * usage: bun prepare-mantine.ts <mantine-clone> <fixture-dir>
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';

const [repo, fixture] = process.argv.slice(2);
if (!repo || !fixture) throw new Error('usage: prepare-mantine.ts <mantine-clone> <fixture-dir>');
const pkgs = ['core', 'charts', 'dates'];
const outRoot = join(fixture, 'stories');
rmSync(outRoot, { recursive: true, force: true });

const written: string[] = [];
for (const pkg of pkgs) {
  const base = join(repo, 'packages/@mantine', pkg, 'src');
  for (const rel of new Bun.Glob('**/*.story.tsx').scanSync(base)) {
    const src = readFileSync(join(base, rel), 'utf8');
    // `from './X'` / `from '../../core'` -> `from '@mantine/<pkg>'`
    const out = src.replaceAll(/from '(\.{1,2}\/[^']*|\.\.)'/g, `from '@mantine/${pkg}'`);
    const dest = join(outRoot, pkg, rel);
    mkdirSync(join(dest, '..'), { recursive: true });
    writeFileSync(dest, out);
    written.push(dest);
  }
}

// soroe before bc25c25 made an autodocs entry per file, so two files with the same title
// collided on "<title>--docs" (Storybook merges them). Set WC_DUP_TITLE_WORKAROUND=1 to opt the
// 2nd+ files out of autodocs when benchmarking such an old commit.
const seen = new Set<string>();
for (const file of written.toSorted()) {
  const code = readFileSync(file, 'utf8');
  const title = /export default \{\s*title: '([^']+)'/.exec(code)?.[1];
  if (title === undefined) continue;
  if (seen.has(title) && process.env.WC_DUP_TITLE_WORKAROUND === '1') {
    writeFileSync(file, code.replace(/export default \{/, "export default { tags: ['!autodocs'],"));
    console.log(`  dup title "${title}": ${relative(fixture, file)} -> tags: ['!autodocs']`);
  }
  seen.add(title);
}

// Drop files that don't bundle (e.g. they import internals the package doesn't export).
const excluded: { file: string; reason: string }[] = [];
for (const file of written) {
  const r = await Bun.build({
    entrypoints: [file],
    target: 'browser',
    throw: false,
    packages: 'bundle',
    loader: { '.css': 'css' },
  });
  if (!r.success) {
    excluded.push({
      file: relative(fixture, file),
      reason: String(r.logs[0]?.message ?? 'build failed').split('\n')[0],
    });
    rmSync(file);
  }
}
writeFileSync(join(fixture, 'excluded.json'), `${JSON.stringify(excluded, null, 2)}\n`);
console.log(
  `mantine: ${written.length - excluded.length}/${written.length} story files kept (${excluded.length} excluded, see excluded.json)`,
);
for (const e of excluded) console.log(`  - ${basename(e.file)}: ${e.reason}`);

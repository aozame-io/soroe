import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, join } from 'node:path';

// Prepares $WORK: soroe at WC_REF, Mantine stories at MANTINE_REF, and three fixtures
// that each run under BOTH tools:
//   sample      soroe's examples/react (15 stories)
//   sample-300  sample + 300 generated copies of Button.stories.tsx (~1,800 stories)
//   mantine     Mantine's own *.story.tsx (core/charts/dates) against the published @mantine/* packages
// usage: WORK=<dir> bun lib/setup.ts   (run.ts, aot.ts and prebuilt.ts call it)
import { $ } from 'bun';

import { MANTINE_REF, MANTINE_REPO } from '../versions';
import { BENCH, linkSoroe, machine, needEnv, pkgVersion, soroeCheckout, writeJson } from './common';

/** Clone (not init+fetch) so the repo's own object format (sha1 or sha256) is picked up. */
export async function fetchRepo(
  repo: string,
  ref: string,
  dir: string,
  sparse: string[] = [],
): Promise<void> {
  if (!existsSync(join(dir, '.git')))
    await $`git clone -q --filter=blob:none --no-checkout ${repo} ${dir}`;
  if (sparse.length > 0) await $`git -C ${dir} sparse-checkout set ${sparse}`;
  await $`git -C ${dir} fetch -q --filter=blob:none origin ${ref}`;
  await $`git -C ${dir} checkout -q --detach FETCH_HEAD`;
  console.log(
    `  ${basename(dir)} @ ${(await $`git -C ${dir} rev-parse --short HEAD`.text()).trim()}`,
  );
}

/** Installs a fixture from its template's bun.lock (first run: resolves once and keeps the lockfile). */
export async function installFixture(tpl: string, dir: string, soroe?: string): Promise<void> {
  if (existsSync(join(tpl, 'bun.lock'))) {
    cpSync(join(tpl, 'bun.lock'), join(dir, 'bun.lock'));
    await $`bun install --frozen-lockfile`.cwd(dir).quiet();
  } else {
    await $`bun install`.cwd(dir).quiet();
    cpSync(join(dir, 'bun.lock'), join(tpl, 'bun.lock'));
  }
  linkSoroe(dir, soroe);
}

export async function setup(): Promise<void> {
  const work = needEnv('WORK');
  mkdirSync(join(work, 'fixtures'), { recursive: true });

  console.log('▶ sources');
  await soroeCheckout(join(work, 'soroe'));
  await $`bun install --frozen-lockfile`.cwd(join(work, 'soroe')).quiet();
  await fetchRepo(MANTINE_REPO, `refs/tags/${MANTINE_REF}`, join(work, 'mantine-src'), [
    'packages/@mantine/core',
    'packages/@mantine/charts',
    'packages/@mantine/dates',
  ]);

  const sample = async (dir: string): Promise<void> => {
    const ex = join(work, 'soroe/examples/react');
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(join(dir, 'docs'), { recursive: true });
    mkdirSync(join(dir, 'sb-docs'), { recursive: true });
    cpSync(join(BENCH, 'fixtures/sample'), dir, { recursive: true });
    rmSync(join(dir, 'bun.lock'), { force: true });
    for (const p of ['src', '.soroe', 'soroe.config.ts'])
      cpSync(join(ex, p), join(dir, p), { recursive: true });
    // Storybook's preview: the same file (its '@soroe/soroe' import goes through .storybook/wc-shim.ts),
    // plus the module mocks soroe.config.ts lists (`mocks`), which Storybook declares in the preview
    const preview = readFileSync(join(ex, '.soroe/preview.tsx'), 'utf8');
    const config = readFileSync(join(ex, 'soroe.config.ts'), 'utf8');
    const mocks = [
      ...(/mocks:\s*\[([^\]]*)\]/u.exec(config)?.[1] ?? '').matchAll(/'\.\/([^']+)\.tsx?'/gu),
    ]
      .map((m) => `sb.mock(import('../${m[1] ?? ''}'));\n`)
      .join('');
    writeFileSync(
      join(dir, '.storybook/preview.tsx'),
      preview
        // Storybook finds sb.mock() calls only when sb is imported from storybook/test
        .replace(
          "import { sb, type Preview } from '@soroe/soroe';",
          "import { sb } from 'storybook/test';\nimport type { Preview } from '@storybook/react-vite';",
        )
        .replace(/^(sb\.mock\()/mu, `${mocks}$1`)
        // Storybook resolves the mocked path with require.resolve: give it the file's extension
        .replaceAll(/sb\.mock\(import\('([^']+)'\)\)/gu, (call, path: string) => {
          const ext = ['.ts', '.tsx'].find((e) =>
            existsSync(join(dir, '.storybook', `${path}${e}`)),
          );
          return ext === undefined ? call : `sb.mock(import('${path}${ext}'))`;
        }),
    );
    if (existsSync(join(ex, 'public')))
      cpSync(join(ex, 'public'), join(dir, 'public'), { recursive: true });
    // the Markdown docs page -> MDX for Storybook (front matter dropped);
    // outside docs/ so soroe only sees the .md
    const md = readFileSync(join(ex, 'docs/introduction.md'), 'utf8').split('\n');
    let fences = 0;
    const body = md.filter((line) => {
      if (fences < 2 && line === '---') {
        fences++;
        return false;
      }
      return fences >= 2;
    });
    writeFileSync(
      join(dir, 'sb-docs/introduction.mdx'),
      `import { Meta } from '@storybook/addon-docs/blocks';\n\n<Meta title="Introduction" />\n\n${body.join('\n')}`,
    );
    // MDX pages the example may carry are dropped so both tools document the same thing
    // (and results stay comparable across soroe commits)
    for (const f of new Bun.Glob('**/*.mdx').scanSync(join(dir, 'src')))
      rmSync(join(dir, 'src', f));
    // soroe reads the .md, Storybook the .mdx
    for (const f of readdirSync(join(ex, 'docs')).filter((f) => f.endsWith('.md')))
      cpSync(join(ex, 'docs', f), join(dir, 'docs', f));
    await installFixture(join(BENCH, 'fixtures/sample'), dir);
  };

  console.log('▶ fixture: sample');
  await sample(join(work, 'fixtures/sample'));

  console.log('▶ fixture: sample-300');
  const s300 = join(work, 'fixtures/sample-300');
  await sample(s300);
  mkdirSync(join(s300, 'src/gen'), { recursive: true });
  const button = readFileSync(join(s300, 'src/components/Button.stories.tsx'), 'utf8');
  for (let i = 1; i <= 300; i++) {
    writeFileSync(
      join(s300, `src/gen/Button${String(i)}.stories.tsx`),
      button
        .replaceAll("from './Button'", "from '../components/Button'")
        .replaceAll(
          "title: 'Components/Button'",
          `title: 'Gen/G${String(Math.floor(i / 50))}/Button${String(i)}'`,
        ),
    );
  }

  console.log('▶ fixture: mantine');
  const dir = join(work, 'fixtures/mantine');
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  cpSync(join(BENCH, 'fixtures/mantine'), dir, { recursive: true });
  rmSync(join(dir, 'bun.lock'), { force: true });
  await installFixture(join(BENCH, 'fixtures/mantine'), dir);
  await $`bun ${join(BENCH, 'lib/prepare-mantine.ts')} ${join(work, 'mantine-src')} ${dir}`;
}

/** Machine / version info for a results dir, after setup() (run.ts, aot.ts). */
export async function writeEnv(file: string): Promise<void> {
  const work = needEnv('WORK');
  const sample = join(work, 'fixtures/sample');
  writeJson(file, {
    ...(await machine()),
    wcRef: (await $`git -C ${join(work, 'soroe')} rev-parse --short HEAD`.text()).trim(),
    mantineRef: MANTINE_REF,
    storybook: await pkgVersion(sample, 'storybook'),
    vite: await pkgVersion(sample, 'vite'),
  });
}

if (import.meta.main) await setup();

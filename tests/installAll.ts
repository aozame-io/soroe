/**
 * 公開するパッケージを **全部いっしょに** npm で入れて、組み合わせて動くかを確かめる（`mise run test:install:all`）。
 *
 * `test:install` は本体と MDX のアドオンを npm・pnpm・yarn で入れる。`test:types` は型だけを見る。
 * a11y のアドオン・ESLint のプラグイン・Soroe UI・アイコンを、使う人と同じく tarball から入れて動かす試験は
 * 無かったので、ここで 1 つのプロジェクトにまとめる:
 *
 *   1. 公開するパッケージ（scripts/releasePackages.ts の `packages()`）を全部 `npm install` する
 *   2. `soroe init` の見本に、MDX と a11y のアドオン、Soroe UI の部品とアイコンを使うストーリーを足す
 *   3. `soroe build`、`soroe test`（a11y の検査つき）
 *   4. ESLint にプラグインの `flat/recommended` を入れて、ストーリーに当てる（決まりが効くことも見る）
 *
 * 外のパッケージ（react、axe-core、satteri、eslint）は npm のレジストリから入る。毎日の実行
 * （.github/workflows/extended.yml）が回す。
 */
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { declarations } from '../scripts/declarations';
import { manifest, packages } from '../scripts/releasePackages';
import { assertIncludes, exists, fail } from './installHelpers';
import { packed } from './packed';

const root = resolve(import.meta.dir, '..');
process.chdir(root);
const work = await mkdtemp(join(tmpdir(), 'soroe-install-all-'));
const project = join(work, 'app');

/** プロジェクトでコマンドを起こす。出力はそのまま流し、0 以外で終わったら止める（`allowFailure` なら続ける）。 */
async function run(cmd: string[], allowFailure = false): Promise<{ code: number; out: string }> {
  console.error(`\n$ ${cmd.join(' ')}`);
  const proc = Bun.spawn(cmd, { cwd: project, stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  const text = `${out}${err}`;
  console.error(text.slice(-4000));
  if (code !== 0 && !allowFailure) fail(`${cmd.join(' ')} が ${String(code)} で終わりました`);
  return { code, out: text };
}

const story = `import { CheckIcon } from '@soroe/icons/react';
import { Badge, Button, Stack, UiProvider } from '@soroe/ui/react';

export default { title: 'Packages/Together' };

export const Parts = {
  render: () => (
    <UiProvider locale="en-US">
      <Stack>
        <Badge>New</Badge>
        <Button>
          <CheckIcon /> Save
        </Button>
      </Stack>
    </UiProvider>
  ),
};
`;

const page = `import { Canvas, Meta } from '@soroe/soroe/blocks';
import * as Stories from '../src/stories/Together.stories';

<Meta title="Guides/Together" />

# Together

<Canvas of={Stories.Parts} />
`;

const eslintConfig = `import soroe from '@soroe/eslint-plugin';
import tseslint from 'typescript-eslint';

export default [
  { files: ['**/*.stories.tsx'], languageOptions: { parser: tseslint.parser } },
  ...soroe.configs['flat/recommended'],
];
`;

async function main(): Promise<void> {
  await declarations();
  const dirs = await packages();
  const manifests = await Promise.all(dirs.map((dir) => manifest(dir)));
  const names = manifests.map((pkg) => pkg.name);
  const tarballs = await Promise.all(dirs.map((dir) => packed(dir, work)));
  console.error(`packed: ${names.join(' ')}`);

  await mkdir(project, { recursive: true });
  await writeFile(
    join(project, 'package.json'),
    '{ "name": "app", "private": true, "type": "module" }\n',
  );
  await run([
    'npm',
    'install',
    '--no-audit',
    '--no-fund',
    ...names.map((name, i) => `${name}@file:${tarballs[i] ?? ''}`),
    'react@19',
    'react-dom@19',
    'eslint@9',
    'typescript-eslint@8',
    'typescript',
  ]);
  const soroe = join(project, 'node_modules/.bin/soroe');
  await run([soroe, 'init', '--renderer', 'react']);

  const configPath = join(project, 'soroe.config.ts');
  const config = await readFile(configPath, 'utf8');
  const withAddons = config
    .replace(
      /^export default defineConfig\(\{/mu,
      "export default defineConfig({ addons: ['@soroe/addon-mdx', '@soroe/addon-a11y'],",
    )
    .replace(/stories: \[/u, "stories: ['docs/**/*.mdx', ");
  assertIncludes(withAddons, '@soroe/addon-a11y', 'soroe.config.ts');
  assertIncludes(withAddons, 'docs/**/*.mdx', 'soroe.config.ts');
  await writeFile(configPath, withAddons);
  await writeFile(join(project, 'src/stories/Together.stories.tsx'), story);
  await mkdir(join(project, 'docs'), { recursive: true });
  await writeFile(join(project, 'docs/together.mdx'), page);

  await run([soroe, 'build', '--out', 'catalog-static']);
  const index = await readFile(join(project, 'catalog-static/index.json'), 'utf8');
  assertIncludes(index, '"packages-together--parts"', 'index.json');
  assertIncludes(index, '"guides-together--docs"', 'index.json');

  // a11y の検査つきで、実物の Chrome で描く。Soroe UI の部品に違反は無い
  const tested = await run([soroe, 'test']);
  assertIncludes(tested.out, 'Packages/Together', 'soroe test');
  assertIncludes(tested.out, '0 failed', 'soroe test');

  // ESLint: 見本とこのストーリーは通り、決まりに反するストーリーは止まる
  await writeFile(join(project, 'eslint.config.js'), eslintConfig);
  await run(['npx', 'eslint', 'src/stories/Together.stories.tsx']);
  const bad = "export default { title: 'Bad' };\nexport const lower = {};\n";
  await writeFile(join(project, 'src/stories/Bad.stories.tsx'), bad);
  // recommended では警告なので、終了コードではなく、決まりの名前が出たかを見る
  const linted = await run(['npx', 'eslint', 'src/stories/Bad.stories.tsx'], true);
  assertIncludes(linted.out, '@soroe/prefer-pascal-case', 'eslint');
  if (!(await exists(join(project, 'node_modules/@soroe/ui/package.json'))))
    fail('@soroe/ui がありません');
  console.error('\nok: すべてのパッケージがいっしょに動きました');
}

try {
  await main();
} finally {
  await rm(work, { recursive: true, force: true });
}

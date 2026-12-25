/**
 * Checks the code samples in docs/ (`mise run docs:check`, and `mise run test:docs` with Chrome).
 *
 * A fenced block whose info string has `file=<path>` is written to `<path>` in a small project made
 * for its page: a copy of docs/_fixture (a React project with a few components) with the page's
 * files on top. `project=<name>` puts a block in another project of the same page (for samples
 * that would overwrite each other); `project=main,<name>` puts it in both. Then:
 *
 * 1. every project is type checked together (`bun check`, the repository's strict tsconfig)
 * 2. every project is built (`soroe build`): stories are indexed and bundled
 * 3. with `--test`, every story is rendered in Chrome with its play function and a11y checks
 *    (`soroe test`), and `*.test.ts(x)` samples run with `bun test` (happy-dom, from the fixture)
 *
 * A block with `live` (docs/ui/) is a component of Soroe UI that the site also runs in the page. It
 * gets a story here, so that `--test` opens it in Chrome and checks its accessibility.
 *
 * Code blocks in ts / tsx / js / jsx / mdx must say `file=…`, or `nocheck` when they cannot run
 * on their own (a framework that is not installed here, a fragment of a larger file). The projects
 * live in docs/.snippets (git-ignored) so that `@soroe/soroe` and `react` resolve like they do in a
 * user's project: through node_modules (a link to this repository) and the repository's packages.
 */
/* oxlint-disable no-await-in-loop -- ページのプロジェクトを順に書き、順に検査する（並べるとビルドの出力が混ざり、どこで落ちたか読めない） */
import { cp, mkdir, rm, symlink } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';

import { translationOf } from '../site/locales';

const ROOT = resolve(import.meta.dir, '..');
const DOCS = join(ROOT, 'docs');
const FIXTURE = join(DOCS, '_fixture');
const OUT = join(DOCS, '.snippets');
const CLI = join(ROOT, 'src/cli.ts');
const FONT_PACKAGE = '@fontsource-variable/noto-sans-jp';
/** Languages whose blocks must be checked or say why not. */
const CODE = new Set(['ts', 'tsx', 'js', 'jsx', 'mjs', 'mdx']);

type Block = { page: string; line: number; lang: string; attrs: Map<string, string> };
type Snippet = Block & { body: string };

const runTests = process.argv.includes('--test');

/** Fenced blocks of one Markdown file, with the `key=value` / `flag` words after the language. */
export function parseBlocks(page: string, text: string): Snippet[] {
  const blocks: Snippet[] = [];
  const lines = text.split('\n');
  let open: { fence: string; block: Block; body: string[] } | undefined;
  lines.forEach((line, i) => {
    if (open === undefined) {
      const start = /^(\s*)(`{3,}|~{3,})\s*(\S*)\s*(.*)$/u.exec(line);
      if (start === null) return;
      const words = [...(start[4] ?? '').matchAll(/([^\s=]*)(?:=(\S*))?/gu)].filter(
        ([w]) => w !== '',
      );
      const attrs = new Map(words.map(([, key = '', value = '']) => [key, value]));
      open = {
        fence: start[2] ?? '```',
        block: { page, line: i + 1, lang: start[3] ?? '', attrs },
        body: [],
      };
      return;
    }
    if (
      line.trim().startsWith(open.fence) &&
      line.trim().replaceAll(open.fence[0] ?? '`', '') === ''
    ) {
      blocks.push({ ...open.block, body: `${open.body.join('\n')}\n` });
      open = undefined;
      return;
    }
    open.body.push(line);
  });
  return blocks;
}

/** The story of a `live` block, beside its file. */
const liveStory = (name: string): string => `import { UiProvider } from '@soroe/ui/react';

import Example from './${name}';

export default {
  title: 'Live/${name}',
  component: Example,
  render: () => (
    <UiProvider locale="en-US">
      <Example />
    </UiProvider>
  ),
};

export const Default = {};
`;

function where(b: Block): string {
  return `${relative(ROOT, b.page)}:${String(b.line)}`;
}

async function run(cmd: string[], cwd = ROOT): Promise<boolean> {
  const proc = Bun.spawn(cmd, { cwd, stdout: 'inherit', stderr: 'inherit' });
  return (await proc.exited) === 0;
}

async function main(): Promise<number> {
  const files = await Array.fromAsync(new Bun.Glob('**/*.md').scan({ cwd: DOCS }));
  const pages = files
    .filter((file) => !file.startsWith('_fixture/') && !file.startsWith('.snippets/'))
    // 訳のサンプルは原文と同じもの（scripts/site.ts が見る）なので、原文の分だけ確かめる
    .filter((file) => translationOf(file) === undefined)
    .map((file) => join(DOCS, file))
    .toSorted();

  const problems: string[] = [];
  const projects = new Map<string, Snippet[]>();
  let unchecked = 0;
  const texts = await Promise.all(pages.map((page) => Bun.file(page).text()));
  pages.forEach((page, i) => {
    parseBlocks(page, texts[i] ?? '').forEach((block) => {
      const file = block.attrs.get('file');
      if (file === undefined) {
        if (CODE.has(block.lang)) {
          if (block.attrs.has('nocheck')) unchecked += 1;
          else problems.push(`${where(block)}: ${block.lang} block without file=… or nocheck`);
        }
        return;
      }
      if (file === '' || file.startsWith('/') || file.split('/').includes('..')) {
        problems.push(`${where(block)}: file= must be a relative path inside the project`);
        return;
      }
      const slug = relative(DOCS, page).replace(/\.md$/u, '').replaceAll('/', '__');
      // project=a,b writes the block to several projects; `main` is the page's default one
      (block.attrs.get('project') ?? 'main').split(',').forEach((project) => {
        const key = project === 'main' ? slug : `${slug}--${project}`;
        const list = projects.get(key) ?? [];
        if (list.some((s) => s.attrs.get('file') === file)) {
          problems.push(`${where(block)}: ${file} is written twice in one project (use project=…)`);
        }
        list.push(block);
        projects.set(key, list);
      });
    });
  });
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    return 1;
  }

  await rm(OUT, { recursive: true, force: true });
  await mkdir(join(OUT, 'node_modules/@soroe'), { recursive: true });
  // `@soroe/soroe` resolves to this repository, as an installed package would
  await symlink(ROOT, join(OUT, 'node_modules/@soroe/soroe'), 'dir');
  const uses = (name: string): boolean =>
    [...projects.values()].flat().some(({ body }) => body.includes(`@soroe/${name}/`));
  // The charts, the map, the PDF viewer, the Office viewers, the street map and the diagram editor read the provider of Soroe UI, and Markdown its tokens, so they come with it
  if (
    uses('ui') ||
    uses('charts') ||
    uses('maps') ||
    uses('markdown') ||
    uses('pdf') ||
    uses('model') ||
    uses('code') ||
    uses('office') ||
    uses('street-map') ||
    uses('diagram')
  ) {
    // サイトの設定も parseBlocks を読むので、型を束ねる道具はここまで読まない
    const { packUi } = await import('../packages/ui/pack');
    await packUi(join(OUT, 'node_modules/@soroe/ui'));
  }
  if (uses('icons')) {
    const { packIcons } = await import('../packages/icons/pack');
    await packIcons(join(OUT, 'node_modules/@soroe/icons'));
  }
  if (uses('markdown')) {
    const { packMarkdown } = await import('../packages/markdown/pack');
    await packMarkdown(join(OUT, 'node_modules/@soroe/markdown'));
  }
  if (uses('maps')) {
    const { packMaps } = await import('../packages/maps/pack');
    await packMaps(join(OUT, 'node_modules/@soroe/maps'));
  }
  if (uses('charts')) {
    const { packCharts } = await import('../packages/charts/pack');
    await packCharts(join(OUT, 'node_modules/@soroe/charts'));
  }
  if (uses('office')) {
    const { packOffice } = await import('../packages/office/pack');
    await packOffice(join(OUT, 'node_modules/@soroe/office'));
  }
  if (uses('pdf')) {
    const { packPdf } = await import('../packages/pdf/pack');
    await packPdf(join(OUT, 'node_modules/@soroe/pdf'));
  }
  if (uses('model')) {
    const { packModel } = await import('../packages/model/pack');
    await packModel(join(OUT, 'node_modules/@soroe/model'));
  }
  if (uses('code')) {
    const { packCode } = await import('../packages/code/pack');
    await packCode(join(OUT, 'node_modules/@soroe/code'));
  }
  if (uses('street-map')) {
    const { packStreetMap } = await import('../packages/street-map/pack');
    await packStreetMap(join(OUT, 'node_modules/@soroe/street-map'));
  }
  if (uses('diagram')) {
    const { packDiagram } = await import('../packages/diagram/pack');
    await packDiagram(join(OUT, 'node_modules/@soroe/diagram'));
  }
  // oxlint-disable-next-line no-restricted-syntax -- プロジェクトは多く、並べると写すファイルで詰まるので 1 つずつ作る
  for (const [key, snippets] of projects) {
    const dir = join(OUT, key);
    await cp(FIXTURE, dir, { recursive: true });
    await rm(join(dir, 'README.md'));
    await Bun.write(join(dir, 'package.json'), Bun.file(join(FIXTURE, 'package.fixture.json')));
    await rm(join(dir, 'package.fixture.json'));
    // oxlint-disable-next-line no-restricted-syntax -- 同じ file= の後のブロックが前を上書きするので、書いた順に置く
    for (const s of snippets) {
      const target = join(dir, s.attrs.get('file') ?? '');
      await mkdir(dirname(target), { recursive: true });
      await Bun.write(target, s.body);
      if (s.attrs.has('live')) {
        const name = basename(target, '.tsx');
        await Bun.write(join(dirname(target), `${name}.stories.tsx`), liveStory(name));
      }
    }
    // What `bun add -d @fontsource-variable/noto-sans-jp` does in the docs (a dependency of site/)
    if (snippets.some((s) => s.body.includes(`./node_modules/${FONT_PACKAGE}`))) {
      await cp(join(ROOT, 'node_modules', FONT_PACKAGE), join(dir, 'node_modules', FONT_PACKAGE), {
        recursive: true,
      });
    }
    // What `bunx msw init public` does in the docs: MSW's service worker in the static folder
    if (snippets.some((s) => s.body.includes('@soroe/soroe/addons/msw'))) {
      await cp(
        join(ROOT, 'node_modules/msw/lib/mockServiceWorker.js'),
        join(dir, 'public/mockServiceWorker.js'),
      );
    }
  }
  await Bun.write(
    join(OUT, 'tsconfig.json'),
    JSON.stringify(
      {
        extends: '../../tsconfig.json',
        compilerOptions: {
          noUnusedLocals: false,
          // next is not installed here: its modules are typed by the mocks the Next.js plugin swaps in
          paths: {
            ...Object.fromEntries(
              ['link', 'navigation', 'image', 'headers'].map((m) => [
                `next/${m}`,
                [
                  `../../src/frameworks/nextjs/mocks/${m}${m === 'link' || m === 'image' ? '.tsx' : '.ts'}`,
                ],
              ]),
            ),
            // SvelteKit の .svelte-kit/tsconfig.json が持つもの（@sveltejs/kit は入れていない）
            '$app/state': ['../../src/frameworks/sveltekit/mocks/state.svelte.ts'],
            '$app/navigation': ['../../src/frameworks/sveltekit/mocks/navigation.ts'],
          },
        },
        include: ['**/*', '*/.soroe/*'],
        exclude: ['node_modules', '**/catalog-static', '**/mockServiceWorker.js'],
      },
      null,
      2,
    ),
  );

  const count = [...projects.values()].reduce((n, s) => n + s.length, 0);
  process.stdout.write(
    `docs: ${String(count)} samples in ${String(projects.size)} projects (${String(unchecked)} marked nocheck)\n`,
  );
  if (!(await run(['bun', 'check', '--no-script', '-p', OUT]))) return 1;

  let failed = 0;
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつビルドする。並べると CPU を取り合い、ログも混ざる
  for (const key of projects.keys()) {
    const dir = join(OUT, key);
    const cmd = runTests
      ? ['bun', CLI, 'test', '--cwd', dir]
      : ['bun', CLI, 'build', '--cwd', dir, '-o', join(dir, 'catalog-static')];
    let ok = await run(cmd, dir);
    // Samples of unit tests (portable stories, bun test) run too
    const tests = await Array.fromAsync(new Bun.Glob('**/*.test.{ts,tsx}').scan({ cwd: dir }));
    if (ok && runTests && tests.length > 0) ok = await run(['bun', 'test'], dir);
    if (!ok) {
      console.error(`docs: ${runTests ? 'test' : 'build'} failed in ${relative(ROOT, dir)}`);
      failed += 1;
    }
  }
  process.stdout.write(
    `docs: ${String(projects.size - failed)} of ${String(projects.size)} projects passed ${runTests ? 'test' : 'build'}\n`,
  );
  return failed === 0 ? 0 : 1;
}

if (import.meta.main) process.exitCode = await main();

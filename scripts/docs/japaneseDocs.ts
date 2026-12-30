/**
 * docs/ja の文章を、yomiyasu（.claude/skills/yomiyasu）の検査にかける。
 *
 * - `mise run docs:ja`: main から変えた docs/ja のページを見直す。ページ（docs/ja/faq.md など）を渡せば、そのページ
 * - `mise run lint:ja`: 全ページを、下の GATE の規則だけで調べて落とす（CI）
 *
 * 見直しでは、前からあるページは main の文章と比べて、意味が変わったかもしれない所も並べる。新しいページは英語の原文と照らす。
 * 出るのは見直すきっかけで、0 件にするのが目的ではない。推敲の決まりは docs/_translations.md。
 */
import { availableParallelism } from 'node:os';
import { join, relative, resolve } from 'node:path';

import { $ } from 'bun';

const ROOT = resolve(import.meta.dir, '../..');
const SCRIPTS = join(ROOT, '.claude/skills/yomiyasu/scripts');

/**
 * CI で落とす規則。yomiyasu の候補のほとんどは読んで決めるものなので、当たれば必ず直すと言い切れるものだけを置く。
 * 太字が表示されない書き方（重さが error の候補）でも落とす。
 */
const GATE = new Set([
  // 「次のとおり:」のように、文をコロンで終える
  'trailing_colon',
  // 表記のゆれ（.yomiyasu-words/flag-patterns.txt）
  'project_term',
]);

type Finding = { rule: string; line: number; severity: string; message: string; snippet: string };

/** yomiyasu のスクリプトに文章を渡して、出力を受け取る。Python は標準ライブラリだけを使うので、入れておくのは python3 だけ */
async function yomiyasu(script: string, args: string[], input: string): Promise<string> {
  const child = Bun.spawn(['python3', join(SCRIPTS, script), ...args], {
    cwd: ROOT,
    stdin: new Blob([input]),
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [result, problem, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code !== 0) throw new Error(`${script} が動かなかった\n${result}${problem}`);
  return result;
}

/** main から変えたページ。まだコミットしていないものと、git に足していないものも入る */
async function changedPages(base: string): Promise<string[]> {
  const pages = ':(glob)docs/ja/**/*.md';
  const edited = await $`git diff --name-only --diff-filter=ACMR ${base} -- ${pages}`
    .cwd(ROOT)
    .text();
  const added = await $`git ls-files --others --exclude-standard -- ${pages}`.cwd(ROOT).text();
  return `${edited}${added}`.split('\n').filter(Boolean);
}

/** 1 ページを検査した結果。前の文章があればそれと、無ければ英語の原文と比べる */
async function review(page: string, base: string): Promise<string> {
  const before = await $`git show ${`${base}:${page}`}`.cwd(ROOT).nothrow().quiet();
  const source =
    before.exitCode === 0
      ? `<<<yomiyasu:original>>>\n${before.text()}`
      : `<<<yomiyasu:material>>>\n${await Bun.file(join(ROOT, page.replace('docs/ja/', 'docs/'))).text()}`;
  const input = `${source}\n<<<yomiyasu:final>>>\n${await Bun.file(join(ROOT, page)).text()}`;
  // 記録（.yomiyasu/）は残さない
  const args = ['run', '--stdin', '--no-record', '--doc-type', 'manual', '--stance=説明'];
  const result = await yomiyasu('yomiyasu_check.py', [...args, '--fact-gaps'], input);
  return `\n=== ${page}\n${result.trim()}`;
}

/** GATE に当たった行。目次（README.md）は「項目: 子の項目」を 2 行に分けて書くので、行末のコロンを見ない */
async function gate(page: string): Promise<string[]> {
  const text = await Bun.file(join(ROOT, page)).text();
  const output = await yomiyasu('yomiyasu_lint.py', ['--json', '--doc-type', 'manual', '-'], text);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同じリポジトリに写した yomiyasu の出力（形式 2）
  const { findings } = JSON.parse(output) as { findings: Finding[] };
  return findings
    .filter(({ rule, severity }) => GATE.has(rule) || severity === 'error')
    .filter(({ rule }) => !(rule === 'trailing_colon' && page.endsWith('/README.md')))
    .map(({ line, message, snippet }) => `${page}:${line} ${message}\n  > ${snippet}`);
}

async function lint(): Promise<void> {
  const pages = await Array.fromAsync(new Bun.Glob('docs/ja/**/*.md').scan({ cwd: ROOT }));
  const queue = pages.toSorted();
  const found: string[][] = queue.map(() => []);
  // Python の起動がほとんどの時間なので、CPU の数だけ並べる
  let next = 0;
  const work = async (): Promise<void> => {
    const index = next;
    next += 1;
    const page = queue[index];
    if (page === undefined) return;
    found[index] = await gate(page);
    await work();
  };
  await Promise.all(Array.from({ length: availableParallelism() }, work));
  const problems = found.flat();
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log(`docs/ja の ${queue.length} ページに、直す所は無い`);
}

async function reviewPages(paths: string[]): Promise<void> {
  const forked = await $`git merge-base origin/main HEAD`.cwd(ROOT).text();
  const base = forked.trim();
  const named = paths.map((path) => relative(ROOT, resolve(path)));
  const outside = named.filter((path) => !/^docs\/ja\/.+\.md$/u.test(path));
  if (outside.length > 0) {
    console.error(`docs/ja のページではない: ${outside.join('、')}`);
    process.exit(1);
  }
  const pages = named.length > 0 ? named : await changedPages(base);
  if (pages.length === 0) console.log('main から変えた docs/ja のページは無い');
  // 1 ページずつ検査する（全ページを名指ししても、Python を一度に何十も起こさない）
  const results = await Array.fromAsync(pages, (page) => review(page, base));
  console.log(results.join('\n'));
}

const paths = process.argv.slice(2);
const run = paths[0] === '--lint' ? lint : reviewPages;
await run(paths);

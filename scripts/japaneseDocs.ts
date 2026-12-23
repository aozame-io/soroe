/**
 * docs/ja の文章を、yomiyasu（.claude/skills/yomiyasu）の検査にかける（`mise run docs:ja`）。
 *
 * - 引数なし: main から変えた docs/ja のページ
 * - 引数にページ（docs/ja/faq.md など）: そのページ
 *
 * 前からあるページは main の文章と比べて、意味が変わったかもしれない所も並べる。新しいページは英語の原文と照らす。
 * 出るのは見直すきっかけで、0 件にするのが目的ではない。推敲の決まりは docs/_translations.md。
 */
import { join, relative, resolve } from 'node:path';

import { $ } from 'bun';

const ROOT = resolve(import.meta.dir, '..');
const CHECK = join(ROOT, '.claude/skills/yomiyasu/scripts/yomiyasu_check.py');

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
  // 記録（.yomiyasu/）は残さない。Python は標準ライブラリだけを使うので、入れておくものは python3 だけ
  const args = ['--no-record', '--doc-type', 'manual', '--stance=説明', '--fact-gaps'];
  const child = Bun.spawn(['python3', CHECK, 'run', '--stdin', ...args], {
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
  if (code !== 0) throw new Error(`${page} を検査できなかった\n${result}${problem}`);
  return `\n=== ${page}\n${result.trim()}`;
}

const forked = await $`git merge-base origin/main HEAD`.cwd(ROOT).text();
const base = forked.trim();
const named = process.argv.slice(2).map((path) => relative(ROOT, resolve(path)));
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

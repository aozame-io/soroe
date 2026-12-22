/**
 * docs/ の訳（docs/ja・docs/zh）の具合を見る（`mise run docs:translated`）。
 *
 * - 引数なし: まだ無い訳と、原文が変わって古くなった訳を並べる
 * - 引数に訳のページ（docs/ja/faq.md など）: 今の原文から訳し直した、という印を付ける
 *
 * サイトのビルド（scripts/site.ts）も、ここの検査で訳の食い違いを見る。
 * 訳し方の決まりは docs/_translations.md。
 */
import { join, relative, resolve } from 'node:path';

import { englishPages, readSidebar } from '../site/docs';
import { LOCALES, translationOf } from '../site/locales';
import { PARTS, partOf } from '../site/parts';
import { isCurrent, stamp } from '../site/translations';
import { DESCRIPTIONS } from '../site/ui/markdown';
import { describeUi } from '../site/ui/props';
import { parseBlocks } from './docsSnippets';

const DOCS = resolve(import.meta.dir, '../docs');

const read = (page: string): Promise<string> => Bun.file(join(DOCS, page)).text();

type Report = {
  /** 直すまでサイトを出さない食い違い */
  problems: string[];
  /** 知らせるだけのもの。原文を足す・直す PR を、訳が無いからと止めない */
  notices: string[];
  /** 今の原文から訳したページ（docs/ からのパス） */
  current: string[];
};

const codeOf = (page: string, text: string): string =>
  JSON.stringify(parseBlocks(page, text).map(({ lang, attrs, body }) => [lang, [...attrs], body]));

/** 目次。サイトのページではないが、サイドバーの元なので訳す */
const TOCS = PARTS.map((part) => `${part}README.md`);
/** 目次に出ないページ。トップページと、目次そのもの */
const UNLISTED = new Set([...PARTS.map((part) => `${part}index.md`), ...TOCS]);

/** 1 つの言語の訳を、原文と見比べる */
async function inspect(code: string, english: readonly string[]): Promise<Report> {
  const report: Report = { problems: [], notices: [], current: [] };
  const files = await Array.fromAsync(new Bun.Glob('**/*.md').scan({ cwd: join(DOCS, code) }));
  const translated = new Set(files.map((file) => file.replaceAll('\\', '/')));
  for (const page of translated) {
    if (!english.includes(page)) {
      report.problems.push(`docs/${code}/${page} の原文 docs/${page} が無い`);
    }
  }

  const sidebars = await Promise.all(PARTS.map((part) => readSidebar(DOCS, part, code)));
  const listed = new Set(
    sidebars.flat().flatMap(({ items }) => items.map(({ link }) => link.slice(code.length + 2))),
  );
  for (const page of listed) {
    if (!translated.has(page)) {
      report.problems.push(
        `docs/${code}/${partOf(page)}README.md の ${page} が docs/${code}/ に無い`,
      );
    }
  }
  const checked = await Promise.all(
    english.map(async (page) => {
      if (!translated.has(page)) return { page, state: 'missing' } as const;
      const [source, text] = await Promise.all([read(page), read(`${code}/${page}`)]);
      if (!isCurrent(source, text)) return { page, state: 'outdated' } as const;
      const same = codeOf(page, source) === codeOf(page, text);
      return { page, state: same ? 'current' : 'code' } as const;
    }),
  );
  for (const { page, state } of checked) {
    const path = `docs/${code}/${page}`;
    if (state === 'missing') report.notices.push(`${path} がまだ無い`);
    if (state === 'outdated') report.notices.push(`${path} の訳が古い（原文が変わった）`);
    if (state === 'code') report.problems.push(`${path} のコードが原文と違う（コードは訳さない）`);
    if (state === 'current') report.current.push(`${code}/${page}`);
    if (state !== 'missing' && !UNLISTED.has(page) && !listed.has(page)) {
      report.problems.push(`${path} が目次（docs/${code}/${partOf(page)}README.md）に無い`);
    }
  }
  return report;
}

/** Soroe UI の props の説明のうち、ガイドの表に出ていて、訳がまだ無いもの（英語のまま出る）。部品のソースのコメントなので、直すと訳も変わる */
async function untranslatedProps(pages: readonly string[]): Promise<string[]> {
  const known = describeUi();
  const texts = await Promise.all(
    pages.filter((page) => page.startsWith('ui/')).map((page) => Bun.file(join(DOCS, page)).text()),
  );
  const names = Array.from(
    texts.join('\n').matchAll(/^<!-- props: (?<names>[\w ]+) -->/gmu),
    ({ groups }) => groups?.['names']?.split(' ') ?? [],
  ).flat();
  const used = names
    .flatMap((name) => known.get(name)?.props ?? [])
    .map((prop) => prop.description);
  // `Copy` のような、コードだけの説明は訳さない
  const all = new Set(used.filter((text) => text.replaceAll(/`[^`]*`/gu, '').trim() !== ''));
  return Object.entries(DESCRIPTIONS).flatMap(([code, translated]) =>
    [...all]
      .filter((text) => !(text in translated))
      .map((text) => `site/ui/props${code === 'ja' ? 'Ja' : 'Zh'}.ts に訳が無い: ${text}`),
  );
}

export async function inspectTranslations(): Promise<Report> {
  const english = [...TOCS, ...(await englishPages(DOCS))];
  const reports = await Promise.all(Object.keys(LOCALES).map((code) => inspect(code, english)));
  return {
    problems: reports.flatMap(({ problems }) => problems),
    notices: [...reports.flatMap(({ notices }) => notices), ...(await untranslatedProps(english))],
    current: reports.flatMap(({ current }) => current),
  };
}

/**
 * 訳の見出しの id が原文と揃っているか、ビルドした HTML で比べる。揃っていないと、
 * ほかのページからの `#…` のリンクと、言語を切り替えたときの位置が合わない。
 */
export async function headingProblems(current: readonly string[], dist: string): Promise<string[]> {
  const ids = async (page: string): Promise<string> => {
    const html = await Bun.file(join(dist, page.replace(/\.md$/u, '.html'))).text();
    return (html.match(/<h[2-6] id="[^"]+"/gu) ?? []).join('\n');
  };
  const found = await Promise.all(
    current
      .filter((page) => !page.endsWith('README.md'))
      .map(async (page) => {
        const [source, translation] = await Promise.all([
          ids(translationOf(page)?.source ?? page),
          ids(page),
        ]);
        return source === translation ? [] : [`docs/${page} の見出しの {#id} が原文と揃っていない`];
      }),
  );
  return found.flat();
}

async function main(paths: string[]): Promise<void> {
  for (const path of paths) {
    const page = relative(DOCS, resolve(path)).replaceAll('\\', '/');
    const source = translationOf(page)?.source;
    if (source === undefined) throw new Error(`${path} は訳のページではない（docs/<言語>/…）`);
    // oxlint-disable-next-line no-await-in-loop -- 数ページなので並べない
    await Bun.write(join(DOCS, page), stamp(await read(source), await read(page)));
  }
  if (paths.length > 0) return;
  const { problems, notices } = await inspectTranslations();
  for (const line of [...problems, ...notices]) console.log(line);
  if (problems.length + notices.length === 0) console.log('訳は全部そろっている');
}

if (import.meta.main) await main(process.argv.slice(2));

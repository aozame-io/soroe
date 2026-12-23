/**
 * The 404 of the dev server and of `soroe preview`, for someone who opened a wrong address in a
 * browser. One file with nothing to load, in the look of the catalog. Scripts, stylesheets and
 * `fetch` still get the plain `Not found`.
 */
import { join } from 'node:path';

import { errorArtSvg } from '#ui/errorArt';

import { ownPath, PACKAGE_ROOT } from '../ownPaths';
import { FIRST_PAINT } from './managerHtml';

const TOKENS = ['base', 'purpose', 'scheme'].map((name) =>
  join(PACKAGE_ROOT, 'packages/ui/src/tokens', `${name}.css`),
);
const PAGE_CSS = ownPath('#internal/build/notFoundPage.css');

type Words = { title: string; text: (path: string) => string; link: string };

const WORDS: Readonly<Record<'en' | 'ja' | 'zh', Words>> = {
  en: {
    title: 'Page not found',
    text: (path) => `Nothing is served at ${path}. The address may be wrong, or the file is gone.`,
    link: 'Open the catalog',
  },
  ja: {
    title: 'ページが見つかりません',
    text: (path) =>
      `${path} では何も配っていません。アドレスが違うか、ファイルが無くなった可能性があります。`,
    link: 'カタログを開く',
  },
  zh: {
    title: '找不到页面',
    text: (path) => `${path} 没有可提供的内容。地址可能有误，或者文件已不存在。`,
    link: '打开目录',
  },
};

const escapeHtml = (s: string): string =>
  s.replaceAll(/[&<>"']/gu, (c) => `&#${String(c.codePointAt(0) ?? 0)};`);

/** The first language of `Accept-Language` that the page has, else English. */
export function pageLanguage(acceptLanguage: string | null): 'en' | 'ja' | 'zh' {
  for (const part of (acceptLanguage ?? '').split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (code === 'en' || code === 'ja' || code === 'zh') return code;
  }
  return 'en';
}

/** Whether the request is a person opening a page, and not a script or a stylesheet being loaded. */
export const wantsPage = (req: Request): boolean =>
  req.method === 'GET' && (req.headers.get('accept') ?? '').includes('text/html');

let css: Promise<string> | undefined;

/** The tokens and the styles of the page as one text. Read once: they stay the same while the server runs. */
async function readCss(): Promise<string> {
  const all = await Promise.all([...TOKENS, PAGE_CSS].map((file) => Bun.file(file).text()));
  return all.join('\n').replaceAll(/@import[^;]+;\n?/gu, '');
}

/** The page as text. `path` is what was asked for, shown as written. */
export async function notFoundHtml(path: string, language: 'en' | 'ja' | 'zh'): Promise<string> {
  css ??= readCss();
  const words = WORDS[language];
  const shown = `<code>${escapeHtml(path)}</code>`;
  return `<!doctype html>
<html lang="${language === 'zh' ? 'zh-Hans' : language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${words.title}</title>
<script>${FIRST_PAINT}</script>
<style>${await css}</style>
</head>
<body>
${errorArtSvg('notFound')}
<p class="code">404</p>
<h1>${words.title}</h1>
<p class="text">${words.text(shown)}</p>
<a href="/">${words.link}</a>
</body>
</html>`;
}

/** The answer for what is not there: the page for a browser, a word for everything else. */
export async function notFound(req: Request, path: string): Promise<Response> {
  if (!wantsPage(req)) return new Response('Not found', { status: 404 });
  const html = await notFoundHtml(path, pageLanguage(req.headers.get('accept-language')));
  return new Response(html, {
    status: 404,
    headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' },
  });
}

/** The 404 page of the servers: who gets it, in which language, and that it loads nothing else. */
import { afterAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ERROR_ART } from '#ui/errorArt';

import { notFound, notFoundHtml, pageLanguage, wantsPage } from '../../src/build/notFoundPage';
import { serveDir, serverUrl } from '../../src/build/serveStatic';

const asPage = { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' };

describe('who gets the page', () => {
  test('a browser opening an address does; a script, a stylesheet, fetch and a POST do not', () => {
    expect(wantsPage(new Request('http://x/a', { headers: asPage }))).toBe(true);
    expect(wantsPage(new Request('http://x/a.js', { headers: { accept: '*/*' } }))).toBe(false);
    expect(wantsPage(new Request('http://x/a.css', { headers: { accept: 'text/css' } }))).toBe(
      false,
    );
    expect(wantsPage(new Request('http://x/a'))).toBe(false);
    expect(wantsPage(new Request('http://x/a', { method: 'POST', headers: asPage }))).toBe(false);
  });
  test('everything else keeps the plain answer, with the same status', async () => {
    const plain = await notFound(new Request('http://x/a.js'), '/a.js');
    expect(plain.status).toBe(404);
    expect(await plain.text()).toBe('Not found');
    const page = await notFound(new Request('http://x/a', { headers: asPage }), '/a');
    expect(page.status).toBe(404);
    expect(page.headers.get('content-type')).toBe('text/html;charset=utf-8');
    expect(page.headers.get('cache-control')).toBe('no-store');
    expect(await page.text()).toContain('<h1>Page not found</h1>');
  });
});

describe('the language', () => {
  test('is the first one of the browser that the page has, else English', () => {
    expect(pageLanguage('ja,en-US;q=0.9,en;q=0.8')).toBe('ja');
    expect(pageLanguage('fr-FR, zh-CN;q=0.8, ja;q=0.5')).toBe('zh');
    expect(pageLanguage('EN-gb')).toBe('en');
    expect(pageLanguage('fr, de')).toBe('en');
    expect(pageLanguage('')).toBe('en');
    expect(pageLanguage(null)).toBe('en');
  });
  test('each language has its own title, text and link, and says so in `lang`', async () => {
    const pages = await Promise.all(
      (['en', 'ja', 'zh'] as const).map((language) => notFoundHtml('/a', language)),
    );
    const titles = pages.map((html) => /<h1>(?<title>[^<]+)<\/h1>/u.exec(html)?.groups?.['title']);
    expect(titles).toEqual(['Page not found', 'ページが見つかりません', '找不到页面']);
    expect(
      pages.map((html) => /<html lang="(?<lang>[^"]+)"/u.exec(html)?.groups?.['lang']),
    ).toEqual(['en', 'ja', 'zh-Hans']);
    expect(
      new Set(pages.map((html) => />(?<link>[^<]+)<\/a>/u.exec(html)?.groups?.['link'])).size,
    ).toBe(3);
  });
});

describe('the page', () => {
  test('shows the address as it was written, and nothing in it becomes HTML', async () => {
    const html = await notFoundHtml('/a<img src=x onerror=alert(1)>&"\'', 'en');
    expect(html).toContain('<code>/a&#60;img src=x onerror=alert(1)&#62;&#38;&#34;&#39;</code>');
    expect(html).not.toContain('<img');
  });
  test('is one file: the tokens and the styles are in it, and it loads nothing', async () => {
    const html = await notFoundHtml('/a', 'en');
    expect(html).toContain('--soroe-base-gray-0:');
    expect(html).toContain('[data-soroe-theme="dark"]');
    expect(html).toContain('min-height: 100dvh');
    expect(html).not.toMatch(/@import|<link|src=|url\(/u);
    expect(html).toContain('<a href="/">Open the catalog</a>');
    expect(html).toContain('<p class="code">404</p>');
  });
  test('has the drawing of a missing page, hidden from screen readers', async () => {
    const html = await notFoundHtml('/a', 'en');
    const shapes = /<svg[^>]+aria-hidden="true">(?<shapes>.+?)<\/svg>/u.exec(html)?.groups?.[
      'shapes'
    ];
    expect(shapes?.match(/<(?:rect|circle|path|line) /gu)?.length).toBe(ERROR_ART.notFound.length);
  });
});

describe('`soroe preview`', () => {
  const root = join(tmpdir(), `soroe-404-${process.pid}`);
  afterAll(() => rm(root, { recursive: true, force: true }));

  test('answers a wrong address with the page, and a missing file with the word', async () => {
    await Bun.write(join(root, 'index.html'), '<h1>ok</h1>');
    const server = serveDir(root, { port: 0, hostname: '127.0.0.1' });
    try {
      const url = serverUrl(server);
      const [page, file, home] = await Promise.all([
        fetch(`${url}old/page`, { headers: { ...asPage, 'accept-language': 'ja' } }),
        fetch(`${url}assets/gone.js`),
        fetch(url, { headers: asPage }),
      ]);
      expect(page.status).toBe(404);
      const html = await page.text();
      expect(html).toContain('<code>/old/page</code>');
      expect(html).toContain('カタログを開く');
      expect(file.status).toBe(404);
      expect(await file.text()).toBe('Not found');
      expect(await home.text()).toBe('<h1>ok</h1>');
    } finally {
      await server.stop(true);
    }
  });
});

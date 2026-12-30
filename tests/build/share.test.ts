/** `share`: the pages that other sites read for a link to a story, and their pictures (real Chrome). */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildStatic } from '../../src/server/build/static';
import { writeSharePictures } from '../../src/server/runner/sharePictures';
import { toShare } from '../../src/shared/options/share';
import { warmChrome } from '../support/chrome';

warmChrome();

let dir: string;
const out: string[] = [];
const URL_OF = 'https://ui.example.com/catalog/';

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-share-test-'));
  await Bun.write(
    join(dir, 'src/Button.stories.js'),
    `export default { title: 'Forms/"Button" <b>', id: 'button' };
export const Primary = { render: () => '<button style="padding:8px">Go</button>' };
export const Broken = { render: () => { throw new Error('render broke'); } };`,
  );
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const build = (name: string, share?: { url: string; image?: string; pictures?: boolean }) =>
  buildStatic({
    cwd: dir,
    renderer: 'vanilla',
    title: 'Acme',
    outDir: join(dir, name),
    share: toShare(share),
  });
const content = (html: string, property: string): string | undefined =>
  new RegExp(`property="${property}" content="(?<v>[^"]*)"`, 'u').exec(html)?.groups?.['v'];

describe('the option', () => {
  test.each([
    ['https://ui.example.com', 'https://ui.example.com/'],
    ['https://ui.example.com/a/index.html?path=/x#y', 'https://ui.example.com/a/'],
    ['http://localhost:6006/a', 'http://localhost:6006/a/'],
  ])('%s is the folder %s', (url, folder) => {
    expect(toShare({ url })).toEqual({ url: folder, pictures: false });
  });

  test('without an address it is off, so that a variable can turn it on', () => {
    expect([toShare(undefined), toShare({ url: undefined }), toShare({ url: '' })]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  test.each(['ui.example.com', '/catalog', 'ftp://ui.example.com'])('%s is refused', (url) => {
    expect(() => toShare({ url })).toThrow('`share.url` has to be the whole address');
  });

  test('a picture of the catalog itself goes by its place in the catalog', () => {
    expect(toShare({ url: URL_OF, image: 'share.png' })?.image).toBe(`${URL_OF}share.png`);
  });
});

describe('the build', () => {
  test('has none of it by default', async () => {
    const { files } = await build('plain');
    expect(files.filter((file) => file.startsWith('share/'))).toEqual([]);
    expect(await Bun.file(join(dir, 'plain/index.html')).text()).not.toContain('og:');
  });

  test('has a page for each story, which says what it is and leads into the catalog', async () => {
    const { files } = await build('pages', { url: URL_OF, image: 'share.png' });
    expect(files).toContain('share/button--primary.html');
    const html = await Bun.file(join(dir, 'pages/share/button--primary.html')).text();
    expect(content(html, 'og:title')).toBe('&quot;Button&quot; &lt;b>: Primary');
    expect(content(html, 'og:url')).toBe(`${URL_OF}share/button--primary.html`);
    expect(content(html, 'og:site_name')).toBe('Acme');
    expect(content(html, 'og:image')).toBe(`${URL_OF}share.png`);
    expect(html).toContain('location.replace("../?path=/story/button--primary"');
    expect(html).not.toContain('<b>');
    const index = await Bun.file(join(dir, 'pages/index.html')).text();
    expect(content(index, 'og:url')).toBe(URL_OF);
    expect(content(index, 'og:title')).toBe('Acme');
  });

  test('takes a picture of each story; one that fails is named and keeps its page', async () => {
    const built = await build('pictures', { url: URL_OF, pictures: true });
    if (built.share === undefined) throw new Error('the build says nothing of `share`');
    out.length = 0;
    expect(await writeSharePictures({ ...built, share: built.share })).toEqual(['button--broken']);
    expect(out.join('\n')).toContain('button--broken');
    const file = (name: string) => Bun.file(join(dir, 'pictures/share', name));
    const png = new DataView(await file('button--primary.png').arrayBuffer());
    expect([png.getUint32(16), png.getUint32(20)]).toEqual([1200, 630]);
    const html = await file('button--primary.html').text();
    expect(content(html, 'og:image')).toBe(`${URL_OF}share/button--primary.png`);
    expect(content(html, 'og:image:width')).toBe('1200');
    expect(await file('button--broken.png').exists()).toBe(false);
    expect(await file('button--broken.html').text()).not.toContain('og:image');
  }, 60_000);
});

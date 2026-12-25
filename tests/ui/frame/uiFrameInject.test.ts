/** What the page around puts into the page in a frame: CSS, the theme, and functions to run there. */
import { afterAll, afterEach, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test';

import { setupDom, waitFor } from '../../dom';
import { code, frameLike, kept, pair, windowLike } from './frameEnds';

setupDom();
// happy-dom loads no page into an iframe, and says so on the console each time
beforeAll(() => {
  spyOn(console, 'error').mockImplementation(() => undefined);
});
afterAll(() => {
  mock.restore();
});
const ui = await import('../../../packages/ui/jsx/index');
const { connectFrame, connectParent, frameScript } =
  await import('../../../packages/ui/jsx/lib/frameChannel');
const { codeOf, htmlWith, putStyle, runIn, takenMethods, tokenNames, themeText } =
  await import('../../../packages/ui/jsx/lib/frameInject');

const put = (kind: string): string | null | undefined =>
  document.querySelector(`style[data-soroe-frame="${kind}"]`)?.textContent;
afterEach(() => {
  document.querySelectorAll('style[data-soroe-frame], style[data-test]').forEach((style) => {
    style.remove();
  });
  delete document.body.dataset['put'];
});

/** A document as the page in a frame has it once it has come. */
function pageLike(url = 'https://inside.example/page'): Document {
  const page = document.implementation.createHTMLDocument('inside');
  Object.defineProperty(page, 'URL', { value: url });
  Object.defineProperty(page, 'readyState', { value: 'complete', configurable: true });
  Object.defineProperty(page, 'defaultView', { value: globalThis });
  return page;
}
const readableFrame = (page: Document, src = 'https://inside.example/page'): HTMLIFrameElement => {
  const el = frameLike(windowLike().win, { src });
  Object.defineProperty(el, 'contentDocument', { value: page });
  return el;
};

describe('a function for the page inside', () => {
  test('goes as its source with its arguments as JSON, and gives what it returns', () => {
    const add = (a: number, b: { more: number[] }): number => a + (b.more[0] ?? 0);
    expect(runIn(globalThis, codeOf(add, [1, { more: [2] }]))).toBe(3);
    expect(runIn(globalThis, frameScript((text: string) => `<${text}>`, '</script>').code)).toBe(
      '<</script>>',
    );
    expect(runIn(globalThis, frameScript(() => typeof document).code)).toBe('object');
    expect(
      runIn(
        globalThis,
        codeOf((value?: string) => value ?? 'none', [undefined]),
      ),
    ).toBe('none');
  });
});

describe('HTML with what is put into it', () => {
  test('nothing to put in leaves it as it is', () => {
    expect(htmlWith('<p>Hi</p>', {})).toBe('<p>Hi</p>');
    expect(htmlWith('<p>Hi</p>', { css: '', scripts: [] })).toBe('<p>Hi</p>');
  });
  test('the theme comes first, the CSS after the page, the scripts last', () => {
    const script = frameScript((name: string) => name, 'a');
    expect(
      htmlWith('<p>Hi</p>', { css: 'p{color:red}', theme: ':root{}', scripts: [script] }),
    ).toBe(
      `<style data-soroe-frame="theme">:root{}</style><p>Hi</p><style data-soroe-frame="css">p{color:red}</style><script>${script.code}</script>`,
    );
  });
  test('a doctype stays the first thing of the page, however it is written', () => {
    expect(htmlWith(' <!DOCTYPE html>\n<p>Hi</p>', { theme: 'p{}' })).toBe(
      ' <!DOCTYPE html><style data-soroe-frame="theme">p{}</style>\n<p>Hi</p>',
    );
  });
  test('no text can end the element it is in', () => {
    const script = frameScript((text: string) => text, '</script><p>out</p>');
    const html = htmlWith('', { css: 'p::after{content:"</style>"}', scripts: [script] });
    expect(html.match(/<\/style>/gu)).toHaveLength(1);
    expect(html.match(/<\/script>/gu)).toHaveLength(1);
    expect(runIn(globalThis, script.code.replaceAll('</', String.raw`<\/`))).toBe(
      '</script><p>out</p>',
    );
  });
});

describe('CSS put into a document', () => {
  test('is put in once, changed in place, and taken away again', () => {
    putStyle(document, 'css', 'p{color:red}');
    putStyle(document, 'css', 'p{color:red}');
    expect(put('css')).toBe('p{color:red}');
    putStyle(document, 'css', 'p{color:blue}');
    expect(document.querySelectorAll('style[data-soroe-frame="css"]')).toHaveLength(1);
    expect(put('css')).toBe('p{color:blue}');
    putStyle(document, 'css', '');
    putStyle(document, 'css', undefined);
    expect(put('css')).toBeUndefined();
  });
  test('the theme goes before everything else of the page, the CSS after it', () => {
    const own = document.createElement('style');
    own.dataset['test'] = 'own';
    document.head.append(own);
    putStyle(document, 'css', 'p{}');
    putStyle(document, 'theme', ':root{}');
    const order = [...document.head.querySelectorAll('style')].map(
      (style) => style.dataset['soroeFrame'] ?? 'own',
    );
    expect([order[0], order.at(-1)]).toEqual(['theme', 'css']);
  });
  test('a page without a head gets it into its root', () => {
    const page = document.implementation.createHTMLDocument('x');
    page.head.remove();
    putStyle(page, 'theme', ':root{}');
    expect(page.documentElement.querySelector('style')?.textContent).toBe(':root{}');
  });
});

describe('the theme for the page inside', () => {
  test('the tokens are the properties that begin with --soroe-, wherever the CSS has them', () => {
    const sheets = [
      {
        cssRules: [
          { style: ['color', '--soroe-b', '--other'] },
          { cssRules: [{ style: ['--soroe-a'] }] },
        ],
      },
      {
        get cssRules(): never {
          throw new Error('another origin');
        },
      },
      { cssRules: [{ style: ['--soroe-a'] }, 'not a rule', { style: 'no list' }] },
    ];
    expect(tokenNames({ styleSheets: sheets })).toEqual(['--soroe-a', '--soroe-b']);
  });
  test('it says light or dark and each value where the frame is', () => {
    const style = document.createElement('style');
    style.dataset['test'] = 'tokens';
    style.textContent = ':root{--soroe-test-size: 4px} .nowhere{--soroe-test-unset: 1px}';
    document.head.append(style);
    const text = themeText(document.documentElement);
    expect(text.startsWith(':root{color-scheme:')).toBe(true);
    expect(text).toContain('--soroe-test-size:4px');
    expect(text).not.toContain('--soroe-test-unset');
  });
});

describe('what a page takes', () => {
  test('nothing, unless it lists it', () => {
    expect(Object.keys(takenMethods([]))).toEqual([]);
    expect(Object.keys(takenMethods(['css', 'theme', 'scripts']))).toEqual([
      'soroe:css',
      'soroe:theme',
      'soroe:run',
    ]);
  });
  test('over the link, a page gets the CSS and the theme it takes, and runs what it takes', async () => {
    const { frame: el } = pair();
    const link = kept(connectFrame(el));
    kept(connectParent({ origin: '*', height: false, takes: ['css', 'theme', 'scripts'] }));
    const first = frameScript((title: string) => {
      document.body.dataset['put'] = title;
    }, 'put in');
    link.inject({ css: 'p{color:red}', theme: ':root{--soroe-x:1}', scripts: [first] });
    await waitFor(() => put('css') === 'p{color:red}' && document.body.dataset['put'] === 'put in');
    expect(put('theme')).toBe(':root{--soroe-x:1}');
    expect(await link.run((a: number, b: number) => a * b, 6, 7)).toBe(42);
    // The same page does not run a script again; CSS that changes is changed, and a new script runs
    delete document.body.dataset['put'];
    link.inject({ css: 'p{color:blue}', scripts: [first] });
    await waitFor(() => put('css') === 'p{color:blue}');
    expect(document.body.dataset['put']).toBeUndefined();
    const later = frameScript(() => {
      document.body.dataset['put'] = 'later';
    });
    link.inject({ css: 'p{color:blue}', scripts: [first, later] });
    await waitFor(() => document.body.dataset['put'] === 'later');
  });
  test('a page that takes nothing refuses all of it', async () => {
    const { frame: el } = pair();
    const link = kept(connectFrame(el));
    kept(connectParent({ origin: '*', height: false }));
    link.inject({
      css: 'p{}',
      theme: ':root{}',
      scripts: [
        frameScript(() => {
          document.body.dataset['put'] = 'x';
        }),
      ],
    });
    expect(await code(link.run(() => 1))).toBe('unknown');
    expect([put('css'), put('theme'), document.body.dataset['put']]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe('a page the app can read', () => {
  test('gets it into its document, and runs the scripts once for each page', async () => {
    const page = pageLike();
    const link = kept(connectFrame(readableFrame(page)));
    let runs = 0;
    Object.assign(globalThis, { countRun: () => (runs += 1) });
    const scripts = [
      frameScript(() => (globalThis as unknown as { countRun: () => void }).countRun()),
    ];
    link.inject({ css: 'p{}', theme: ':root{}', scripts });
    link.inject({ css: 'b{}', scripts });
    expect(page.querySelector('style[data-soroe-frame="css"]')?.textContent).toBe('b{}');
    expect(page.querySelector('style[data-soroe-frame="theme"]')).toBeNull();
    expect(runs).toBe(1);
    expect(await link.run((a: string) => a.toUpperCase(), 'in')).toBe('IN');
    expect(
      await code(
        link.run(() => {
          throw new Error('broken');
        }),
      ),
    ).toBe('failed');
  });
  test('the empty page an iframe has before its own, and a page still on its way, get nothing', () => {
    const empty = pageLike('about:blank');
    kept(connectFrame(readableFrame(empty))).inject({ css: 'p{}' });
    expect(empty.querySelector('style')).toBeNull();
    const loading = pageLike();
    Object.defineProperty(loading, 'readyState', { value: 'loading' });
    kept(connectFrame(readableFrame(loading))).inject({ css: 'p{}' });
    expect(loading.querySelector('style')).toBeNull();
    // A frame that was asked for an empty page has one
    const blank = pageLike('about:blank');
    kept(connectFrame(readableFrame(blank, 'about:blank'))).inject({ css: 'p{}' });
    expect(blank.querySelector('style')?.textContent).toBe('p{}');
  });
  test('a link without a frame keeps what is wanted for later', () => {
    const link = kept(ui.frameLink());
    link.inject({ css: 'p{}' });
    const page = pageLike();
    link.attach(readableFrame(page));
    link.inject({ css: 'p{}' });
    expect(page.querySelector('style')?.textContent).toBe('p{}');
  });
});

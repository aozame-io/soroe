/** Markdown as it is drawn from src/: which elements a text becomes, and what never gets on the page. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';

setupDom();
const { Markdown, MarkdownStyles } = await import('../src/index');
const { StyleTag } = await import('../src/styleTag');
const { decoded } = await import('../src/entities');
const { safeUrl } = await import('../src/url');

afterEach(clear);

const show = (text: string, props: object = {}): void => draw(Markdown, { text, ...props });
const html = (): string => one('.soroe-markdown').innerHTML;
const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);

describe('blocks', () => {
  test('headings keep their order from the level that is given, and stop at h6', () => {
    show('# One\n\n## Two\n\nSetext\n---\n\n###### Six');
    expect(all('h1, h2, h3, h4, h5, h6').map((el) => el.tagName)).toEqual(['H1', 'H2', 'H2', 'H6']);
    show('# One\n\n## Two\n\n###### Six', { headingLevel: 3 });
    expect(all('h1, h2, h3, h4, h5, h6').map((el) => el.tagName)).toEqual(['H3', 'H4', 'H6']);
    // The size is that of what was written, whatever the level in the page
    expect(one('h3').className).toBe('soroe-heading is-1');
  });

  test('the app can draw a block of code, and what it leaves alone is drawn as before', () => {
    const asked: unknown[] = [];
    const code = (text: string, language: string | undefined): string | undefined => {
      asked.push([text, language]);
      return language === 'ts' ? `mine: ${text}` : undefined;
    };
    show('```ts title="a"\nconst a = 1;\n```\n\n```\nplain\n```', { code });
    expect(asked).toEqual([
      ['const a = 1;', 'ts'],
      ['plain', undefined],
    ]);
    expect(html()).toStartWith('<div>mine: const a = 1;</div>');
    expect(texts('pre')).toEqual(['plain']);
  });

  test('a paragraph, a quote, a rule and lists that start where they say', () => {
    show('Words\n\n> Quoted\n>\n> twice\n\n***\n\n- a\n  - b\n\n3. c\n4. d');
    expect(texts('.soroe-markdown > p')).toEqual(['Words']);
    expect(texts('blockquote > p')).toEqual(['Quoted', 'twice']);
    expect(all('hr')).toHaveLength(1);
    expect(texts('ul ul > li')).toEqual(['b']);
    expect(one('ol').getAttribute('start')).toBe('3');
    show('1. a\n2. b');
    expect(one('ol').hasAttribute('start')).toBe(false);
    // Items with an empty line between them are paragraphs
    show('- a\n\n- b');
    expect(texts('li > p')).toEqual(['a', 'b']);
  });

  test('code is shown as typed, scrolls with the keyboard and names its language for a highlighter', () => {
    show('```ts title\nconst a = 1 < 2 && "&amp;";\n```\n\n    indented <b>');
    const [fenced, indented] = all('pre');
    expect(fenced?.getAttribute('tabindex')).toBe('0');
    expect(fenced?.textContent).toBe('const a = 1 < 2 && "&amp;";');
    expect(fenced?.querySelector('code')?.className).toBe('language-ts');
    expect(fenced?.querySelector('code')?.getAttribute('dir')).toBe('ltr');
    expect(indented?.textContent).toBe('indented <b>');
    expect(indented?.querySelector('code')?.hasAttribute('class')).toBe(false);
  });

  test('a table has column headers, its alignment, and a name to scroll it by', () => {
    show(
      '| Name | **Price** | Left |\n| --- | ---: | :-- |\n| Tea | 3 | a<br>b |\n| Milk | 2 | `c` |',
    );
    const scroll = one('[role="group"]');
    expect(scroll.getAttribute('aria-label')).toBe('Name, Price, Left');
    expect(scroll.getAttribute('tabindex')).toBe('0');
    expect(all('thead th').map((el) => el.getAttribute('scope'))).toEqual(['col', 'col', 'col']);
    expect(all('thead th').map((el) => el.className)).toEqual(['', 'is-right', 'is-left']);
    expect(texts('tbody tr')).toEqual(['Tea3ab', 'Milk2c']);
    expect(all('tbody td br')).toHaveLength(1);
    show('| Mid |\n| :-: |\n| x |');
    expect(one('td').className).toBe('is-center');
  });

  test('the box of a task cannot be pressed, and the words beside it are its name', () => {
    show('- [x] Done *now*\n- [ ] Open\n  - plain');
    const boxes = all('input');
    expect(boxes.map((box) => (box as HTMLInputElement).checked)).toEqual([true, false]);
    expect(boxes.every((box) => (box as HTMLInputElement).disabled)).toBe(true);
    expect(texts('label')).toEqual(['Done now', 'Open']);
    expect(all('li.is-task')).toHaveLength(2);
    expect(texts('li li')).toEqual(['plain']);
    // With an empty line between the items, the box is inside the paragraph
    show('- [x] Done\n\n  More\n\n- [ ] Open');
    expect(texts('li > p > label')).toEqual(['Done', 'Open']);
    expect(texts('li > p')).toEqual(['Done', 'More', 'Open']);
  });
});

describe('marks in a line', () => {
  test('emphasis, strikethrough, code, breaks and escapes', () => {
    show('**b** *i* ~~s~~ `x &amp; <y>` \\*no\\* a  \nb');
    expect(html()).toBe(
      '<p><strong>b</strong> <em>i</em> <del>s</del> <code class="soroe-code" dir="ltr">x &amp;amp; &lt;y&gt;</code> *no* a<br>b</p>',
    );
  });

  test('a line end is a space, or a break when asked', () => {
    show('a\nb');
    expect(all('br')).toHaveLength(0);
    show('a\nb', { breaks: true });
    expect(all('br')).toHaveLength(1);
  });

  test('a line end between two characters of Japanese or Chinese adds no space', () => {
    show('急須を温め、\nお湯を捨てる。\n茶葉 2 g\nを入れる\nand wait\nfor it');
    expect(one('p').textContent).toBe(
      '急須を温め、お湯を捨てる。茶葉 2 g\nを入れる\nand wait\nfor it',
    );
  });

  test('character references are read once, also in an address and a title', () => {
    show('&copy; &amp;lt; &#x41; &nope; [a](/p?x=1&amp;y=2 "T &amp; U")');
    expect(one('p').textContent).toBe('© &lt; A &nope; a');
    expect(one('a').getAttribute('href')).toBe('/p?x=1&y=2');
    expect(one('a').getAttribute('title')).toBe('T & U');
  });

  test('links: written, by reference and bare; in a new tab only when asked', () => {
    show('[a](https://a.example "A") [b][r] https://c.example me@d.example\n\n[r]: /b');
    expect(all('a').map((a) => a.getAttribute('href'))).toEqual([
      'https://a.example',
      '/b',
      'https://c.example',
      'mailto:me@d.example',
    ]);
    expect(one('a').getAttribute('title')).toBe('A');
    expect(one('a').hasAttribute('target')).toBe(false);
    show('[a](https://a.example)', { newTab: true });
    expect(one('a').getAttribute('target')).toBe('_blank');
    expect(one('a').getAttribute('rel')).toBe('noopener noreferrer');
  });

  test('a picture has its description without the marks, and waits until it is near', () => {
    show('![A *red* box](/box.png "Box")');
    const img = one('img');
    expect(img.getAttribute('src')).toBe('/box.png');
    expect(img.getAttribute('alt')).toBe('A red box');
    expect(img.getAttribute('title')).toBe('Box');
    expect(img.getAttribute('loading')).toBe('lazy');
  });

  test('without pictures, each is a link with its description, and one without a description is nothing', () => {
    show('![A box](https://t.example/box.png) ![](https://t.example/pixel.gif)', { images: false });
    expect(all('img')).toHaveLength(0);
    expect(all('a').map((a) => [a.getAttribute('href'), a.textContent])).toEqual([
      ['https://t.example/box.png', 'A box'],
    ]);
  });
});

describe('a text from anybody', () => {
  test('HTML is shown as written and makes no element; a comment says nothing', () => {
    show(
      'a <b onclick="x()">c</b> <!-- hidden --> d\n\n<script>alert(1)</script>\n\n<div>\n<img src=x onerror=alert(1)>\n</div>\n\n<!-- gone -->',
    );
    expect(all('b, script, img, .soroe-markdown div')).toHaveLength(0);
    expect(one('p').textContent).toBe('a <b onclick="x()">c</b>  d');
    expect(texts('.soroe-written')).toEqual([
      '<script>alert(1)</script>',
      '<div>\n<img src=x onerror=alert(1)>\n</div>',
    ]);
    expect(html()).not.toContain('hidden');
    expect(html()).not.toContain('gone');
  });

  test('a link or a picture that could run something is only its words', () => {
    show(
      '[a](javascript:alert(1)) [b](JaVaScRiPt:alert(1)) [c](data:text/html,x) [d](vbscript:x) [e](&#x6A;avascript:alert(1)) ![f](javascript:alert(1)) ![g](data:image/svg+xml,x) <javascript:alert(1)>',
    );
    expect(all('a, img')).toHaveLength(0);
    expect(one('p').textContent).toContain('a b c d e f g');
    show('![f](javascript:alert(1))', { images: false });
    expect(all('a')).toHaveLength(0);
  });

  test('an address is the one the browser will read', () => {
    expect(safeUrl('  https://a.example ', 'link')).toBe('https://a.example');
    expect(safeUrl('java\tscript:alert(1)', 'link')).toBeUndefined();
    expect(safeUrl('\u0001javascript:alert(1)', 'link')).toBeUndefined();
    expect(safeUrl('/a:b', 'link')).toBe('/a:b');
    expect(safeUrl('#top', 'link')).toBe('#top');
    expect(safeUrl('tel:+81-3-0000-0000', 'link')).toBe('tel:+81-3-0000-0000');
    expect(safeUrl('mailto:a@b.example', 'picture')).toBeUndefined();
    expect(safeUrl('HTTPS://a.example/x.png', 'picture')).toBe('HTTPS://a.example/x.png');
  });

  test('a text nested too deep to read is shown as written, and nothing is thrown', () => {
    const deep = `${'> '.repeat(20_000)}a`;
    show(deep);
    expect(one('.soroe-markdown').textContent).toContain('a');
  });
});

test('character references that are no character are U+FFFD; unknown names stay', () => {
  expect(decoded('&#0; &#xD800; &#x110000; &#65; &hearts; &apos; &Bogus; no & here')).toBe(
    "\uFFFD \uFFFD \uFFFD A \u2665 ' &Bogus; no & here",
  );
  expect(decoded('plain')).toBe('plain');
});

test('the style element is there only when there is CSS to write', () => {
  // From the source, each part imports its own CSS: there is none to draw
  draw(MarkdownStyles, { nonce: 'n' });
  expect(all('style')).toHaveLength(0);
  draw(StyleTag, { text: '', nonce: undefined });
  expect(all('style')).toHaveLength(0);
  draw(StyleTag, { text: '.a{}', nonce: 'n' });
  expect(one('style').textContent).toBe('.a{}');
  expect(one('style').getAttribute('nonce')).toBe('n');
});

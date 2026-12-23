/** The links of a page (src/links.ts): which addresses become links, and what a link is on the page. */
import { describe, expect, mock, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import type { PdfLink } from '../src/engine';
import { linksLayer, safeAddress, type LinkOptions } from '../src/links';

setupDom();

// oxlint-disable-next-line no-script-url -- what a PDF may name, and what must not become a link
const SCRIPT = 'javascript:alert(1)';

const BOX = { left: 10, top: 20, width: 100, height: 12 };
const options = (more: Partial<LinkOptions> = {}): LinkOptions => ({
  classes: { links: 'links', link: 'link' },
  scale: 1,
  pages: 10,
  idOf: (page) => `file-page-${page}`,
  label: (page) => `Go to page ${page}`,
  onPage: () => undefined,
  ...more,
});
const anchors = (links: PdfLink[], more?: Partial<LinkOptions>): HTMLAnchorElement[] => [
  ...(linksLayer(document, links, options(more))?.querySelectorAll('a') ?? []),
];

describe('an address in a PDF', () => {
  test('is a link when it is a web address or a mail address', () => {
    expect(safeAddress('https://example.com/a?b=1#c')).toBe('https://example.com/a?b=1#c');
    expect(safeAddress('http://example.com')).toBe('http://example.com/');
    expect(safeAddress('mailto:someone@example.com')).toBe('mailto:someone@example.com');
    expect(safeAddress('HTTPS://EXAMPLE.COM/')).toBe('https://example.com/');
  });

  test.each([
    SCRIPT,
    SCRIPT.toUpperCase(),
    ` ${SCRIPT}`,
    SCRIPT.replace('java', 'java\t'),
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'file:///etc/passwd',
    'blob:https://example.com/1',
    'ftp://example.com/file',
    'tel:+81300000000',
    // Not whole: these would lead into the app that shows the file
    '/admin/delete',
    '//example.com/',
    'example.com',
    '#top',
    '',
  ])('is no link when it is %p', (address) => {
    expect(safeAddress(address)).toBeUndefined();
    expect(anchors([{ ...BOX, url: address }])).toEqual([]);
  });
});

describe('the links over a page', () => {
  test('one to an address opens in another tab that gets no hold of this one, and is named by the address', () => {
    const [link] = anchors([{ ...BOX, url: 'https://example.com/report' }]);
    expect(link?.getAttribute('href')).toBe('https://example.com/report');
    expect(link?.target).toBe('_blank');
    expect(link?.rel).toBe('noopener noreferrer');
    expect(link?.getAttribute('aria-label')).toBe('https://example.com/report');
    expect(link?.className).toBe('link');
  });

  test('one to a page goes there in the viewer, and the address of the app stays', () => {
    const onPage = mock<(page: number) => void>();
    const [link] = anchors([{ ...BOX, page: 7 }], { onPage });
    expect(link?.getAttribute('aria-label')).toBe('Go to page 7');
    // A link to the element of the page, as a link inside a page is: it leads somewhere without script too
    expect(link?.getAttribute('href')).toBe('#file-page-7');
    const press = new MouseEvent('click', { bubbles: true, cancelable: true });
    link?.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    expect(onPage.mock.calls).toEqual([[7]]);
  });

  test('is placed where the link is on the page, at the scale of the page', () => {
    const [link] = anchors([{ ...BOX, page: 2 }], { scale: 1.5 });
    const { left, top, width, height } = link?.style ?? {};
    expect([left, top, width, height]).toEqual(['15px', '30px', '150px', '18px']);
  });

  test('leaves out what leads nowhere: a page the file has not, or nothing at all', () => {
    expect(anchors([{ ...BOX, page: 11 }, { ...BOX, page: 0 }, { ...BOX }])).toEqual([]);
    expect(linksLayer(document, [], options())).toBeUndefined();
    // An address wins over a page, and a bad address does not hide the page
    const both = anchors([{ ...BOX, url: SCRIPT, page: 3 }]);
    expect(both.map((link) => link.getAttribute('aria-label'))).toEqual(['Go to page 3']);
  });
});

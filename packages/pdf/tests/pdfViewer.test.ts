/** The viewer as it is drawn from src/: the bar, the pages, and saving the file. */
import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, draw, named, one } from '../../../tests/stage';
import type { PdfZoom } from '../src/layout';
import { disabled, field, flush, list, options, PdfViewer, scroller, show, SRC } from './drawn';
import { a4, fakeEngine } from './fakeEngine';

afterEach(clear);

describe('a viewer with an open file', () => {
  test('is a region with the name of the file, a bar of tools and the pages to scroll', async () => {
    await show();
    const section = one('section');
    expect(section.getAttribute('aria-label')).toBe('Quarterly report');
    expect(section.className).toBe('soroe-viewer');
    expect(named('PDF tools').getAttribute('role')).toBe('group');
    expect(scroller().getAttribute('tabindex')).toBe('0');
    expect(scroller().getAttribute('role')).toBe('group');
    expect(scroller().hasAttribute('aria-busy')).toBe(false);
    expect(all('[data-page]')).toHaveLength(12);
    expect(named('Page 1').querySelector('canvas')).not.toBeNull();
    // What covers the pages while there are none
    expect(one('[role="status"]').parentElement?.hidden).toBe(true);
    expect(one('[role="status"]').textContent).toBe('');
  });

  test('`show` of these tests waits for the file, however late it arrives', async () => {
    // On a busy machine the opening takes longer than any fixed wait: a file that is late here by
    // more than the tests ever waited stands for that
    const late = fakeEngine(a4(12), { held: true });
    setTimeout(late.arrive, 300);
    await show({ engine: late.engine });
    expect(field().value).toBe('1');
    expect(named('Page 1').querySelector('canvas')).not.toBeNull();
  });

  test('the bar says where the reader is, and the ends have nothing further', async () => {
    await show();
    expect(field().value).toBe('1');
    expect(field().getAttribute('inputmode')).toBe('numeric');
    expect(field().getAttribute('style')).toContain('--digits: 2');
    expect(field().parentElement?.textContent).toBe('/ 12');
    expect(disabled('Previous page')).toBe(true);
    expect(disabled('Next page')).toBe(false);
    named('Next page').click();
    await flush();
    expect(field().value).toBe('2');
    expect(disabled('Previous page')).toBe(false);
    named('Previous page').click();
    await flush();
    expect(field().value).toBe('1');
  });

  test('a page number that is typed takes there on Enter or on leaving the field; nonsense is put back', async () => {
    const onPageChange = mock<(page: number) => void>();
    await show({ onPageChange });
    field().value = '7';
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await flush();
    expect(field().value).toBe('7');
    expect(onPageChange.mock.calls).toEqual([[7]]);
    field().value = '99';
    field().dispatchEvent(new FocusEvent('blur'));
    field().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await flush();
    expect(field().value).toBe('12');
    expect(disabled('Next page')).toBe(true);
    field().value = 'abc';
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(field().value).toBe('12');
  });

  test('the list of scales has the fitted ones first; a scale that is not in it is added while it is chosen', async () => {
    const onZoomChange = mock<(zoom: PdfZoom) => void>();
    await show({ onZoomChange });
    expect(options()).toEqual([
      'Fit width',
      'Fit page',
      '50%',
      '75%',
      '100%',
      '125%',
      '150%',
      '200%',
      '300%',
      '400%',
    ]);
    expect(list().value).toBe('1');
    named('Zoom in').click();
    await flush();
    expect(options().slice(0, 3)).toEqual(['Fit width', 'Fit page', '110%']);
    expect(list().value).toBe('1.1');
    list().value = 'page';
    list().dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect(options()).toHaveLength(10);
    // happy-dom gives the viewer no size, so nothing is fitted: "page" is 100% here
    named('Zoom out').click();
    named('Zoom out').click();
    await flush();
    expect(onZoomChange.mock.calls.map(([zoom]) => zoom as unknown)).toEqual([
      1.1,
      'page',
      0.9,
      0.75,
    ]);
    list().value = 'nonsense';
    list().dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect(onZoomChange.mock.calls.at(-1)).toEqual(['width']);
  });

  test('the zoom buttons end at the smallest and the largest scale', async () => {
    await show({ zoom: 5 });
    expect(disabled('Zoom in')).toBe(true);
    expect(disabled('Zoom out')).toBe(false);
    await show({ zoom: 0.25 });
    expect(disabled('Zoom in')).toBe(false);
    expect(disabled('Zoom out')).toBe(true);
  });

  test('page and zoom of the app move the viewer when they change', async () => {
    const { engine } = fakeEngine(a4(12));
    const props = { src: SRC, label: 'Quarterly report', engine };
    draw(PdfViewer, { ...props, page: 3, zoom: 2 });
    // Not a fixed wait: beside the tests in Chrome, the file opens later than usual
    await waitFor(() => field().value === '3');
    expect(list().value).toBe('2');
    draw(PdfViewer, { ...props, page: 9, zoom: 'width' as const });
    await waitFor(() => field().value === '9');
    expect(list().value).toBe('width');
  });

  test('tells the app once that the file is open, with its pages', async () => {
    const onLoad = mock<(file: { pages: number }) => void>();
    await show({ onLoad });
    named('Next page').click();
    await flush();
    expect(onLoad.mock.calls).toEqual([[{ pages: 12 }]]);
  });

  test('another file is opened in place of the first, from its first page', async () => {
    const first = fakeEngine(a4(12));
    draw(PdfViewer, { src: SRC, label: 'A', engine: first.engine, zoom: 1 });
    await flush();
    named('Next page').click();
    draw(PdfViewer, { src: 'files/other.pdf', label: 'B', engine: first.engine, zoom: 1 });
    await flush();
    // The second file is open when its pages are there, however busy the machine is
    await waitFor(() => all('[data-page]').length === 12 && field().value !== '');
    expect(first.opened).toEqual([SRC, 'files/other.pdf']);
    expect(first.closed).toBe(1);
    expect(field().value).toBe('1');
    expect(all('[data-page]')).toHaveLength(12);
  });

  test('a source made anew on every draw is the same file while it says the same: it is opened once', async () => {
    const first = fakeEngine(a4(3));
    const bytes = new Uint8Array([37, 80, 68, 70]);
    const props = { label: 'A', engine: first.engine, zoom: 1 as const };
    draw(PdfViewer, { ...props, src: new Uint8Array(bytes.buffer) });
    await waitFor(() => field().value === '1');
    draw(PdfViewer, { ...props, src: new Uint8Array(bytes.buffer) });
    await flush();
    expect(first.opened).toHaveLength(1);
    // Another part of the same memory is another file
    draw(PdfViewer, { ...props, src: new Uint8Array(bytes.buffer, 1) });
    await flush();
    expect(first.opened).toHaveLength(2);
    draw(PdfViewer, { ...props, src: new URL('https://example.com/a.pdf') });
    await flush();
    draw(PdfViewer, { ...props, src: new URL('https://example.com/a.pdf') });
    await flush();
    expect(first.opened).toHaveLength(3);
    draw(PdfViewer, { ...props, src: new URL('https://example.com/b.pdf') });
    await flush();
    expect(first.opened).toHaveLength(4);
  });

  test('its place on the page is the app’s: a class beside ours', async () => {
    await show({ className: 'tall' });
    expect(one('section').className).toBe('soroe-viewer tall');
  });
});

describe('saving the file', () => {
  test('there is no button unless it is asked for', async () => {
    await show();
    expect(all('[aria-label="Download"]')).toHaveLength(0);
  });

  test('the button saves the bytes under the name of the address, or the name it is given', async () => {
    const saved: [name: string, type: string, size: number][] = [];
    const create = spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
      if (blob instanceof Blob) saved.push(['', blob.type, blob.size]);
      return 'blob:saved';
    });
    const click = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function clicked(
      this: HTMLAnchorElement,
    ) {
      const last = saved.at(-1);
      if (last !== undefined) last[0] = `${this.download} ← ${this.href}`;
    });
    try {
      await show({ download: true });
      named('Download').click();
      await flush();
      await show({ download: 'Q3.pdf' });
      named('Download').click();
      await flush();
    } finally {
      create.mockRestore();
      click.mockRestore();
    }
    expect(saved).toEqual([
      ['report.pdf ← blob:saved', 'application/pdf', 4],
      ['Q3.pdf ← blob:saved', 'application/pdf', 4],
    ]);
    // The link is gone again
    expect(document.querySelectorAll('a[download]')).toHaveLength(0);
  });
});

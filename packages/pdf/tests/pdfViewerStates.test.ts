/** The viewer as it is drawn from src/: what it says while loading and after a failure, its words and its styles. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { all, clear, draw, named, one } from '../../../tests/stage';
import { jsx } from '../../../vendor/preact';
import { PdfError } from '../src/engine';
import type { PdfStylesProps } from '../src/pdfStyles';
import {
  disabled,
  field,
  flush,
  list,
  options,
  PdfStyles,
  PdfViewer,
  scroller,
  show,
  SRC,
} from './drawn';
import { a4, fakeEngine } from './fakeEngine';

const { StyleTag } = await import('../src/styleTag');
const ui = await import('../../ui/jsx/index');

afterEach(clear);

describe('while the file is on its way', () => {
  test('the pages are busy, the status says so with how much has arrived, and the tools wait', async () => {
    const fake = fakeEngine(a4(3), { held: true });
    draw(PdfViewer, { src: SRC, label: 'Quarterly report', engine: fake.engine, download: true });
    await flush();
    expect(scroller().getAttribute('aria-busy')).toBe('true');
    const status = one('[role="status"]');
    expect(status.textContent).toBe('Loading the PDF…');
    expect(status.className).toBe('soroe-status is-loading');
    expect(status.parentElement?.hidden).toBe(false);
    // The spinner is beside the words, which say it
    expect(status.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(field().value).toBe('');
    expect(field().parentElement?.textContent).toBe('/ –');
    ['Previous page', 'Next page', 'Zoom in', 'Zoom out', 'Download'].forEach((name) => {
      expect(disabled(name)).toBe(true);
    });
    expect(field().disabled).toBe(true);
    expect(list().disabled).toBe(true);
    fake.arrive();
    await flush();
    expect(one('[role="status"]').textContent).toBe('');
    expect(field().disabled).toBe(false);
  });
});

describe('a file that cannot be opened', () => {
  const failing = (kind: PdfError['kind']) =>
    fakeEngine(a4(3), { fails: new PdfError(kind, 'no') });

  test('says why in the status, and offers to try again', async () => {
    const onError = mock<(error: PdfError) => void>();
    const fake = failing('missing');
    await show({ engine: fake.engine, onError });
    const status = one('[role="status"]');
    expect(status.textContent).toBe('The PDF was not found.');
    expect(status.className).toBe('soroe-status is-error');
    expect(scroller().hasAttribute('aria-busy')).toBe(false);
    expect(onError.mock.calls.map(([error]) => error.kind)).toEqual(['missing']);
    const again = all('button').find((button) => button.textContent === 'Try again');
    again?.click();
    await flush();
    expect(fake.opened).toHaveLength(2);
  });

  test('each kind of failure has its words', async () => {
    const said: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- one viewer at a time on the page
    for (const kind of ['network', 'invalid', 'engine', 'unknown'] as const) {
      // oxlint-disable-next-line no-await-in-loop -- as above
      await show({ engine: failing(kind).engine });
      said.push(one('[role="status"]').textContent);
    }
    expect(said).toEqual([
      'The PDF could not be loaded. Check the connection and try again.',
      'This file is not a PDF, or it is damaged.',
      'The PDF viewer could not be loaded.',
      'The PDF could not be shown.',
    ]);
  });

  test('a file behind a password has no button to try again: the same try would fail the same way', async () => {
    await show({ engine: failing('password').engine });
    expect(one('[role="status"]').textContent).toBe('This PDF is protected by a password.');
    expect(all('button').filter((button) => button.textContent === 'Try again')).toHaveLength(0);
  });
});

describe('the words', () => {
  test('are Japanese or Chinese where the provider or the viewer says so', async () => {
    await show({ locale: 'ja' });
    expect(named('PDF の操作').querySelectorAll('button').length).toBe(6);
    expect(named('3 ページ').dataset['page']).toBe('3');
    expect(options().slice(0, 2)).toEqual(['幅に合わせる', 'ページ全体']);
    draw(ui.UiProvider, {
      locale: 'zh-Hans-CN',
      children: jsx(PdfViewer, { src: SRC, label: '报告', engine: fakeEngine(a4(3)).engine }),
    });
    await flush();
    expect(named('下一页').tagName).toBe('BUTTON');
    expect(named('第 2 页').dataset['page']).toBe('2');
  });

  test('the page names follow the language when it changes, without opening the file again', async () => {
    const fake = fakeEngine(a4(3));
    draw(PdfViewer, { src: SRC, label: 'A', engine: fake.engine });
    await flush();
    draw(PdfViewer, { src: SRC, label: 'A', engine: fake.engine, locale: 'ja' });
    await flush();
    expect(named('2 ページ').dataset['page']).toBe('2');
    expect(fake.opened).toHaveLength(1);
  });

  test('the app’s own words replace ours, one by one', async () => {
    await show({
      download: true,
      words: { download: 'Save a copy', errors: { missing: 'Gone.' } },
      engine: fakeEngine(a4(2), { fails: new PdfError('missing', 'no') }).engine,
    });
    expect(named('Save a copy').tagName).toBe('BUTTON');
    expect(named('Next page').tagName).toBe('BUTTON');
    expect(one('[role="status"]').textContent).toBe('Gone.');
    await show({
      words: {},
      engine: fakeEngine(a4(2), { fails: new PdfError('invalid', 'no') }).engine,
    });
    expect(one('[role="status"]').textContent).toBe('This file is not a PDF, or it is damaged.');
  });
});

describe('the styles for a server without a bundler', () => {
  test('PdfStyles draws nothing here, where the viewer imports its CSS', () => {
    draw<PdfStylesProps>(PdfStyles, {});
    expect(all('style')).toHaveLength(0);
  });

  test('a style tag with the CSS and the nonce, where the build put the CSS in', () => {
    draw(StyleTag, { text: '.soroe-pdf{}', nonce: 'abc' });
    expect(one('style').textContent).toBe('.soroe-pdf{}');
    expect(one('style').getAttribute('nonce')).toBe('abc');
  });
});

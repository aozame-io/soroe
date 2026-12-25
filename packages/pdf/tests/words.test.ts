/** The words of the viewer, the name of a saved file and how a scale is written (src/words.ts). */
import { describe, expect, test } from 'bun:test';

import { en, fileNameOf, ja, percentOf, wordsOf, zh } from '../src/words';

describe('the words', () => {
  test('are those of the language of a locale, and English for one we do not know', () => {
    expect(wordsOf('ja-JP', undefined)).toBe(ja);
    expect(wordsOf('zh-Hans-CN', undefined)).toBe(zh);
    expect(wordsOf('EN-us', undefined)).toBe(en);
    expect(wordsOf('de', undefined)).toBe(en);
    expect(wordsOf('', undefined)).toBe(en);
  });

  test('every language has every word, and a name for a page', () => {
    [ja, zh].forEach((words) => {
      expect(Object.keys(words).toSorted()).toEqual(Object.keys(en).toSorted());
      expect(Object.keys(words.errors).toSorted()).toEqual(Object.keys(en.errors).toSorted());
    });
    expect([en, ja, zh].map((words) => words.pageName(3))).toEqual([
      'Page 3',
      '3 ページ',
      '第 3 页',
    ]);
  });

  test('the app’s words replace ours one by one, the reasons of a failure too', () => {
    const words = wordsOf('ja', { download: '保存', errors: { missing: 'ありません。' } });
    expect(words.download).toBe('保存');
    expect(words.next).toBe('次のページ');
    expect(words.errors.missing).toBe('ありません。');
    expect(words.errors.invalid).toBe(ja.errors.invalid);
  });
});

describe('a scale in words', () => {
  test('is a whole percentage, written as the locale writes it', () => {
    expect(percentOf(1.25, 'en')).toBe('125%');
    expect(percentOf(0.666, 'ja')).toBe('67%');
    expect(percentOf(1, 'tr')).toBe('%100');
  });

  test('a locale that Intl does not take is written as English', () => {
    expect(percentOf(0.5, 'not a locale')).toBe('50%');
  });
});

describe('the name of a saved file', () => {
  test('is the one the app gives', () => {
    expect(fileNameOf('Q3 report.pdf', 'files/a.pdf')).toBe('Q3 report.pdf');
  });

  test('or the last part of the address, when that is the name of a PDF', () => {
    expect(fileNameOf(true, 'https://example.com/files/report.pdf?v=2#page=3')).toBe('report.pdf');
    expect(fileNameOf(undefined, new URL('https://example.com/a/Report.PDF'))).toBe('Report.PDF');
    expect(fileNameOf(true, 'files/%E5%A0%B1%E5%91%8A.pdf')).toBe('報告.pdf');
    expect(fileNameOf(true, 'files/100%.pdf')).toBe('100%.pdf');
  });

  test('or document.pdf: for bytes, an address that names no PDF, and an empty name', () => {
    expect(fileNameOf(true, new Uint8Array(4))).toBe('document.pdf');
    expect(fileNameOf(true, 'https://example.com/download?id=7')).toBe('document.pdf');
    expect(fileNameOf(true, 'https://example.com/')).toBe('document.pdf');
    expect(fileNameOf('', 'x')).toBe('document.pdf');
  });
});

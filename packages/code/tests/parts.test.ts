/** What the viewers are made of: their words, their styles on a server, and the parts of a long text. */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';

setupDom();
const { CodeStyles, CodeViewer } = await import('../src/index');
const { sheetOf } = await import('../src/places');
const { StyleTag } = await import('../src/styleTag');
const { wordsOf } = await import('../src/words');

afterEach(clear);

describe('the words', () => {
  test('say the numbers in each language', () => {
    const said = ['en-US', 'ja-JP', 'zh-CN'].map((locale) => {
      const { counts, files, unfold, from } = wordsOf(locale);
      return [counts(2, 1), files(3), unfold(4), from(5)];
    });
    expect(said).toEqual([
      ['Lines added: 2, removed: 1', '3 files', 'Show 4 unchanged lines', 'From line 5'],
      ['追加 2 行、削除 1 行', '3 個のファイル', '変更のない 4 行を表示', '5 行目から'],
      ['添加 2 行，删除 1 行', '3 个文件', '显示 4 行未更改的内容', '从第 5 行开始'],
    ]);
  });

  test('say where a comment is', () => {
    const said = ['en', 'ja', 'zh'].map((locale) => {
      const { lines, linesBefore, commentOn } = wordsOf(locale);
      return [lines(3, 3), lines(3, 5), linesBefore(3, 3), linesBefore(3, 5), commentOn('X')];
    });
    expect(said).toEqual([
      [
        'Line 3',
        'Lines 3–5',
        'Line 3 before the change',
        'Lines 3–5 before the change',
        'Comment on: X',
      ],
      ['3 行目', '3〜5 行目', '変更前の 3 行目', '変更前の 3〜5 行目', 'Xにコメント'],
      ['第 3 行', '第 3–5 行', '更改前的第 3 行', '更改前的第 3–5 行', '评论X'],
    ]);
  });

  test('one of a kind is no plural, and an unknown language gets English', () => {
    const { files, unfold } = wordsOf('fr');
    expect([files(1), unfold(1)]).toEqual(['1 file', 'Show 1 unchanged line']);
  });
});

describe('the place of a comment', () => {
  const text = 'start\nsame\nmiddle of it\nsame\nend of it';
  const second = sheetOf([{ first: 1, text }]).quoteOf([4, 4]);

  test('of two lines that are the same it is the one with the same around it', () => {
    if (second === undefined) throw new Error('no quote');
    const place = { line: 4, quote: second };
    // Moved with all that is around it, and with only a part of that
    expect(sheetOf([{ first: 1, text: `new\n${text}` }]).find(place)).toEqual([5, 5]);
    const changed = `new\n${text.replace('end of it', 'other end')}`;
    expect(sheetOf([{ first: 1, text: changed }]).find(place)).toEqual([5, 5]);
  });

  test('in the pieces of a patch a line has the number of its piece', () => {
    const sheet = sheetOf([
      { first: 5, text: 'a line\nb line' },
      { first: 40, text: 'c line' },
    ]);
    const quote = sheet.quoteOf([40, 40]);
    expect(quote?.text).toBe('c line');
    expect(sheet.find({ line: 40 })).toEqual([40, 40]);
    expect(sheet.find({ line: 7 })).toBeUndefined();
    expect(sheet.quoteOf([6, 7])).toBeUndefined();
    if (quote !== undefined) expect(sheet.find({ line: 12, quote })).toEqual([40, 40]);
  });
});

describe('the styles', () => {
  test('are written with the nonce of the page', () => {
    draw(StyleTag, { text: '.a > .b { color: red }', nonce: 'abc' });
    expect(one('style').textContent).toBe('.a > .b { color: red }');
    expect(one('style').getAttribute('nonce')).toBe('abc');
  });

  test('are not written where the import of the viewer brings them', () => {
    draw(CodeStyles, { nonce: 'abc' });
    expect(all('style')).toEqual([]);
  });
});

describe('a long text', () => {
  type Seen = Pick<IntersectionObserverEntry, 'isIntersecting' | 'target'>;
  let watched: Element[] = [];
  let tell: (entries: Seen[]) => void = () => undefined;
  const real = globalThis.IntersectionObserver;

  beforeEach(() => {
    watched = [];
    class Watch {
      constructor(seen: (entries: Seen[]) => void) {
        tell = seen;
      }
      observe(target: Element): void {
        watched.push(target);
      }
      unobserve(target: Element): void {
        watched = watched.filter((el) => el !== target);
      }
      disconnect(): void {
        watched = [];
      }
    }
    Object.assign(globalThis, { IntersectionObserver: Watch });
  });
  afterEach(() => {
    Object.assign(globalThis, { IntersectionObserver: real });
  });

  test('gets its lines where it comes near the window, and keeps them when it leaves', async () => {
    const lines = (): string[] => all('[data-line]').map((el) => el.dataset['line'] ?? '');
    const text = Array.from({ length: 300 }, (_, at) => `line ${at + 1}`).join('\n');
    draw(CodeViewer, { text });
    await waitFor(() => watched.length === 3);
    const last = watched.at(-1);
    if (last === undefined) throw new Error('no parts');

    tell([{ isIntersecting: false, target: last }]);
    expect(lines()).not.toContain('300');

    tell([{ isIntersecting: true, target: last }]);
    await waitFor(() => lines().includes('300'));
    expect(lines()).not.toContain('150');
    expect(watched).not.toContain(last);

    tell([{ isIntersecting: false, target: last }]);
    expect(lines()).toContain('300');
    expect(one('code').textContent).toBe(`${text}\n`);
  });
});

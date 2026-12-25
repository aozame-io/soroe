/** Searching a file: comparing texts (src/search.ts), marking a page (src/marks.ts), and the viewer going from one found place to the next (src/finder.ts). */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { rangesOf } from '../src/marks';
import { findAll, fold } from '../src/search';
import { a4, fakeEngine } from './fakeEngine';
import { lastState, openOn, paintedOf, viewerStage } from './viewerStage';

setupDom();
const stage = viewerStage();

describe('comparing texts', () => {
  test('capitals, full-width letters and line ends do not matter, and the length stays', () => {
    expect(fold('Soroe ＵＩ\n２０２６')).toBe('soroe ui 2026');
    // A letter that gets longer in small stays as it is: places stay places
    expect(fold('İstanbul')).toHaveLength('İstanbul'.length);
  });

  test('every place is found, without overlap', () => {
    expect(findAll('Banana BANANA', 'ana')).toEqual([
      [1, 4],
      [8, 11],
    ]);
    expect(findAll('四半期の報告。四半期ごと', '四半期')).toEqual([
      [0, 3],
      [7, 10],
    ]);
    expect(findAll('last\nquarter', 'last quarter')).toEqual([[0, 12]]);
  });

  test('Japanese that goes on in the next line is one text: there is no space where the line ends', () => {
    // 0 東 1 京 2 \n 3 都 4 の 5 \n 6 人 7 口
    expect(findAll('東京\n都の\n人口', '東京都')).toEqual([[0, 4]]);
    expect(findAll('東京\n都の\n人口', '都の人')).toEqual([[3, 7]]);
    expect(findAll('東京\n都の\n人口', '京都')).toEqual([[1, 4]]);
    // Between Latin words the end of a line is a space, also beside Japanese
    expect(findAll('東京\nTokyo', '東京tokyo')).toEqual([]);
    expect(findAll('東京\nTokyo', '東京 tokyo')).toEqual([[0, 8]]);
    expect(findAll('to\nkyo', 'tokyo')).toEqual([]);
    // A line that ends the text, or starts it, changes nothing
    expect(findAll('\n東京\n', '東京')).toEqual([[1, 3]]);
  });

  test('nothing is found for nothing', () => {
    expect(findAll('some text', '')).toEqual([]);
    expect(findAll('some text', '  ')).toEqual([]);
    expect(findAll('', 'text')).toEqual([]);
  });
});

describe('marking a page', () => {
  test('a range for each place, across the pieces pdf.js wrote and its line ends', () => {
    const page = document.createElement('div');
    page.innerHTML =
      '<span>Orders grew in the last</span><br><span>quar</span><span>ter. The quarter before</span>';
    document.body.append(page);
    const ranges = rangesOf(page, 'last quarter');
    expect(ranges.map(String)).toEqual(['lastquarter']);
    expect(rangesOf(page, 'QUARTER').map(String)).toEqual(['quarter', 'quarter']);
    expect(rangesOf(page, 'nowhere')).toEqual([]);
    page.remove();
  });
});

describe('searching a file', () => {
  /** Pages 2, 5 and 9 say "apple" twice, the others never. */
  const words = (page: number): string =>
    [2, 5, 9].includes(page) ? `An apple, and one more Apple on ${page}` : `Nothing on ${page}`;
  const found = (): string => {
    const { count, current, searching } = lastState(stage).found;
    return `${current} of ${count}${searching ? ' …' : ''}`;
  };

  afterEach(() => {
    // The window's own CSS is under the one a test put over it
    Reflect.deleteProperty(document.defaultView ?? {}, 'CSS');
    Reflect.deleteProperty(document.defaultView ?? {}, 'Highlight');
  });

  test('counts every place in the file and goes to the first one from where the reader is', async () => {
    const viewer = await openOn(stage, fakeEngine(a4(10), { words }), { page: 4 });
    viewer.find('apple');
    await flush(60);
    // Page 5 is the first page from page 4 on that has a place: the third of the file
    expect(found()).toBe('3 of 6');
  });

  test('steps go on through the file and around its ends', async () => {
    const viewer = await openOn(stage, fakeEngine(a4(10), { words }));
    viewer.find('apple');
    await flush(60);
    expect(found()).toBe('1 of 6');
    const seen: number[] = [];
    ([1, 1, 1, 1, 1, 1, -1, -1] as const).forEach((by) => {
      viewer.findStep(by);
      seen.push(lastState(stage).found.current);
    });
    expect(seen).toEqual([2, 3, 4, 5, 6, 1, 6, 5]);
    // A place on a page that is not painted brings the page into sight
    expect(lastState(stage).page).toBe(9);
    await flush(60);
    expect(paintedOf(stage)).toContain(9);
  });

  test('nothing found: no place, and steps do nothing', async () => {
    const viewer = await openOn(stage, fakeEngine(a4(4), { words }));
    viewer.find('pear');
    await flush(60);
    expect(found()).toBe('0 of 0');
    viewer.findStep(1);
    expect(lastState(stage).page).toBe(1);
  });

  test('an empty text ends the search, and another file starts it again', async () => {
    const viewer = await openOn(stage, fakeEngine(a4(10), { words }));
    viewer.find('apple');
    await flush(60);
    viewer.find('');
    expect(lastState(stage).found).toEqual({ query: '', count: 0, current: 0, searching: false });
    viewer.find('apple');
    await flush(60);
    viewer.retry();
    await flush(60);
    expect(found()).toBe('1 of 6');
  });

  test('the found places of the painted pages are colored, and the one the reader is at apart', async () => {
    const colored = new Map<string, Set<Range>>();
    // happy-dom has no highlights: a map of sets stands in for the registry
    Object.defineProperty(document.defaultView, 'CSS', {
      value: { highlights: colored },
      configurable: true,
    });
    Object.assign(document.defaultView ?? {}, { Highlight: Set });
    const viewer = await openOn(stage, fakeEngine(a4(10), { words }));
    viewer.find('apple');
    await flush(60);
    const texts = (name: string): string[] => [...(colored.get(name) ?? [])].map(String);
    // Pages 1 and 2 are painted at the start: page 2 has the two places
    expect(texts('soroe-pdf-found')).toEqual(['apple', 'Apple']);
    expect(texts('soroe-pdf-current')).toEqual(['apple']);
    viewer.findStep(1);
    expect(texts('soroe-pdf-current')).toEqual(['Apple']);
    viewer.find('');
    expect(texts('soroe-pdf-found')).toEqual([]);
    expect(texts('soroe-pdf-current')).toEqual([]);
    viewer.find('apple');
    await flush(60);
    viewer.destroy();
    stage.viewer = undefined;
    expect(texts('soroe-pdf-found')).toEqual([]);
  });
});

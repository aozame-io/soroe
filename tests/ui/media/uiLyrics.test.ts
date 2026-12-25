/** The words of a song in Soroe UI: reading an `.lrc` file, and the view that follows the song. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const lines = [
  { time: 0, text: 'One' },
  { time: 5, text: 'Two' },
  { time: 8, text: '' },
  { time: 10, text: 'Three' },
];

describe('an .lrc file', () => {
  test('is read as lines with their times, in the order of the times', () => {
    expect(ui.parseLyrics('[00:10.50]Later\n[00:05]First\r\n[01:02:25] Spaces around ')).toEqual([
      { time: 5, text: 'First' },
      { time: 10.5, text: 'Later' },
      { time: 62.25, text: 'Spaces around' },
    ]);
  });
  test('a line with several times comes once for each, and a line without words is kept', () => {
    expect(ui.parseLyrics('[00:01.00][00:09.00]Again\n[00:05.00]')).toEqual([
      { time: 1, text: 'Again' },
      { time: 5, text: '' },
      { time: 9, text: 'Again' },
    ]);
  });
  test('lines about the file, and lines without a time, are left out', () => {
    expect(ui.parseLyrics('[ar:Mio]\n[offset:+100]\nJust words\n\n[00:01.00]Sung')).toEqual([
      { time: 1, text: 'Sung' },
    ]);
    expect(ui.parseLyrics('')).toEqual([]);
  });
  test('the line that is sung is the last one that has begun', () => {
    expect([-1, 0, 4.9, 5, 9, 10, 500].map((time) => ui.lineAt(lines, time))).toEqual([
      -1, 0, 0, 1, 2, 3, 3,
    ]);
    expect(ui.lineAt([], 3)).toBe(-1);
  });
});

describe('the view of lyrics', () => {
  test('marks the line that is sung, and before the first one none', () => {
    draw(ui.Lyrics, { lines, time: 6 });
    expect(named('Lyrics').getAttribute('role')).toBe('group');
    expect(all('p').map((p) => p.textContent)).toEqual(['One', 'Two', '', 'Three']);
    expect(one('[aria-current="true"]').textContent).toBe('Two');
    expect(one('.is-current').textContent).toBe('Two');
    draw(ui.Lyrics, { lines: lines.map((line) => ({ ...line, time: line.time + 1 })), time: 0.5 });
    expect(all('[aria-current]')).toEqual([]);
  });
  test('with onSeek a line is a button that goes to its time, but not a pause without words', () => {
    const onSeek = mock();
    draw(ui.Lyrics, { lines, time: 0, onSeek, label: 'Words' });
    expect(named('Words').tabIndex).toBe(0);
    expect(all('button').map((button) => button.textContent)).toEqual(['One', 'Two', 'Three']);
    expect(all('p')).toHaveLength(1);
    all('button')[2]?.click();
    expect(onSeek).toHaveBeenCalledWith(10);
  });
  test('keeps the line in the middle of its box, unless the focus is in it', async () => {
    const onSeek = mock();
    draw(ui.Lyrics, { lines, time: 0, onSeek });
    await flush(60);
    const box = named('Lyrics');
    const moved = mock((_to: unknown) => undefined);
    Reflect.set(box, 'scrollTo', moved);
    Object.defineProperty(box, 'clientHeight', { value: 100 });
    const [, second, third] = all('button');
    if (second === undefined || third === undefined) throw new Error('no lines');
    Object.defineProperty(second, 'offsetTop', { value: 90 });
    Object.defineProperty(second, 'offsetHeight', { value: 20 });
    draw(ui.Lyrics, { lines, time: 6, onSeek });
    await flush(60);
    // 90 down, less half of what is left of the box beside the line: (100 - 20) / 2
    expect(moved.mock.calls).toEqual([[{ top: 50, behavior: 'auto' }]]);
    third.focus();
    draw(ui.Lyrics, { lines, time: 11, onSeek });
    await flush(60);
    expect(moved).toHaveBeenCalledTimes(1);
  });
});

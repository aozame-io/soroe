/** The texts Soroe UI writes itself: words that were searched for, and how long ago something was. */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { distanceOf, nextLook } = await import('../../../packages/ui/jsx/lib/relativeParts');
const { partsOf } = await import('../../../packages/ui/jsx/lib/highlightParts');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

afterEach(clear);

const texts = (selector: string): string[] => all(selector).map((el) => el.textContent);

describe('words that were searched for', () => {
  test('are marked whatever their case, the longer word first', () => {
    expect(partsOf('A Button', 'button')).toEqual([
      { text: 'A ', hit: false },
      { text: 'Button', hit: true },
    ]);
    expect(partsOf('aaa', ['a', 'aa']).map((part) => part.text)).toEqual(['aa', 'a']);
    expect(partsOf('a.b', '.').map((part) => part.hit)).toEqual([false, true, false]);
  });
  test('nothing to look for leaves the text whole, and no text leaves nothing', () => {
    expect(partsOf('abc', '')).toEqual([{ text: 'abc', hit: false }]);
    expect(partsOf('abc', [])).toEqual([{ text: 'abc', hit: false }]);
    expect(partsOf('', 'a')).toEqual([]);
    expect(partsOf('', [])).toEqual([]);
  });
  test('the component writes a mark for each', () => {
    draw(ui.Highlight, { query: ['save', 'file'], children: 'Save the file now' });
    expect(texts('mark')).toEqual(['Save', 'file']);
    expect(one('mark').parentElement?.textContent).toBe('Save the file now');
  });
});

describe('how long ago', () => {
  const NOW = Date.UTC(2026, 11, 22, 12);
  const S = 1000;
  const MIN = 60 * S;
  const H = 60 * MIN;
  const D = 24 * H;
  test.each([
    [0, 0, 'second'],
    [-44 * S, 0, 'second'],
    [-45 * S, -1, 'minute'],
    [-3 * MIN, -3, 'minute'],
    [44 * MIN, 44, 'minute'],
    [-45 * MIN, -1, 'hour'],
    [-21 * H, -21, 'hour'],
    [-22 * H, -1, 'day'],
    [25 * D, 25, 'day'],
    [-26 * D, -1, 'month'],
    [70 * D, 2, 'month'],
    [-340 * D, -1, 'year'],
    [800 * D, 2, 'year'],
  ] as const)('%d ms from now is %d %s', (diff, value, unit) => {
    const got = distanceOf(NOW + diff, NOW);
    expect([got.value + 0, got.unit]).toEqual([value, unit]);
  });
  test('the words are looked at again sooner while they change by the minute', () => {
    expect(nextLook('second')).toBe(nextLook('minute'));
    expect(nextLook('minute')).toBeLessThan(nextLook('hour'));
    expect(nextLook('hour')).toBe(nextLook('year'));
  });
  test('from a given moment, the words and the exact time are there at once', () => {
    draw(ui.RelativeTime, { date: NOW - 3 * MIN, now: NOW, locale: 'en' });
    expect(one('time').textContent).toBe('3 minutes ago');
    expect(one('time').getAttribute('datetime')).toBe('2026-12-22T11:57:00.000Z');
    draw(ui.RelativeTime, { date: '2026-12-23T12:00:00Z', now: new Date(NOW), locale: 'ja' });
    expect(one('time').textContent).toBe('明日');
  });
  test('what is not a date shows nothing', () => {
    draw(ui.RelativeTime, { date: 'soon', now: NOW });
    expect(all('time')).toEqual([]);
  });
  /** The timers that run while `body` does, and what each one calls. */
  const withTimers = async (body: (running: Map<unknown, () => void>) => Promise<void>) => {
    const real = { set: globalThis.setInterval, clear: globalThis.clearInterval };
    const running = new Map<unknown, () => void>();
    globalThis.setInterval = ((tick: () => void, ms?: number) => {
      const timer = real.set(tick, ms);
      running.set(timer, tick);
      return timer;
    }) as typeof setInterval;
    globalThis.clearInterval = ((timer: Parameters<typeof clearInterval>[0]) => {
      running.delete(timer);
      real.clear(timer);
    }) as typeof clearInterval;
    try {
      await body(running);
    } finally {
      globalThis.setInterval = real.set;
      globalThis.clearInterval = real.clear;
    }
  };
  test('without one, it is the day until the clock of the browser is read, and no timer is left', () =>
    withTimers(async (running) => {
      const then = Date.now() - 2 * H;
      draw(ui.RelativeTime, { date: then, locale: 'en' });
      expect([one('time').textContent, one('time').title]).toEqual([
        new Date(then).toISOString().slice(0, 10),
        '',
      ]);
      await waitFor(() => one('time').title !== '');
      expect(one('time').textContent).toBe('2 hours ago');
      await waitFor(() => running.size === 1);
      clear();
      await waitFor(() => running.size === 0);
      await flush(60);
      expect(running.size).toBe(0);
    }));
  test('without one, the words follow the clock', () =>
    withTimers(async (running) => {
      // The clock is the test's own: 100 ms before it is 45 seconds ago, where `now` becomes a minute.
      // (With the real clock, a slow machine was past those 100 ms before the first look.)
      let clock = NOW;
      const read = spyOn(Date, 'now').mockImplementation(() => clock);
      try {
        draw(ui.RelativeTime, { date: NOW - 45_000 + 100, locale: 'en' });
        await waitFor(() => one('time').textContent === 'now');
        await waitFor(() => running.size === 1);
        // (the effect runs once more for the unit it now knows, a moment after the draw)
        await flush(150);
        // Time that passes without a look changes nothing
        clock += 150;
        await flush(30);
        expect(one('time').textContent).toBe('now');
        running.forEach((tick) => {
          tick();
        });
        await waitFor(() => one('time').textContent === '1 minute ago');
      } finally {
        read.mockRestore();
      }
    }));
});

test('a player says where it is in each language', () => {
  expect(en.timeOf('1 minute', '3 minutes')).toBe('1 minute of 3 minutes');
  expect(ja.timeOf('1 分', '3 分')).toBe('3 分 のうち 1 分');
  expect(zhHans.timeOf('1分钟', '3分钟')).toBe('1分钟，共 3分钟');
});

test('a rating and the people who are not shown have their words in each language', () => {
  expect([en.outOf(3, 5), en.more(2)]).toEqual(['3 of 5', '2 more']);
  expect([ja.outOf(3, 5), ja.more(2)]).toEqual(['5 のうち 3', 'ほか 2 人']);
  expect([zhHans.outOf(3, 5), zhHans.more(2)]).toEqual(['3（满分 5）', '另外 2 人']);
  expect([en.levels(2), en.edit('Title')]).toEqual(['2 more levels', 'Edit Title']);
  expect([en.goToSlide(2), ja.goToSlide(2), zhHans.goToSlide(2)]).toEqual([
    'Slide 2',
    'スライド 2',
    '第 2 张',
  ]);
  expect([en.back(10), ja.back(10), zhHans.back(10)]).toEqual([
    'Back 10 seconds',
    '10 秒戻す',
    '后退 10 秒',
  ]);
  expect([en.ahead(10), ja.ahead(10), zhHans.ahead(10)]).toEqual([
    'Forward 10 seconds',
    '10 秒進める',
    '前进 10 秒',
  ]);
  expect([
    en.cannotPlayVideo('AVI'),
    ja.cannotPlayVideo('AVI'),
    zhHans.cannotPlayVideo('AVI'),
  ]).toEqual([
    'This browser cannot play this video (AVI).',
    'このブラウザーでは、この動画（AVI）を再生できません。',
    '此浏览器无法播放这个视频（AVI）。',
  ]);
  expect([en.goTo('Talk'), ja.goTo('話'), zhHans.goTo('讲座')]).toEqual([
    'Go to Talk',
    '話へ移る',
    '转到讲座',
  ]);
  expect([en.inSmallWindow('Talk'), ja.inSmallWindow('話'), zhHans.inSmallWindow('讲座')]).toEqual([
    'Talk is in the small window',
    '話は小さいウィンドウにあります',
    '讲座在小窗口中',
  ]);
  expect([ja.levels(2), ja.edit('題名')]).toEqual(['ほか 2 階層', '題名を編集']);
  expect([zhHans.levels(2), zhHans.edit('标题')]).toEqual(['另外 2 级', '编辑标题']);
  expect([en.resize('Details'), ja.resize('詳細'), zhHans.resize('详情')]).toEqual([
    'Resize Details',
    '詳細の幅を変える',
    '调整详情的宽度',
  ]);
});

test('a frame has its words in each language', () => {
  expect([en.frameFailed, en.frameOpen]).toEqual(['This page did not load.', 'Open in a new tab']);
  expect([en.frameLoad('the map'), ja.frameLoad('地図'), zhHans.frameLoad('地图')]).toEqual([
    'Load the map',
    '地図を読み込む',
    '加载地图',
  ]);
});

test('a board and a schedule have their words in each language', () => {
  expect([ja.moveTo('作業中'), ja.movedTo('牛乳', '作業中', 2, 3)]).toEqual([
    '作業中へ移動',
    '牛乳、作業中、3 件中 2 番目',
  ]);
  expect([ja.addOn('12月22日'), ja.moreEvents(4)]).toEqual(['12月22日に追加', 'ほか 4 件']);
  expect([zhHans.moveTo('进行中'), zhHans.movedTo('牛奶', '进行中', 2, 3)]).toEqual([
    '移到进行中',
    '牛奶，进行中，第 2 项，共 3 项',
  ]);
  expect([zhHans.addOn('12月22日'), zhHans.moreEvents(4)]).toEqual(['在12月22日添加', '另外 4 项']);
  expect([ja.movedEvent('朝会', '12月22日'), zhHans.movedEvent('站会', '12月22日')]).toEqual([
    '朝会、12月22日',
    '站会，12月22日',
  ]);
});

test('a chat has its words in each language', () => {
  expect([en.send, en.stop, en.attach, en.attached, en.latest, en.sending, en.retry]).toEqual([
    'Send',
    'Stop',
    'Attach files',
    'Attached files',
    'Go to the latest',
    'Sending',
    'Try again',
  ]);
  expect([en.writing('Soroe'), ja.writing('Soroe'), zhHans.writing('Soroe')]).toEqual([
    'Soroe is writing',
    'Soroeが書いています',
    'Soroe正在输入',
  ]);
});

test('recording has its words in each language', () => {
  expect([en.record, en.recording, en.recordAgain, en.deleteRecording, en.play, en.pause]).toEqual([
    'Record',
    'Recording',
    'Record again',
    'Delete the recording',
    'Play',
    'Pause',
  ]);
  expect([en.recorded('0:12'), ja.recorded('0:12'), zhHans.recorded('0:12')]).toEqual([
    'Recorded, 0:12',
    '録音しました。0:12',
    '已录音，0:12',
  ]);
  // Each reason says what to do next, in every language
  [en, ja, zhHans].forEach((words) => {
    const reasons = [
      words.micDenied,
      words.micMissing,
      words.micBusy,
      words.micUnsupported,
      words.micFailed,
    ];
    expect(new Set(reasons).size).toBe(5);
  });
});

test('a music player names its repeat button by what it is now, in each language', () => {
  expect((['off', 'all', 'one'] as const).map((mode) => en.repeat(mode))).toEqual([
    'Repeat: off',
    'Repeat: all tracks',
    'Repeat: this track',
  ]);
  expect((['off', 'all', 'one'] as const).map((mode) => ja.repeat(mode))).toEqual([
    'リピート: オフ',
    'リピート: すべての曲',
    'リピート: この曲',
  ]);
  expect((['off', 'all', 'one'] as const).map((mode) => zhHans.repeat(mode))).toEqual([
    '循环：关闭',
    '循环：全部曲目',
    '循环：单曲',
  ]);
});

test('the card of an album names its button by the album, in each language', () => {
  expect([en.playItem('Small Hours'), en.pauseItem('Small Hours')]).toEqual([
    'Play Small Hours',
    'Pause Small Hours',
  ]);
  expect([ja.playItem('Small Hours'), ja.pauseItem('Small Hours')]).toEqual([
    'Small Hoursを再生',
    'Small Hoursを一時停止',
  ]);
  expect([zhHans.playItem('Small Hours'), zhHans.pauseItem('Small Hours')]).toEqual([
    '播放Small Hours',
    '暂停Small Hours',
  ]);
});

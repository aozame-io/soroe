/** What the keys of the video player of Soroe UI do, and how its formats and speeds are named. */
import { describe, expect, test } from 'bun:test';

import { setupDom } from '../../dom';

setupDom();
const { actionOf, formatOf, placeOf, rateFrom } =
  await import('../../../packages/ui/jsx/lib/videoKeys');

describe('the keys of a video', () => {
  const free = { typing: false, widget: false, button: false };
  test('are the ones of video sites', () => {
    expect([
      actionOf(' ', free, 10),
      actionOf('K', free, 10),
      actionOf('j', free, 10),
      actionOf('l', free, 30),
      actionOf('ArrowLeft', free, 10),
      actionOf('ArrowRight', free, 10),
      actionOf('ArrowUp', free, 10),
      actionOf('ArrowDown', free, 10),
      actionOf('7', free, 10),
      actionOf('<', free, 10),
      actionOf('>', free, 10),
    ]).toEqual([
      { kind: 'toggle' },
      { kind: 'toggle' },
      { kind: 'skip', by: -10 },
      { kind: 'skip', by: 30 },
      { kind: 'skip', by: -5 },
      { kind: 'skip', by: 5 },
      { kind: 'volume', by: 0.05 },
      { kind: 'volume', by: -0.05 },
      { kind: 'part', of: 0.7 },
      { kind: 'rate', by: -1 },
      { kind: 'rate', by: 1 },
    ]);
    expect(['m', 'f', 'c', 't', 'i'].map((letter) => actionOf(letter, free, 10)?.kind)).toEqual([
      'mute',
      'fullscreen',
      'captions',
      'theater',
      'pip',
    ]);
    expect([actionOf('x', free, 10), actionOf('Enter', free, 10)]).toEqual([undefined, undefined]);
  });
  test('leave to a field, a slider, a menu and a button the keys those use', () => {
    const typing = { ...free, typing: true };
    const widget = { ...free, widget: true };
    const button = { ...free, button: true };
    expect([actionOf('k', typing, 10), actionOf(' ', typing, 10)]).toEqual([undefined, undefined]);
    expect([
      actionOf('ArrowLeft', widget, 10),
      actionOf('ArrowUp', widget, 10),
      actionOf('5', widget, 10),
      actionOf(' ', widget, 10),
      actionOf('m', widget, 10)?.kind,
    ]).toEqual([undefined, undefined, undefined, undefined, 'mute']);
    expect([actionOf(' ', button, 10), actionOf('ArrowLeft', button, 10)]).toEqual([
      undefined,
      { kind: 'skip', by: -5 },
    ]);
  });
  test('know where a key came from', () => {
    document.body.innerHTML =
      '<input id="a"><input id="b" type="range"><div role="menu"><button id="c"></button></div><p id="d"></p>';
    const at = (id: string): object => placeOf(document.querySelector(`#${id}`));
    expect([at('a'), at('b'), at('c'), at('d'), placeOf(null)]).toEqual([
      { typing: true, widget: false, button: false },
      { typing: false, widget: true, button: false },
      { typing: false, widget: true, button: true },
      free,
      free,
    ]);
    document.body.innerHTML = '';
  });
  test('the speed goes one step in the list and stays at its ends', () => {
    const rates = [2, 0.5, 1, 1.5];
    expect([
      rateFrom(rates, 1, 1),
      rateFrom(rates, 1, -1),
      rateFrom(rates, 2, 1),
      rateFrom(rates, 0.5, -1),
      rateFrom(rates, 1.2, 1),
      rateFrom(rates, 1.2, -1),
      rateFrom(rates, 3, 1),
      rateFrom([], 1, 1),
    ]).toEqual([1.5, 0.5, 2, 0.5, 1.5, 1, 2, 1]);
  });
  test('a format is named by its type, else by the end of its name', () => {
    expect([
      formatOf({ src: '/a', type: 'video/webm; codecs="vp9"' }),
      formatOf({ src: '/a.MP4?x=1' }),
      formatOf({ src: '/a.mov' }),
      formatOf({ src: '/a', type: 'video/x-matroska' }),
      formatOf({ src: '/a.xyz' }),
      formatOf({ src: '/a' }),
    ]).toEqual(['WebM', 'MP4', 'QuickTime', 'Matroska', 'XYZ', '']);
  });
});

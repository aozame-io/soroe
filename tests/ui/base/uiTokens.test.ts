/** What the `tokens` of `UiProvider` become: the variables of the design system. */
import { expect, test } from 'bun:test';

import { tokenStyle } from '../../../packages/ui/jsx/lib/tokens';

test('one number sets the sizes around it too', () => {
  expect(tokenStyle({ radius: 8, controlHeight: 36, fontSize: 16 })).toEqual({
    '--soroe-radius-s': '8px',
    '--soroe-radius-input': '8px',
    '--soroe-radius-m': '12px',
    '--soroe-control-s': '32px',
    '--soroe-control-m': '36px',
    '--soroe-control-l': '40px',
    '--soroe-control-xl': '48px',
    '--soroe-text-s': '14px',
    '--soroe-text-m': '16px',
    '--soroe-text-l': '18px',
  });
});

test('small ones stay large enough to hit and to read', () => {
  const style = tokenStyle({ controlHeight: 24, fontSize: 13 });
  expect(style['--soroe-control-s']).toBe('24px');
  expect(style['--soroe-text-s']).toBe('12px');
});

test('what belongs to a color comes with it, unless the app gives it', () => {
  const style = tokenStyle({ accent: '#0f7b4d', onAccent: '#fff', iconStroke: 2 });
  expect(Object.keys(style).toSorted()).toEqual([
    '--soroe-accent',
    '--soroe-accent-mark',
    '--soroe-accent-soft',
    '--soroe-accent-text',
    '--soroe-icon-stroke',
    '--soroe-on-accent',
    '--soroe-on-accent-mark',
    '--soroe-switch-knob',
  ]);
  expect(style['--soroe-on-accent']).toBe('#fff');
  expect(style['--soroe-icon-stroke']).toBe('2');
  expect(tokenStyle({})).toEqual({});
  expect(tokenStyle({ iconTone: 0.2, iconCorners: 'sharp' })).toEqual({
    '--soroe-icon-tone': '0.2',
    '--soroe-icon-cap': 'square',
    '--soroe-icon-join': 'miter',
  });
  // One word for the style of all icons; a strength of its own for two-tone stays
  expect(tokenStyle({ iconStyle: 'solid' })).toEqual({
    '--soroe-icon-solid': '1',
    '--soroe-icon-tone': '0',
  });
  expect(tokenStyle({ iconStyle: 'duotone' })).toEqual({
    '--soroe-icon-solid': '0',
    '--soroe-icon-tone': '0.2',
  });
  expect(tokenStyle({ iconStyle: 'duotone', iconTone: 0.4 })['--soroe-icon-tone']).toBe('0.4');
  // `line` says so, to undo the style of a provider around it
  expect(tokenStyle({ iconStyle: 'line' })).toEqual({
    '--soroe-icon-solid': '0',
    '--soroe-icon-tone': '0',
  });
});

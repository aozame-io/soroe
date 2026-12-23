/** Text at the reader's size (devtools addon). That it equals a real browser: e2e/addonDevtools.spec.ts. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import type { Rendering } from '../../../src/addons/devtools/shared';
import { createTextSizer, scaleSize } from '../../../src/addons/devtools/textSize';
import { flush, setupDom } from '../../dom';

setupDom();

describe('scaleSize', () => {
  const VARIABLES: Record<string, string> = {
    '--rem': '1.5rem',
    '--px': '14px',
    '--both': 'clamp(1rem, 2vw, 20px)',
    '--loop': 'var(--loop)',
  };
  const read = (name: string): string => VARIABLES[name] ?? '';
  const size = (value: string, by: Rendering, root = false): string =>
    scaleSize(value, by, { root, read });
  const ROOT = 'var(--soroe-text-scale, 1)';
  const large = { textScale: 1.25 };
  const all = { textZoom: 2 };

  test('the browser font size: relative sizes of the root element, and keywords', () => {
    expect(size('62.5%', large, true)).toBe(`calc(62.5% * ${ROOT})`);
    expect(size('clamp(1rem, 1em + 1vw, 20px)', large, true)).toBe(
      `clamp(calc(1rem * ${ROOT}), calc(1em * ${ROOT}) + 1vw, 20px)`,
    );
    expect(size('inherit', large, true)).toBe(`calc(100% * ${ROOT})`);
    expect(size('var(--rem)', large, true)).toBe(`calc((var(--rem)) * ${ROOT})`);
    expect(size('medium', large)).toBe('20px');
    expect(size('X-Large', large)).toBe('30px');
  });

  test('the browser font size leaves everything else to the root element', () => {
    for (const value of ['1.5rem', '14px', 'inherit', 'larger', 'var(--rem)', 'var(--px)'])
      expect(size(value, large)).toBe(value);
    expect(size('16px', large, true)).toBe('16px');
    expect(size('var(--px)', large, true)).toBe('var(--px)');
  });

  test('all text: fixed sizes grow too, also from a variable', () => {
    expect(size('14px', all)).toBe('calc(14px * 2)');
    expect(size('small', all)).toBe('26px');
    expect(size('clamp(1rem, 2vw, 20px)', all)).toBe('clamp(1rem, calc(2vw * 2), calc(20px * 2))');
    expect(size('var(--px)', all)).toBe('calc((var(--px)) * 2)');
    expect(size('var(--none, 12px)', all)).toBe('calc((var(--none, 12px)) * 2)');
    // rem already grows with the root element, so only a part of the variable may
    expect(size('var(--both)', all)).toBe('clamp(1rem, calc(2vw * 2), calc(20px * 2))');
    for (const value of ['1.5rem', '1.2em', 'var(--rem)', 'var(--loop)', '1.4'])
      expect(size(value, all)).toBe(value);
  });
});

describe('createTextSizer', () => {
  let sizer: ReturnType<typeof createTextSizer>;
  beforeAll(() => {
    sizer = createTextSizer();
  });
  const own = (): string | undefined =>
    document.querySelector('[data-soroe-text-size]')?.textContent ?? undefined;
  const item = (): HTMLElement => {
    const el = document.querySelector('#item');
    if (!(el instanceof HTMLElement)) throw new Error('no item');
    return el;
  };

  afterEach(() => {
    sizer.set({});
    document.body.innerHTML = '';
  });

  test('all text: styles on elements, also those that change or arrive later', async () => {
    document.body.innerHTML = '<p id="item" style="font-size: 10px; line-height: 20px">a</p>';
    sizer.set({ textZoom: 2 });
    sizer.page();
    sizer.page();
    expect(item().style.fontSize).toBe('calc(10px * 2)');
    expect(item().style.lineHeight).toBe('calc(20px * 2)');
    expect(own()).toContain('26.6666px');

    item().style.fontSize = '12px';
    const late = document.createElement('div');
    late.innerHTML = '<b style="font-size: 8px"></b><i style="color: red"></i>';
    document.body.append(late, 'text');
    await flush();
    expect(item().style.fontSize).toBe('calc(12px * 2)');
    expect(late.querySelector('b')?.style.fontSize).toBe('calc(8px * 2)');

    // Another size starts from what the page wrote, not from what is there now
    sizer.set({ textZoom: 1.5 });
    sizer.page();
    expect(item().style.fontSize).toBe('calc(12px * 1.5)');
    // The browser's font size leaves styles on elements alone
    sizer.set({ textScale: 1.5 });
    sizer.page();
    expect(item().style.fontSize).toBe('12px');
    sizer.set({});
    expect(item().style.cssText).toBe('font-size: 12px; line-height: 20px;');
    expect(late.querySelector('b')?.style.fontSize).toBe('8px');
    expect(own()).toBeUndefined();
  });

  test('rules: rewritten where they are, with their priority, and put back', () => {
    const { style } = document.createElement('p');
    style.setProperty('font-size', '75%', 'important');
    style.setProperty('line-height', '20px');
    sizer.rule(style, 'html');
    expect(style.fontSize).toBe('75%');
    sizer.set({ textScale: 1.5 });
    sizer.page();
    sizer.rule(style, 'html, body');
    expect(style.fontSize).toBe('calc(75% * var(--soroe-text-scale, 1))');
    expect(style.getPropertyPriority('font-size')).toBe('important');
    expect(style.lineHeight).toBe('20px');
    sizer.set({});
    expect([style.fontSize, style.getPropertyPriority('font-size')]).toEqual(['75%', 'important']);

    // Declarations nested in a rule have no selector; one the browser cannot read matches nothing
    const nested = document.createElement('p').style;
    nested.fontSize = 'var(--x, 10px)';
    sizer.set({ textZoom: 2 });
    sizer.rule(nested, undefined);
    expect(nested.fontSize).toBe('calc((var(--x, 10px)) * 2)');
    nested.fontSize = 'var(--y, 4px)';
    sizer.rule(nested, ':::nope');
    expect(nested.fontSize).toBe('calc((var(--y, 4px)) * 2)');
    // The page wrote something else meanwhile: that stays
    nested.fontSize = '3px';
    sizer.set({});
    expect(nested.fontSize).toBe('3px');
  });
});

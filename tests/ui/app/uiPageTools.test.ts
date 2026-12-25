/** `PageTools`, and the tools of `@soroe/ui/page` below it: turned on and off, and what they give (happy-dom). */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { PageToolsProps, PickedColor } from '../../../packages/ui/jsx/index';
import { jsx } from '../../../vendor/preact';
import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { ja } = await import('../../../packages/ui/jsx/lib/wordsJa');
const page = await import('../../../packages/ui/page/index');
const { PageTools, UiProvider } = ui;

const RED = '#ff0000';
let painted = '';
let style: HTMLStyleElement;
beforeEach(() => {
  Object.assign(HTMLCanvasElement.prototype, {
    getContext: () => ({
      clearRect: () => undefined,
      fillRect: () => undefined,
      set fillStyle(value: string) {
        painted = value;
      },
      getImageData: () => ({ data: painted === RED ? [255, 0, 0, 255] : [0, 0, 0, 0] }),
    }),
  });
  Object.defineProperty(globalThis, 'CSS', {
    configurable: true,
    value: { supports: (_: string, value: string) => value.startsWith('#') },
  });
  style = document.createElement('style');
  style.textContent = `body { --brand: ${RED}; --soroe-accent: ${RED}; --tw-ring: ${RED}; --space: 4px }`;
  document.head.append(style);
});
afterEach(() => {
  clear();
  style.remove();
  Reflect.deleteProperty(globalThis, 'EyeDropper');
});

/** What the tools put on the page, outside of the bar. */
const allOver = (selector: string): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>(selector),
];
const oneOver = (selector: string): HTMLElement => {
  const [el] = allOver(selector);
  if (el === undefined) throw new Error(`no ${selector}`);
  return el;
};

const show = async (props: PageToolsProps = {}): Promise<void> => {
  draw(PageTools, props);
  await flush();
};
const press = async (name: string): Promise<void> => {
  named(name).click();
  await flush();
};
const isOn = (name: string): string | null => named(name).getAttribute('aria-pressed');
/** Without a place of its own, which happy-dom has not: the element the pointer is on. */
const pointAt = (el: Element): void => {
  document.elementFromPoint = () => el;
  document.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
};
const click = (el: Element): MouseEvent => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 });
  el.dispatchEvent(event);
  return event;
};
const target = (): HTMLElement => {
  const el = document.createElement('p');
  el.textContent = 'Hello';
  Object.assign(el.style, { backgroundColor: RED, color: RED });
  document.body.append(el);
  return el;
};
/** An eyedropper that takes `hex`, or that the user leaves with Escape. */
const giveDropper = (hex: string | undefined): void => {
  Object.assign(globalThis, {
    EyeDropper: class {
      open = (): Promise<{ sRGBHex: string }> =>
        hex === undefined
          ? Promise.reject(new DOMException('left', 'AbortError'))
          : Promise.resolve({ sRGBHex: hex });
    },
  });
};

describe('the bar', () => {
  test('turns one tool on at a time, and off again, also when it goes', async () => {
    await show();
    await press('Measure');
    expect(isOn('Measure')).toBe('true');
    expect(allOver('[data-soroe-ruler], [data-soroe-measure]')).toHaveLength(2);
    await press('Inspect styles');
    expect(isOn('Measure')).toBe('false');
    expect(allOver('[data-soroe-ruler], [data-soroe-measure]')).toHaveLength(0);
    expect(allOver('[data-soroe-inspect]')).toHaveLength(1);
    await press('Inspect styles');
    expect(allOver('[data-soroe-inspect]')).toHaveLength(0);
    await press('Measure');
    clear();
    expect(allOver('[data-soroe-ruler], [data-soroe-measure]')).toHaveLength(0);
  });

  test('has the tools the app asks for, and speaks its language, over the page too', async () => {
    draw(
      () =>
        jsx(UiProvider, {
          locale: 'ja',
          words: { ja },
          children: jsx(PageTools, { tools: ['inspect', 'measure'] }),
        }),
      {},
    );
    await flush();
    expect(all('[data-soroe-tools] button').map((el) => el.getAttribute('aria-label'))).toEqual([
      'スタイルを見る',
      '寸法を測る',
    ]);
    await press('寸法を測る');
    const rulers = oneOver('[data-soroe-ruler]').shadowRoot;
    expect(rulers?.querySelector('.corner')?.ariaLabel).toBe('ガイド線をすべて消す');
  });

  test('the tools leave the bar itself alone', async () => {
    await show();
    await press('Measure');
    pointAt(named('Measure'));
    expect(oneOver('[data-soroe-measure]').childElementCount).toBe(0);
    const el = target();
    pointAt(el);
    expect(oneOver('[data-soroe-measure]').childElementCount).toBe(5);
    expect(oneOver('[data-soroe-measure]').textContent).toContain('p  0 × 0');
    el.remove();
  });
});

describe('picking a color', () => {
  test('with an eyedropper: shown in each notation and with its variables, and told', async () => {
    giveDropper(RED);
    const onPick = mock<(picked: PickedColor) => void>();
    await show({ onPick });
    await press('Pick a color');
    expect(isOn('Pick a color')).toBe('false');
    expect(onPick).toHaveBeenCalledWith({ hex: RED, color: [255, 0, 0, 1] });
    expect(one('[role="status"]').textContent).toBe('Picked color: #ff0000');
    expect(all('[aria-label="Copy the color"] button').map((el) => el.textContent)).toEqual([
      RED,
      'rgb(255 0 0)',
      'oklch(62.8% 0.2577 29.2)',
    ]);
    expect(all('[aria-label^="CSS variables"] button').map((el) => el.textContent)).toEqual([
      '--brand',
      // An app made with Soroe UI wants its tokens; those Tailwind sets for itself are nobody's
      '--soroe-accent',
    ]);
  });

  test('left with Escape, nothing is told', async () => {
    giveDropper(undefined);
    const onPick = mock<(picked: PickedColor) => void>();
    await show({ onPick });
    await press('Pick a color');
    expect([isOn('Pick a color'), onPick.mock.calls]).toEqual(['false', []]);
  });

  test('without an eyedropper: from the element that is pressed, which does not see the press', async () => {
    const el = target();
    const onPick = mock<(picked: PickedColor) => void>();
    await show({ onPick });
    await press('Pick a color');
    expect(isOn('Pick a color')).toBe('true');
    pointAt(el);
    expect(click(el).defaultPrevented).toBe(true);
    await flush();
    const picked = onPick.mock.calls[0]?.[0];
    expect([picked?.hex, picked?.use, picked?.element === el]).toEqual([
      RED,
      'Background color',
      true,
    ]);
    el.remove();
  });

  test('a second press on its button calls it off', async () => {
    const onPick = mock<(picked: PickedColor) => void>();
    await show({ onPick });
    await press('Pick a color');
    expect(allOver('[data-soroe-color-picker]')).toHaveLength(1);
    await press('Pick a color');
    expect(allOver('[data-soroe-color-picker]')).toHaveLength(0);
    expect([isOn('Pick a color'), onPick.mock.calls]).toEqual(['false', []]);
  });

  test('`pickColor` alone gives nothing once it is called off', async () => {
    const stopping = new AbortController();
    const picking = page.pickColor({ signal: stopping.signal });
    await flush();
    stopping.abort();
    expect(await picking).toBeUndefined();
    const left = page.pickColor();
    await flush();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(await left).toBeUndefined();
  });
});

describe('how the page looks', () => {
  beforeEach(() => {
    // happy-dom has no animations, and no media queries of style sheets
    Object.assign(document, { getAnimations: () => [] });
    Object.defineProperty(document, 'styleSheets', { configurable: true, value: [] });
  });
  afterEach(() => {
    Reflect.deleteProperty(document, 'styleSheets');
  });
  const filter = (): string => document.documentElement.style.filter;
  const pick = async (label: string, value: string): Promise<void> => {
    const select = all('select').find(
      (el) => el.closest('label')?.textContent.startsWith(label) === true,
    );
    if (!(select instanceof HTMLSelectElement)) throw new Error(`no ${label}`);
    select.value = value;
    ['input', 'change'].forEach((type) => {
      select.dispatchEvent(new Event(type, { bubbles: true }));
    });
    await flush();
  };
  const isDark = (): boolean => matchMedia('(prefers-color-scheme: dark)').matches;

  test('the page is left alone until something is chosen, and is put back when the bar goes', async () => {
    const own = globalThis.matchMedia;
    await show({ tools: ['look'] });
    expect(globalThis.matchMedia).toBe(own);
    await pick('Color scheme', 'dark');
    expect(isDark()).toBe(true);
    await pick('Color scheme', 'light');
    expect(isDark()).toBe(false);
    await pick('Vision', 'deuteranopia');
    expect(filter()).toContain('deuteranopia');
    await pick('Vision', 'blurred');
    expect(filter()).toBe('blur(2px)');
    clear();
    expect(filter()).toBe('');
    expect(globalThis.matchMedia).toBe(own);
  });

  test('text size, speed and the check marks', async () => {
    await show({ tools: ['look'] });
    await pick('Text size', '1.5');
    expect(oneOver('[data-soroe-text-size]').textContent).toContain('1.5');
    await pick('Text size', '');
    expect(allOver('[data-soroe-text-size]')).toHaveLength(0);
    await pick('Animations', '0');
    const motion = all('input[type="checkbox"]')[0] as HTMLInputElement | undefined;
    motion?.click();
    await flush();
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    motion?.click();
    await flush();
    expect(motion?.checked).toBe(false);
  });
});

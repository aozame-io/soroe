/** The color picker: notations, contrast, CSS variables, pointing at elements, and the toolbar button (happy-dom). */
import { beforeAll, describe, expect, test } from 'bun:test';

import { contrastWith, formatColor } from '../../../src/addons/colorPicker/color';
import { LOOKUP, PICKED, POINT, VARIABLES } from '../../../src/addons/colorPicker/shared';
import type { Rgba } from '../../../src/addons/devtools/contrast';
import type { ManagerContext } from '../../../src/client/manager/registry';
import type { API } from '../../../src/manager';
import type { PreviewApi } from '../../../src/previewApi';
import { flush, setupDom, waitFor } from '../../dom';

setupDom('<div id="app"></div><div id="storybook-root"><p id="p">Text</p></div>');

const RED: Rgba = [255, 0, 0, 1];
const WHITE: Rgba = [255, 255, 255, 1];

describe('colors', () => {
  // The oklch() values are those of the CSS Color 4 specification and of browsers
  test.each<[Rgba, string, string, string]>([
    [RED, '#ff0000', 'rgb(255 0 0)', 'oklch(62.8% 0.2577 29.2)'],
    [WHITE, '#ffffff', 'rgb(255 255 255)', 'oklch(100% 0 0)'],
    [[0, 0, 0, 1], '#000000', 'rgb(0 0 0)', 'oklch(0% 0 0)'],
    [[0, 0, 255, 0.5], '#0000ff80', 'rgb(0 0 255 / 0.5)', 'oklch(45.2% 0.3132 264.1 / 0.5)'],
  ])('%p in every notation', (color, hex, rgb, oklch) => {
    expect(formatColor(color, 'HEX')).toBe(hex);
    expect(formatColor(color, 'RGB')).toBe(rgb);
    expect(formatColor(color, 'OKLCH')).toBe(oklch);
  });

  test('contrast is rounded down and named by what it is enough for', () => {
    expect(contrastWith([0, 0, 0, 1], WHITE)).toEqual({ ratio: '21.00', passes: 'AAA' });
    expect(contrastWith([118, 118, 118, 1], WHITE)).toEqual({ ratio: '4.54', passes: 'AA' });
    expect(contrastWith([119, 119, 119, 1], WHITE)).toEqual({ ratio: '4.47', passes: 'AA large' });
    expect(contrastWith(WHITE, WHITE).passes).toBeUndefined();
  });
});

/** happy-dom paints nothing: a canvas that knows `#rrggbb` and `rgb()`. */
function fakeCanvas(): void {
  let color: Rgba = [0, 0, 0, 0];
  const parse = (text: string): Rgba => {
    const hex = /^#(?<v>[\da-f]{6})$/iu.exec(text)?.groups?.['v'];
    if (hex !== undefined) {
      const n = Number.parseInt(hex, 16);
      return [n >> 16, (n >> 8) & 255, n & 255, 1];
    }
    const [r = 0, g = 0, b = 0] = (text.match(/\d+/gu) ?? []).map(Number);
    return text.startsWith('rgb') ? [r, g, b, 1] : [0, 0, 0, 0];
  };
  Object.assign(HTMLCanvasElement.prototype, {
    getContext: () => ({
      clearRect: () => undefined,
      fillRect: () => undefined,
      set fillStyle(value: string) {
        color = parse(value);
      },
      getImageData: () => ({ data: [color[0], color[1], color[2], color[3] * 255] }),
    }),
  });
}

type Listener = (...args: unknown[]) => void;
/** An `on` / `emit` pair that records what is sent. */
function wire() {
  const listeners: Record<string, Listener> = {};
  const sent: unknown[][] = [];
  return {
    sent,
    listeners,
    api: {
      on: (event: string, fn: Listener) => {
        listeners[event] = fn;
      },
      emit: (...args: unknown[]) => {
        sent.push(args);
      },
    },
  };
}

describe('in the canvas', () => {
  const channel = wire();
  const label = (): Element | null => document.querySelector('[data-soroe-color-picker]');
  const p = (): HTMLElement => {
    const el = document.querySelector<HTMLElement>('#p');
    if (el === null) throw new Error('no #p');
    return el;
  };

  beforeAll(async () => {
    fakeCanvas();
    // happy-dom takes anything for a color
    Object.defineProperty(globalThis, 'CSS', {
      configurable: true,
      value: { supports: (_name: string, value: string) => value !== '4px' },
    });
    document.head.innerHTML =
      '<style>#p { --brand: #ff0000; --tw-x: #ff0000; --size: 4px; --other: #00ff00 } @media all { #p { --brand-too: #ff0000 } }</style>';
    p().style.color = '#ff0000';
    p().style.backgroundColor = '#00ff00';
    document.elementFromPoint = () => p();
    const { default: addon } = await import('../../../src/addons/colorPicker/preview');
    addon.setup?.(channel.api as unknown as PreviewApi);
  });

  test('names the variables with the color, but not those of tools', async () => {
    channel.listeners[LOOKUP]?.(RED);
    await waitFor(() => channel.sent.length > 0);
    expect(channel.sent.pop()).toEqual([VARIABLES, RED, ['--brand', '--brand-too']]);
  });

  test('picks from the element clicked, and the story does not see the click', async () => {
    let clicks = 0;
    p().addEventListener('click', () => {
      clicks += 1;
    });
    channel.listeners[POINT]?.(true);
    await waitFor(() => label() !== null);
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
    expect(label()?.textContent).toBe('#00ff00  Background color');
    p().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    expect(clicks).toBe(0);
    expect(channel.sent.shift()).toEqual([
      PICKED,
      { color: [0, 255, 0, 1], use: 'Background color' },
    ]);
    expect(label()).toBeNull();
    await waitFor(() => channel.sent.length > 0);
    expect(channel.sent.shift()).toEqual([VARIABLES, [0, 255, 0, 1], ['--other']]);
  });

  test('Tab and Enter pick too; Escape and the button give up', async () => {
    channel.listeners[POINT]?.(true);
    await waitFor(() => label() !== null);
    p().dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    expect(label()?.textContent).toBe('#ff0000  Text color');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(channel.sent.shift()).toEqual([PICKED, { color: RED, use: 'Text color' }]);
    await waitFor(() => channel.sent.length > 0);
    channel.sent.length = 0;

    channel.listeners[POINT]?.(true);
    await waitFor(() => label() !== null);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(channel.sent).toEqual([[PICKED, undefined]]);

    channel.listeners[POINT]?.(true);
    channel.listeners[POINT]?.(false);
    await flush();
    expect(label()).toBeNull();
  });

  test('shapes give their fill or stroke; without any background it is white', async () => {
    const { colorAt } = await import('../../../src/addons/colorPicker/pointer');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    document.body.append(svg);
    svg.style.setProperty('fill', '#ff0000');
    expect(colorAt(svg)).toEqual({ color: RED, use: 'Fill color' });
    svg.style.setProperty('fill', 'none');
    svg.style.setProperty('stroke', '#ff0000');
    expect(colorAt(svg)).toEqual({ color: RED, use: 'Stroke color' });
    const empty = document.createElement('div');
    document.body.append(empty);
    expect(colorAt(empty)).toEqual({ color: WHITE, use: 'Background color' });
    svg.remove();
    empty.remove();
  });
});

describe('in the toolbar', () => {
  const channel = wire();
  let shortcut: (() => void) | undefined;
  let answers: (() => Promise<{ sRGBHex: string }>)[] = [];
  const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
  const dialog = (): HTMLElement | null => document.querySelector('[role="dialog"]');
  const press = (name: string): void => {
    const found = [...document.querySelectorAll('button')].find((b) =>
      [b.ariaLabel, b.getAttribute('aria-label'), b.textContent].includes(name),
    );
    if (found === undefined) throw new Error(`no button ${name}`);
    found.click();
  };
  const give = (hex: string) => () => Promise.resolve({ sRGBHex: hex });

  beforeAll(async () => {
    fakeCanvas();
    const registry = await import('../../../src/client/manager/registry');
    const { loadAddons } = await import('../../../src/client/manager/storybookApi');
    await import('../../../src/addons/colorPicker/manager');
    loadAddons({
      ...channel.api,
      setAddonShortcut: async (_id: string, s: { action: () => void }) => {
        shortcut = s.action;
      },
    } as unknown as API);
    const el = registry
      .visibleTools(ctx, 'start')
      .find((t) => t.id === 'soroe/color-picker/tool')
      ?.render(ctx);
    if (!(el instanceof HTMLElement)) throw new Error('no tool');
    document.body.replaceChildren(el);
  });
  const eyedropper = (): void => {
    class EyeDropper {
      open = (): Promise<{ sRGBHex: string }> =>
        answers.shift()?.() ?? Promise.reject(new Error('broken'));
    }
    Reflect.set(globalThis, 'EyeDropper', EyeDropper);
  };

  test('shows a color, then its variables, then the contrast with the next one', async () => {
    eyedropper();
    answers = [give('#ffffff'), give('#ff0000')];
    press('Pick a color [C]');
    await waitFor(() => dialog() !== null);
    expect(channel.sent.at(-1)).toEqual([LOOKUP, WHITE]);
    expect(dialog()?.textContent).not.toContain('CSS variables');
    expect(dialog()?.style.transition).toBe('');
    channel.listeners[VARIABLES]?.(RED, ['--late']); // the answer for another color
    channel.listeners[VARIABLES]?.(WHITE, []);
    expect(dialog()?.textContent).toContain('No CSS variable has this color.');
    channel.listeners[VARIABLES]?.(
      WHITE,
      Array.from({ length: 10 }, (_, i) => `--v${String(i)}`),
    );
    expect(dialog()?.textContent).toContain('--v7+2');
    expect(dialog()?.style.transition).toBe('none'); // the same box: it does not fade in again

    press('Pick another color');
    await waitFor(() => dialog()?.textContent.includes('#ff0000') === true);
    expect(dialog()?.textContent).toContain('On the color before3.99:1AA, large text');
    dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    dialog()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(dialog()).toBeNull();
    expect(document.activeElement?.ariaLabel).toBe('Pick a color [C]');
  });

  test('giving up shows nothing', async () => {
    channel.sent.length = 0;
    answers = [() => Promise.reject(new DOMException('no', 'AbortError'))];
    shortcut?.();
    shortcut?.(); // already open
    await flush();
    expect(dialog()).toBeNull();
    expect(channel.sent).toEqual([]);
  });

  test('without an eyedropper, or when it fails, asks for an element in the canvas', async () => {
    answers = [];
    shortcut?.();
    await flush();
    expect(channel.sent.pop()).toEqual([POINT, true]);
    shortcut?.();
    expect(channel.sent.pop()).toEqual([POINT, false]);

    Reflect.deleteProperty(globalThis, 'EyeDropper');
    shortcut?.();
    await flush();
    channel.listeners[PICKED]?.(undefined);
    expect(dialog()).toBeNull();
    shortcut?.();
    await flush();
    channel.listeners[PICKED]?.({ color: RED, use: 'Text color' });
    expect(dialog()?.textContent).toContain('Text color');
    press('Copy #ff0000');
    press('Close');
    expect(dialog()).toBeNull();
  });
});

/** The boxes that Measure and Inspect draw on an element, and when Measure is there at all (happy-dom). */
import { afterEach, describe, expect, test } from 'bun:test';

import type { PreviewApi } from '../../../src/previewApi';
import type { StoryContext } from '../../../src/types';
import { setupDom, waitFor } from '../../dom';

setupDom();

type Place = { left: string; top: string; width: string; height: string };
const placeOf = ({ style }: HTMLElement): Place => ({
  left: style.left,
  top: style.top,
  width: style.width,
  height: style.height,
});
const at = (left: number, top: number, width: number, height: number): Place => ({
  left: `${String(left)}px`,
  top: `${String(top)}px`,
  width: `${String(width)}px`,
  height: `${String(height)}px`,
});
const all = (root: ParentNode, selector: string): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(selector),
];
function boxed(rect: DOMRect): HTMLElement {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => rect;
  document.body.append(el);
  return el;
}
afterEach(() => {
  document.body.replaceChildren();
});

describe('the boxes of an element', () => {
  const move = (): void => {
    document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
  };
  const target = (rect: DOMRect): HTMLElement => {
    const el = boxed(rect);
    Object.assign(el.style, { margin: '1px 2px 3px 4px', padding: '10px 20px' });
    for (const [side, width] of Object.entries({ top: 5, right: 6, bottom: 7, left: 8 }))
      el.style.setProperty(`border-${side}-width`, `${String(width)}px`);
    return el;
  };

  test('margin, border, padding and content are where the browser lays them out', async () => {
    const { createHoverOverlay } = await import('../../../src/addons/measure/overlay');
    const overlay = createHoverOverlay({ name: 'soroeTest', label: () => 'x' });
    const el = target(new DOMRect(100, 200, 300, 150));
    let under: Element | null = el;
    document.elementFromPoint = () => under;
    overlay.enable();
    move();
    const root = document.querySelector<HTMLElement>('[data-soroe-test]');
    expect(root?.style.position).toBe('fixed');
    expect(root?.style.pointerEvents).toBe('none');
    const parts = (): HTMLElement[] => all(root ?? document, ':scope > div');
    expect(parts().slice(0, 4).map(placeOf)).toEqual([
      at(96, 199, 306, 154),
      at(100, 200, 300, 150),
      at(108, 205, 286, 138),
      at(128, 215, 246, 118),
    ]);
    // Three frames, and the content filled
    expect(
      parts()
        .slice(0, 4)
        .map((p) => p.style.background === 'transparent'),
    ).toEqual([true, true, true, false]);
    // The label is below the margin
    expect(parts()[4]?.style.left).toBe('100px');
    expect(parts()[4]?.style.top).toBe('357px');

    // Without room below, it goes above
    el.getBoundingClientRect = () => new DOMRect(100, 200, 300, innerHeight - 200);
    globalThis.dispatchEvent(new Event('scroll'));
    expect(parts()[4]?.style.top).toBe('195px');
    // and neither off the left nor the right edge
    el.getBoundingClientRect = () => new DOMRect(-50, 200, 30, 10);
    globalThis.dispatchEvent(new Event('scroll'));
    expect(parts()[4]?.style.left).toBe('4px');

    // The page itself has no boxes
    under = document.body;
    move();
    expect(parts()).toHaveLength(0);
    under = el;
    move();
    expect(parts()).toHaveLength(5);
    under = document.documentElement;
    move();
    expect(parts()).toHaveLength(0);
    overlay.disable();
    expect(document.querySelector('[data-soroe-test]')).toBeNull();
  });

  test('it is drawn again only for another element, and never after it is off', async () => {
    const { createHoverOverlay } = await import('../../../src/addons/measure/overlay');
    let drawn = 0;
    const overlay = createHoverOverlay({
      name: 'soroeTest',
      label: () => 'x',
      onDraw: () => {
        drawn += 1;
      },
    });
    const el = target(new DOMRect(0, 0, 10, 10));
    document.elementFromPoint = () => el;
    overlay.enable();
    move();
    move();
    expect(drawn).toBe(1);
    overlay.disable();
    move();
    globalThis.dispatchEvent(new Event('scroll'));
    expect(drawn).toBe(1);
  });

  test('four equal sides are one number', async () => {
    const { formatSides, px } = await import('../../../src/addons/measure/overlay');
    expect(formatSides({ top: 4, right: 4, bottom: 4, left: 4 })).toBe('4');
    expect(formatSides({ top: 4, right: 4, bottom: 4, left: 5 })).toBe('4 4 4 5');
    expect(formatSides({ top: 4, right: 4, bottom: 5, left: 4 })).toBe('4 4 5 4');
    expect(formatSides({ top: 1, right: 4, bottom: 4, left: 4 })).toBe('1 4 4 4');
    expect(px(1.006)).toBe('1.01');
  });

  test('the element at a point: inside shadow roots, and not a ruler', async () => {
    const { elementAt } = await import('../../../src/addons/measure/overlay');
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const inner = document.createElement('b');
    shadow.append(inner);
    const ruler = document.createElement('div');
    ruler.dataset['soroeRuler'] = '';
    document.elementFromPoint = () => host;
    shadow.elementFromPoint = () => inner;
    expect(elementAt(1, 1)).toBe(inner);
    shadow.elementFromPoint = () => null; // on the host itself
    expect(elementAt(1, 1)).toBe(host);
    shadow.elementFromPoint = () => host;
    expect(elementAt(1, 1)).toBe(host);
    document.elementFromPoint = () => ruler;
    document.elementsFromPoint = () => [ruler, inner, host];
    expect(elementAt(1, 1)).toBeNull();
    expect(elementAt(1, 1, true)).toBe(inner);
  });
});

test('Measure left on while the rulers load has them once they are there', async () => {
  const { default: addon } = await import('../../../src/addons/measure/preview');
  let rendered: ((ctx: StoryContext) => unknown) | undefined;
  addon.setup?.({
    onStoryRendered: (fn: typeof rendered) => {
      rendered = fn;
    },
    onStoryCleanup: () => undefined,
  } as unknown as PreviewApi);
  const show = (measureEnabled: boolean): void => {
    rendered?.({ globals: { measureEnabled }, viewMode: 'story' } as unknown as StoryContext);
  };
  show(true);
  await waitFor(() => document.querySelector('[data-soroe-ruler]') !== null);
  show(false);
  expect(document.querySelector('[data-soroe-ruler]')).toBeNull();
});

test('Measure follows its global: boxes and rulers on stories, nothing on docs pages', async () => {
  const { default: addon } = await import('../../../src/addons/measure/preview');
  expect(addon.initialGlobals).toEqual({ measureEnabled: false });
  let rendered: ((ctx: StoryContext) => unknown) | undefined;
  let cleanup: (() => unknown) | undefined;
  addon.setup?.({
    onStoryRendered: (fn: typeof rendered) => {
      rendered = fn;
    },
    onStoryCleanup: (fn: typeof cleanup) => {
      cleanup = fn;
    },
  } as unknown as PreviewApi);
  const show = (measureEnabled: unknown, viewMode = 'story'): void => {
    rendered?.({ globals: { measureEnabled }, viewMode } as unknown as StoryContext);
  };
  const boxes = (): Element | null => document.querySelector('[data-soroe-measure]');
  const rulers = (): Element | null => document.querySelector('[data-soroe-ruler]');

  show(undefined);
  show(true, 'docs');
  await Bun.sleep(5);
  expect([boxes(), rulers()]).toEqual([null, null]);

  show(true);
  // Turned off while the rulers are still loading: they do not come
  show(false);
  await import('../../../src/addons/measure/rulers');
  await Bun.sleep(5);
  expect([boxes(), rulers()]).toEqual([null, null]);

  show(true);
  await waitFor(() => rulers() !== null);
  const el = boxed(new DOMRect(10, 20, 30.5, 40));
  el.style.margin = '1px 2px';
  document.elementFromPoint = () => el;
  document.dispatchEvent(new PointerEvent('pointermove', { clientX: 1, clientY: 1 }));
  expect(boxes()?.textContent).toBe('div  30.5 × 40\nmargin 1 2 1 2  border 0  padding 0');
  await cleanup?.();
  expect([boxes(), rulers()]).toEqual([null, null]);
  show(true);
  expect(rulers()).not.toBeNull();
  show(false);
  expect([boxes(), rulers()]).toEqual([null, null]);
});

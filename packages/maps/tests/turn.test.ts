/** Turning the globe: by a drag, a throw, a click and the keyboard, beside zooming. */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import { setupDom, waitFor } from '../../../tests/dom';
import { all, clear, draw, one } from '../../../tests/stage';
import { placeAt, projectionOf } from '../src/geo/project';
import type { WorldMapProps } from '../src/index';
import { rolling } from '../src/rolling';

setupDom();
const maps = await import('../src/index');

let calm: { mockRestore: () => void } | undefined;
afterEach(() => {
  calm?.mockRestore();
  calm = undefined;
  clear();
});

/** As for a visitor who asked for less motion: a turn is there at once. */
function withoutMotion(): void {
  const answer = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
  Object.defineProperty(answer, 'matches', { value: true });
  calm = spyOn(globalThis, 'matchMedia').mockReturnValue(answer);
}

const globe: WorldMapProps = {
  label: 'Users',
  data: [{ country: 'JP', users: 12_900 }],
  value: 'users',
  locale: 'en',
  projection: 'orthographic',
  center: [140, 20],
  zoom: true,
};
const show = (props: WorldMapProps): void => draw(maps.WorldMap, props);
const svg = (): HTMLElement => one('svg[data-plot]');
const has = (id: string): boolean => all(`path[data-id="${id}"][role]`).length > 0;
const path = (id: string): string | null => one(`path[data-id="${id}"][role]`).getAttribute('d');
const ready = (): Promise<void> => waitFor(() => all('path[tabindex="0"]').length > 0);
const pointer = (on: EventTarget, type: string, more: PointerEventInit = {}): boolean =>
  on.dispatchEvent(
    new PointerEvent(type, { bubbles: true, pointerId: 1, clientX: 0, clientY: 0, ...more }),
  );
/** The map is 500 pixels wide here: a drag over its half is most of a quarter turn. */
function sized(): void {
  svg().getBoundingClientRect = () => new DOMRect(0, 0, 500, 500);
  svg().setPointerCapture = () => undefined;
}
async function begin(props: WorldMapProps = globe): Promise<void> {
  withoutMotion();
  show(props);
  await ready();
  sized();
}

describe('a globe that turns', () => {
  test('a drag turns it, and the click after the drag does not', async () => {
    await begin();
    expect([has('JP'), has('BR')]).toEqual([true, false]);
    pointer(svg(), 'pointerdown', { clientX: 450 });
    pointer(globalThis, 'pointermove', { clientX: 250 });
    pointer(globalThis, 'pointermove', { clientX: 50 });
    pointer(globalThis, 'pointerup', { clientX: 50 });
    await waitFor(() => has('BR'));
    const after = path('BR');
    svg().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50, clientY: 250 }));
    // The hand is gone: moving the pointer does nothing
    pointer(globalThis, 'pointermove', { clientX: 400 });
    await Bun.sleep(40);
    expect(path('BR')).toBe(after);
  });

  test('a small move is a click, and a click turns the globe to that place', async () => {
    await begin();
    pointer(svg(), 'pointerdown', { clientX: 480, clientY: 250 });
    pointer(globalThis, 'pointermove', { clientX: 482, clientY: 250 });
    pointer(globalThis, 'pointerup', { clientX: 482, clientY: 250 });
    // Beside the disc there is no place
    const before = path('JP');
    svg().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 2, clientY: 2 }));
    await Bun.sleep(20);
    expect(path('JP')).toBe(before);
    svg().dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 480, clientY: 250 }));
    await waitFor(() => has('BR'));
  });

  test('a finger going sideways turns it, one going up scrolls the page, two are for zooming', async () => {
    await begin();
    const before = path('JP');
    const finger = { pointerType: 'touch' };
    pointer(svg(), 'pointerdown', finger);
    pointer(globalThis, 'pointermove', { ...finger, clientX: 2, clientY: 30 });
    pointer(globalThis, 'pointermove', { ...finger, clientX: 90, clientY: 60 });
    pointer(globalThis, 'pointercancel', finger);
    pointer(svg(), 'pointerdown', finger);
    pointer(svg(), 'pointerdown', { ...finger, pointerId: 2 });
    pointer(globalThis, 'pointermove', { ...finger, clientX: 90 });
    pointer(globalThis, 'pointerup', finger);
    await Bun.sleep(40);
    expect(path('JP')).toBe(before);
    pointer(svg(), 'pointerdown', finger);
    pointer(globalThis, 'pointermove', { ...finger, clientX: 60, clientY: 10 });
    pointer(globalThis, 'pointerup', finger);
    await waitFor(() => path('JP') !== before);
  });

  test('the country that the keyboard goes to comes to the middle', async () => {
    await begin();
    const land = one('path[data-id="NZ"][role]');
    land.focus();
    await waitFor(() => {
      const [x = 1e4, y = 1e4] = (/^M(-?\d+) (-?\d+)/u.exec(path('NZ') ?? '') ?? [])
        .slice(1)
        .map(Number);
      return Math.hypot(x, y) < 500;
    });
    expect(document.activeElement).toBe(land);
  });

  test('zooming stays, and the frame does not move while a country in focus turns away', async () => {
    await begin({ ...globe, center: 'JP', focus: 'JP' });
    const frame = svg().getAttribute('viewBox');
    const before = path('JP');
    pointer(svg(), 'pointerdown');
    pointer(globalThis, 'pointermove', { clientX: 60 });
    pointer(globalThis, 'pointerup', { clientX: 60 });
    await waitFor(() => !has('JP') || path('JP') !== before);
    expect(svg().getAttribute('viewBox')).toBe(frame);
    one('[data-zoom="in"]').click();
    await waitFor(() => svg().getAttribute('viewBox') !== frame);
  });

  test('stays still without `zoom`, with `turn={false}`, and on a flat map', async () => {
    // oxlint-disable-next-line no-restricted-syntax -- one map after the other on the same stage
    for (const props of [
      { ...globe, zoom: false },
      { ...globe, turn: false },
      { ...globe, projection: 'mollweide' as const },
    ]) {
      show(props);
      // oxlint-disable-next-line no-await-in-loop -- as above
      await ready();
      sized();
      const before = path('JP');
      pointer(svg(), 'pointerdown');
      pointer(globalThis, 'pointermove', { clientX: 200 });
      pointer(globalThis, 'pointerup', { clientX: 200 });
      // oxlint-disable-next-line no-await-in-loop -- as above
      await Bun.sleep(30);
      expect(path('JP')).toBe(before);
    }
  });
});

describe('the motion', () => {
  test('rolls on after a throw and comes to rest, but not after a hand that was still', async () => {
    let lon = 0;
    const roll = rolling(
      (by) => {
        lon += by;
      },
      () => undefined,
    );
    [0, 1, 2, 3, 4, 5].forEach((at) => {
      roll.by(4, 0, 1000 + at * 16);
    });
    roll.letGo(1085);
    expect(lon).toBeCloseTo(24, 6);
    await waitFor(() => lon > 30);
    roll.stop();
    const stopped = lon;
    [0, 1, 2, 3, 4, 5].forEach((at) => {
      roll.by(4, 0, 2000 + at * 16);
    });
    roll.letGo(2300);
    await Bun.sleep(50);
    expect(lon).toBeCloseTo(stopped + 24, 6);
  });

  test('goes to a place in steps and ends there', async () => {
    const parts: number[] = [];
    rolling(
      () => undefined,
      (_, part) => {
        parts.push(part);
      },
    ).to([10, 10]);
    await waitFor(() => parts.at(-1) === 1, 3000);
    expect(parts.length).toBeGreaterThan(3);
    expect(parts[0]).toBeLessThan(1);
  });

  test('a place on the disc is the place that was put there', () => {
    const middle = { lon: 140, lat: 20 };
    (['orthographic', 'azimuthal-equidistant'] as const).forEach((name) => {
      const [x, y] = projectionOf(name, middle.lat)(100 - middle.lon, 45);
      const [lon = 0, lat = 0] = placeAt(name, middle, [x, y]) ?? [];
      expect(lon).toBeCloseTo(100, 1);
      expect(lat).toBeCloseTo(45, 1);
      expect(placeAt(name, middle, [0, 0])).toEqual([140, 20]);
      expect(placeAt(name, middle, [9000, 0])).toBeNull();
    });
    expect(placeAt('mercator', middle, [0, 0])).toBeNull();
  });
});

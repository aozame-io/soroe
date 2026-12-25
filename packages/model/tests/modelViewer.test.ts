/** The drawn viewer: its buttons, its keys, what it tells and how it fails. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, clear, draw, named } from '../../../tests/stage';
import { ModelError, type ModelErrorKind, type ModelInfo } from '../src/engine';
import type { ModelStylesProps } from '../src/modelStyles';
import type { ModelViewerProps } from '../src/modelViewer';
import type { Camera } from '../src/orbit';
import {
  box,
  key,
  modelFiles,
  ModelStyles,
  ModelViewer,
  OBJ,
  press,
  said,
  show,
  views,
} from './drawn';
import { fakeEngine } from './fakeEngine';

const { StyleTag } = await import('../src/styleTag');
const realFetch = globalThis.fetch;

beforeEach(() => {
  (
    [
      ['clientWidth', 400],
      ['clientHeight', 300],
    ] as const
  ).forEach(([name, value]) => {
    Object.defineProperty(HTMLElement.prototype, name, { value, configurable: true });
  });
  HTMLElement.prototype.setPointerCapture = () => undefined;
});
afterEach(() => {
  clear();
  globalThis.fetch = realFetch;
});
const answer = (make: () => Response | Promise<Response>) => {
  const asked = mock(async (_url: string) => make());
  globalThis.fetch = Object.assign(asked, {
    preconnect: () => undefined,
  }) as unknown as typeof fetch;
  return asked;
};
const last = (drawn: readonly Camera[]): Camera | undefined => drawn.at(-1);

describe('a model', () => {
  test('is drawn from a corner, and told', async () => {
    const { engine, scene, drawn, open } = fakeEngine();
    const onLoad = mock((_info: ModelInfo) => undefined);
    await show({ engine, onLoad });
    await waitFor(() => drawn.length > 0);
    expect(last(drawn)).toEqual({ turn: 35, tilt: 20, distance: 1, target: [0, 0, 0] });
    expect(scene.draw.mock.calls[0]?.[1]).toMatchObject({ width: 400, height: 300 });
    expect(open.mock.calls[0]?.[1]).toMatchObject({ format: 'obj', bytes: OBJ, base: undefined });
    expect(open.mock.calls[0]?.[2]).toEqual({ up: 'y', assets: undefined });
    expect(onLoad.mock.calls).toEqual([[scene.info]]);
    expect(box().getAttribute('aria-label')).toBe('A chair');
    const hint = document.querySelector(`[id="${box().getAttribute('aria-describedby') ?? ''}"]`);
    expect(hint?.textContent).toContain('Arrow keys');
    expect(views().value).toBe('corner');
    expect(said()).toBe('');
  });
  test('stands still: nothing is painted until something changes', async () => {
    const { engine, drawn } = fakeEngine();
    await show({ engine });
    await waitFor(() => drawn.length > 0);
    const before = drawn.length;
    await Bun.sleep(60);
    expect(drawn.length).toBe(before);
  });
  test('comes from an address, with what the app says of it', async () => {
    const asked = answer(() => new Response(OBJ));
    const { engine, open } = fakeEngine();
    await show({
      engine,
      src: new URL('http://localhost:6006/chair.obj'),
      up: 'z',
      assets: '/three/',
    });
    expect(String(asked.mock.calls[0]?.[0])).toBe('http://localhost:6006/chair.obj');
    expect(open.mock.calls[0]?.[1].base).toBe('http://localhost:6006/chair.obj');
    expect(open.mock.calls[0]?.[2]).toEqual({ up: 'z', assets: 'http://localhost:6006/three/' });
    // The same address made anew is the same file; another view goes there
    const props = { label: 'A chair', engine, up: 'z', assets: '/three/' } as const;
    draw<ModelViewerProps>(ModelViewer, {
      ...props,
      src: new URL('http://localhost:6006/chair.obj'),
      view: 'top',
    });
    await waitFor(() => views().value === 'top');
    expect(open).toHaveBeenCalledTimes(1);
    draw(ModelViewer, { ...props, src: new Blob([OBJ]) });
    await waitFor(() => open.mock.calls.length === 2);
  });
  test('is given back when the viewer goes, also while it is on its way', async () => {
    const { engine, scene } = fakeEngine();
    await show({ engine });
    clear();
    await waitFor(() => scene.close.mock.calls.length === 1);
    const late = Promise.withResolvers<typeof scene>();
    const open = mock(() => late.promise);
    draw(ModelViewer, { src: OBJ, label: 'A chair', engine: { open } });
    await waitFor(() => open.mock.calls.length === 1);
    clear();
    await Bun.sleep(80);
    late.resolve(scene);
    await waitFor(() => scene.close.mock.calls.length === 2);
  });
});

describe('the buttons', () => {
  test('turn, zoom and go to a view', async () => {
    const { engine, drawn } = fakeEngine();
    await show({ engine, view: 'front' });
    press('Turn left');
    await waitFor(() => said() === 'Front right');
    await waitFor(() => views().value === '');
    press('Turn right');
    await waitFor(() => views().value === 'front');
    press('Zoom in');
    await waitFor(() => last(drawn)?.distance === 0.8);
    press('Zoom out');
    await waitFor(() => last(drawn)?.distance === 1);
    views().value = 'top';
    views().dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor(() => said() === 'Top');
    expect(last(drawn)).toMatchObject({ turn: 0, tilt: 90 });
  });
  test('show the edges, and what there is to know', async () => {
    const { engine, scene } = fakeEngine();
    await show({ engine });
    press('Show edges');
    await waitFor(() => named('Show edges').getAttribute('aria-pressed') === 'true');
    expect(scene.setLines.mock.lastCall).toEqual([true]);
    press('Details');
    await waitFor(() => all('dl').length === 1);
    expect(all('dd').map((el) => el.textContent)).toEqual(['GLB', '2 × 0.5 × 2 m', '1,200', '640']);
  });
  test('a cloud of points has no triangles, and an STL no unit', async () => {
    await show({ engine: fakeEngine({ format: 'stl', triangles: 0 }).engine });
    press('Details');
    await waitFor(() => all('dl').length === 1);
    expect(all('dd').map((el) => el.textContent)).toEqual(['STL', '2 × 0.5 × 2', '640']);
  });
  test('play an animation, and another one', async () => {
    const { engine, scene } = fakeEngine({ animations: ['Walk', 'Run'] });
    await show({ engine });
    press('Play');
    await waitFor(() => scene.pose.mock.calls.length > 2);
    expect(scene.pose.mock.lastCall?.[0]).toBe('Walk');
    const list = named('Animation') as HTMLSelectElement;
    list.value = 'Run';
    list.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor(() => scene.pose.mock.lastCall?.[0] === 'Run');
    press('Pause');
    await waitFor(() => all('[aria-label="Play"]').length === 1);
    await Bun.sleep(40);
    const before = scene.pose.mock.calls.length;
    await Bun.sleep(60);
    expect(scene.pose.mock.calls.length).toBe(before);
  });
});

describe('the keys', () => {
  test('turn, move, zoom and go back', async () => {
    const { engine, drawn } = fakeEngine();
    await show({ engine, view: 'front' });
    expect(key('ArrowLeft').defaultPrevented).toBe(true);
    key('ArrowDown');
    await waitFor(() => last(drawn)?.turn === 15);
    expect(last(drawn)?.tilt).toBe(15);
    expect(said()).toBe('Front, from above');
    key('ArrowRight', { shiftKey: true });
    key('+');
    await waitFor(() => last(drawn)?.distance === 0.8);
    expect(last(drawn)?.target[0]).toBeLessThan(0);
    key('-');
    key('Home');
    await waitFor(() => views().value === 'front');
    expect(last(drawn)).toEqual({ turn: 0, tilt: 0, distance: 1, target: [0, 0, 0] });
  });
  test('that are not for the model stay with the browser', async () => {
    await show();
    expect(key('Tab').defaultPrevented).toBe(false);
    expect(key('+', { ctrlKey: true }).defaultPrevented).toBe(false);
  });
});

describe('a hand on the picture', () => {
  const pointer = (type: string, x: number, more: PointerEventInit = {}): void => {
    box().dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, button: 0, ...more }));
  };
  test('turns, moves and looks at a place', async () => {
    const { engine, drawn } = fakeEngine();
    await show({ engine, view: 'front' });
    pointer('pointerdown', 0);
    pointer('pointermove', -30);
    pointer('pointerup', -30);
    await waitFor(() => last(drawn)?.turn === 15);
    pointer('pointerdown', 0, { shiftKey: true });
    pointer('pointermove', 30);
    pointer('pointerup', 30);
    await waitFor(() => (last(drawn)?.target[0] ?? 0) !== 0);
    box().focus();
    box().dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }));
    await waitFor(() => (last(drawn)?.distance ?? 1) < 1);
    box().dispatchEvent(new MouseEvent('dblclick', { clientX: 200, clientY: 100 }));
    await waitFor(() => last(drawn)?.target[0] === 0.2);
    expect(last(drawn)?.target).toEqual([0.2, 0, 0.1]);
    // Beside the model there is nothing to look at
    box().dispatchEvent(new MouseEvent('dblclick', { clientX: 20, clientY: 100 }));
    await Bun.sleep(40);
    expect(last(drawn)?.target).toEqual([0.2, 0, 0.1]);
  });
});

test('a glide passes the places between, where motion is welcome', async () => {
  const { engine, drawn } = fakeEngine();
  await show({ engine, view: 'front' });
  await waitFor(() => drawn.length > 0);
  // The token that a page has: without it, and for those who asked for less motion, it is there at once
  box().style.setProperty('--soroe-motion-slow', '0.2s');
  press('Turn left');
  await waitFor(() => last(drawn)?.turn === 45);
  expect(drawn.some(({ turn }) => turn > 0 && turn < 45)).toBe(true);
  await waitFor(() => said() === 'Front right');
});

describe('a model that cannot be shown', () => {
  test.each([
    ['missing', () => new Response('', { status: 404 }), true],
    ['network', () => new Response('', { status: 500 }), true],
    ['network', () => Promise.reject(new TypeError('offline')), true],
    ['invalid', () => new Response('<!doctype html>'), false],
  ] as [ModelErrorKind, () => Response, boolean][])('%s', async (kind, make, again) => {
    const asked = answer(make);
    const onError = mock((_error: ModelError) => undefined);
    await show({ src: '/chair.glb', onError });
    expect(onError.mock.calls[0]?.[0].kind).toBe(kind);
    expect(all('button').some((el) => el.textContent === 'Try again')).toBe(again);
    if (!again) return;
    answer(() => new Response(OBJ));
    all('button')
      .find((el) => el.textContent === 'Try again')
      ?.click();
    await waitFor(() => !(named('Turn left') as HTMLButtonElement).disabled);
    expect(asked).toHaveBeenCalledTimes(1);
  });
  test('an answer that breaks off is a failure of the network', async () => {
    const body = new ReadableStream({
      pull: (controller) => {
        controller.error(new Error('cut'));
      },
    });
    answer(() => new Response(body));
    const onError = mock((_error: ModelError) => undefined);
    await show({ src: '/chair.glb', onError });
    expect(onError.mock.calls[0]?.[0].kind).toBe('network');
  });
  test('tells why the engine did not take it', async () => {
    await show({ engine: fakeEngine({}, new ModelError('parts')).engine });
    expect(
      all('[role="status"]')
        .map((el) => el.textContent)
        .join(''),
    ).toContain('needs other files');
    clear();
    const onError = mock((_error: ModelError) => undefined);
    const engine = { open: () => Promise.reject(new Error('odd')) };
    await show({ engine, onError });
    expect(onError.mock.calls[0]?.[0]).toMatchObject({ kind: 'unknown', message: 'odd' });
  });
});

test('in a FilePreview it is given the bytes', () => {
  expect(modelFiles.endings).toContain('3mf');
  if (modelFiles.read !== 'bytes') throw new Error('a model is no text');
  const view = modelFiles.view(OBJ, { id: '1', name: 'chair.obj' });
  expect(view).toMatchObject({ props: { src: OBJ, label: 'chair.obj' } });
});

test('the build puts the styles in a <style> with the nonce of the page', () => {
  draw(StyleTag, { text: '.a { color: red }', nonce: 'n1' });
  expect(all('style').map((el) => [el.textContent, el.getAttribute('nonce')])).toEqual([
    ['.a { color: red }', 'n1'],
  ]);
});
test('ModelStyles draws nothing where the viewer imports its styles', () => {
  draw<ModelStylesProps>(ModelStyles, {});
  expect(all('style')).toHaveLength(0);
});

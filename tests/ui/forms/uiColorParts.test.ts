/** The parts of a color picker in a group: shapes, lines and a sample that show one color together. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, one } from '../../stage';

setupDom();
const { field, group, key, part, type, ui } = await import('../../colorStage');

afterEach(clear);

describe('parts in a group', () => {
  test('a plane is moved with the arrows, and tells both of its values', async () => {
    const said = group('#ff3333', [part(ui.ColorPlane, {}), part(ui.ColorInput, {})]);
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Accent');
    expect(field('Saturation').getAttribute('aria-valuetext')).toBe('80%, Brightness 100%');
    expect(field('Brightness').getAttribute('aria-valuetext')).toBe('100%, Saturation 80%');
    expect([field('Saturation').tabIndex, field('Brightness').tabIndex]).toEqual([0, -1]);
    const press = async (name: string, arrow: string, isShift: boolean, code: string) => {
      expect(key(field(name), arrow, isShift).defaultPrevented).toBe(true);
      await waitFor(() => field('Color code').value === code);
      await flush();
    };
    await press('Saturation', 'ArrowLeft', false, '#ff3636');
    await press('Brightness', 'ArrowDown', false, '#fc3535');
    // The ends hold
    await press('Saturation', 'ArrowUp', true, '#ff3636');
    key(field('Saturation'), 'ArrowUp', true);
    await flush();
    await press('Brightness', 'ArrowRight', true, '#ff1c1c');
    expect(key(field('Saturation'), 'Tab').defaultPrevented).toBe(false);
    expect(said).toEqual(['#ff3636', '#fc3535', '#ff3636', '#ff1c1c']);
  });
  test('the hue of a gray moves on the ring and stays, without a change of the color', async () => {
    const said = group('#808080', [part(ui.ColorWheel, { children: part(ui.ColorTriangle, {}) })]);
    expect(field('Hue').getAttribute('aria-valuetext')).toBe('0°');
    key(field('Hue'), 'ArrowLeft');
    await waitFor(() => field('Hue').getAttribute('aria-valuetext') === '359°');
    key(field('Hue'), 'ArrowUp', true);
    await waitFor(() => field('Hue').getAttribute('aria-valuetext') === '9°');
    expect(said).toEqual([]);
    // In the ring, the triangle changes the same color
    key(field('Saturation'), 'ArrowRight', true);
    await waitFor(() => said.length === 1);
    expect(said).toEqual(['#807573']);
  });
  test('a disc goes around with left and right, and out and in with up and down', async () => {
    const said = group('#ff0000', [
      part(ui.ColorDisc, {}),
      part(ui.ColorSlider, { channel: 'brightness' }),
    ]);
    key(field('Hue'), 'ArrowRight', true);
    await waitFor(() => field('Hue').getAttribute('aria-valuetext') === '10°, Saturation 100%');
    await flush();
    key(field('Hue'), 'ArrowDown', true);
    await waitFor(() => field('Saturation').getAttribute('aria-valuetext') === '90%, Hue 10°');
    expect(said.length).toBe(2);
    expect(field('Brightness').getAttribute('aria-valuetext')).toBe('100%');
  });
  test('lines for the channels show where they lead, and change only their own', async () => {
    const lines = (['red', 'green', 'blue', 'alpha', 'saturation'] as const).map((channel) =>
      part(ui.ColorSlider, { channel }),
    );
    const said = group('#5b5bd6', lines, { alpha: true, name: 'accent' });
    const names = ['Red', 'Green', 'Blue', 'Opacity', 'Saturation'];
    expect(all('input[type="range"]').map((el) => el.getAttribute('aria-label'))).toEqual(names);
    expect(field('Red').getAttribute('aria-valuetext')).toBe('91');
    expect(field('Opacity').getAttribute('aria-valuetext')).toBe('100%');
    const tracks = all('[class*="colors"]').map((el) => el.getAttribute('style') ?? '');
    expect(tracks[0]).toContain('#005bd6');
    expect(tracks[0]).toContain('#ff5bd6');
    expect(tracks[3]).toContain('#5b5bd600');
    type(field('Green'), '255');
    await waitFor(() => said.length === 1);
    type(field('Opacity'), '50');
    await waitFor(() => said.length === 2);
    expect(said).toEqual(['#5bffd6', '#5bffd680']);
    expect((one('input[type="hidden"]') as HTMLInputElement).value).toBe('#5bffd680');
    expect((one('input[type="hidden"]') as HTMLInputElement).name).toBe('accent');
  });
  test('a press on a shape takes the color at that place, for every part', async () => {
    const said = group('#ff0000', [part(ui.ColorPlane, {}), part(ui.ColorSlider, {})]);
    await flush(60); // the listeners come with the first effect
    const face = one('[class*="face"]');
    face.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200);
    face.setPointerCapture = () => undefined;
    const down = new Event('pointerdown', { bubbles: true, cancelable: true });
    face.dispatchEvent(Object.assign(down, { button: 0, pointerId: 1, clientX: 100, clientY: 0 }));
    await waitFor(() => said.length === 1);
    expect(said).toEqual(['#ff8080']);
    expect(document.activeElement).toBe(field('Saturation'));
    expect(one('[class*="thumb"]').getAttribute('style')).toContain('left: 50.00%');
    expect(field('Hue').getAttribute('aria-valuetext')).toBe('0°');
  });
  test('without alpha a see-through color is taken as all there', async () => {
    const said = group('#5b5bd680', [part(ui.ColorInput, {}), part(ui.ColorSample, {})]);
    expect(field('Color code').value).toBe('#5b5bd6');
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('#5b5bd6');
    type(field('Color code'), '#00ff0080');
    await waitFor(() => said.length === 1);
    expect(said).toEqual(['#00ff00']);
  });
});

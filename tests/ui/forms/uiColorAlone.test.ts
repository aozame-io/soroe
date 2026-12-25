/** The parts of a color picker that also stand alone: swatches, the field, the eyedropper, the button. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { SWATCHES, field, group, key, part, type, ui } = await import('../../colorStage');

afterEach(clear);

describe('swatches', () => {
  test('mark the chosen one with more than a color, and take the Tab key once', () => {
    draw(ui.ColorSwatches, { label: 'Label color', swatches: SWATCHES, value: '#00FF00' });
    expect(one('[role="radiogroup"]').getAttribute('aria-label')).toBe('Label color');
    const radios = all('[role="radio"]');
    expect(radios.map((el) => el.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(radios.map((el) => el.tabIndex)).toEqual([-1, 0, -1]);
    expect(radios.map((el) => el.querySelectorAll('svg').length)).toEqual([0, 1, 0]);
    expect(radios.map((el) => el.title)).toEqual(['Red', 'Green', 'Blue']);
  });
  test('with no swatch chosen the first one takes the Tab key', () => {
    draw(ui.ColorSwatches, { label: 'Label color', swatches: SWATCHES, value: '#123456' });
    expect(all('[role="radio"]').map((el) => el.tabIndex)).toEqual([0, -1, -1]);
    expect(all('[aria-checked="true"]')).toEqual([]);
  });
  test('alone, a press and the arrows choose, around the ends and the other way in rtl', () => {
    const onChange = mock();
    draw(ui.ColorSwatches, {
      label: 'Label color',
      swatches: SWATCHES,
      value: '#ff0000',
      onChange,
    });
    const focused = (): string | undefined =>
      document.activeElement?.getAttribute('aria-label') ?? undefined;
    named('Blue').click();
    expect(key(named('Red'), 'ArrowLeft').defaultPrevented).toBe(true);
    expect(focused()).toBe('Blue');
    key(named('Blue'), 'ArrowDown');
    expect(focused()).toBe('Red');
    key(named('Red'), 'ArrowRight');
    expect(focused()).toBe('Green');
    all('[role="radio"]').forEach((swatch) => {
      swatch.style.direction = 'rtl';
    });
    key(named('Green'), 'ArrowRight');
    expect(focused()).toBe('Red');
    key(named('Red'), 'ArrowUp');
    expect(focused()).toBe('Blue');
    expect(key(named('Blue'), 'a').defaultPrevented).toBe(false);
    // The color that it has already is not said again
    const asked = onChange.mock.calls.map(([value]) => value as string);
    expect(asked).toEqual(['#0000ff', '#0000ff', '#00ff00', '#0000ff']);
  });
});

describe('a field for the color', () => {
  test('shows the format that is chosen, and reads any of them', async () => {
    const said = group('#5b5bd6', [
      part(ui.ColorInput, { formats: ['hex', 'rgb', 'hsl', 'oklch'] }),
    ]);
    const format = named('Format') as HTMLSelectElement;
    expect([...format.options].map((option) => option.textContent)).toEqual([
      'HEX',
      'RGB',
      'HSL',
      'OKLCH',
    ]);
    format.value = 'rgb';
    format.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor(() => field('Color code').value === 'rgb(91 91 214)');
    type(field('Color code'), 'hsl(0 100% 50%)');
    await waitFor(() => said.length === 1);
    await flush();
    field('Color code').dispatchEvent(new FocusEvent('blur'));
    await waitFor(() => field('Color code').value === 'rgb(255 0 0)');
    expect(said).toEqual(['#ff0000']);
  });
  test('with a list that lacks the format, writes the first in the list, as the list says', () => {
    const given: Parameters<typeof ui.ColorInput>[0] = {
      value: '#5b5bd6',
      formats: ['rgb', 'hsl'],
    };
    draw(ui.ColorInput, given);
    expect((named('Format') as HTMLSelectElement).value).toBe('rgb');
    expect(field('Color code').value).toBe('rgb(91 91 214)');
  });
  test('waits with a short code, marks what is no color, and takes neither on leaving', async () => {
    const onChange = mock();
    draw(ui.ColorInput, { label: 'Fill', value: '#112233', onChange });
    type(field('Fill'), '#abc');
    await waitFor(() => field('Fill').value === '#abc');
    expect(onChange).not.toHaveBeenCalled();
    type(field('Fill'), '#abz');
    await waitFor(() => field('Fill').getAttribute('aria-invalid') === 'true');
    await flush();
    field('Fill').dispatchEvent(new FocusEvent('blur'));
    await waitFor(() => field('Fill').getAttribute('aria-invalid') !== 'true');
    expect(onChange).not.toHaveBeenCalled();
    type(field('Fill'), 'abc');
    await flush();
    field('Fill').dispatchEvent(new FocusEvent('blur'));
    await waitFor(() => onChange.mock.calls.length === 1);
    expect(onChange.mock.calls).toEqual([['#aabbcc']]);
  });
});

describe('the eyedropper', () => {
  afterEach(() => Reflect.deleteProperty(globalThis, 'EyeDropper'));
  test('is not there in a browser that has none', async () => {
    group('#5b5bd6', [part(ui.ColorEyeDropper, {})]);
    await flush(60);
    expect(all('button')).toEqual([]);
  });
  test('takes the color from the screen and keeps how much of it shows; Escape takes nothing', async () => {
    const picks: (() => Promise<{ sRGBHex: string }>)[] = [
      async () => ({ sRGBHex: '#00FF00' }),
      async () => {
        throw new Error('canceled');
      },
    ];
    class EyeDropper {
      open = async (): Promise<{ sRGBHex: string }> => (picks.shift() ?? picks[0])?.() as never;
    }
    Object.assign(globalThis, { EyeDropper });
    const said = group('#5b5bd680', [part(ui.ColorEyeDropper, {})], { alpha: true });
    await waitFor(() => all('button').length === 1);
    expect(named('Pick a color from the screen').title).toBe('Pick a color from the screen');
    named('Pick a color from the screen').click();
    await waitFor(() => said.length === 1);
    named('Pick a color from the screen').click();
    await flush();
    expect(said).toEqual(['#00ff0080']);
  });
});

describe('a picker behind a button', () => {
  test('the button says what the color is for and its code, and opens a named panel', () => {
    draw(ui.ColorPopover, {
      label: 'Accent',
      value: '#5B5BD680',
      onChange: mock(),
      labelled: true,
      children: part(ui.ColorSample, { before: '#000000', label: 'New' }),
    } as never);
    const opener = one('button');
    expect(opener.getAttribute('aria-label')).toBe('Accent: #5b5bd6');
    expect(opener.textContent).toBe('Accent#5b5bd6');
    expect(opener.getAttribute('commandfor')).toBe(one('[role="dialog"]').id);
    expect(one('[role="dialog"]').getAttribute('aria-label')).toBe('Accent');
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('New');
    expect(one('[role="img"]').children.length).toBe(2);
  });
  test('the panel is kept beside the button while it is open', async () => {
    const children = part(ui.ColorSample, {});
    draw(ui.ColorPopover, { label: 'Fill', value: '#5b5bd6', onChange: mock(), children } as never);
    await flush(60);
    const panel = one('[role="dialog"]');
    Object.assign(panel, { matches: () => true });
    panel.dispatchEvent(new Event('toggle'));
    expect(panel.style.top).toBe('6px');
  });
  test('with alpha the code keeps how much shows, and the label may be only said', () => {
    const children = part(ui.ColorSample, {});
    draw(ui.ColorPopover, {
      label: 'Fill',
      value: '#5b5bd680',
      onChange: mock(),
      alpha: true,
      children,
    } as never);
    expect(one('button').textContent).toBe('#5b5bd680');
    expect(one('button').getAttribute('aria-label')).toBe('Fill: #5b5bd680');
  });
});

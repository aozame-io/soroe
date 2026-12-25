/** The parts that make colors from a color: the steps, the colors that go with it, the contrast. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const { field, group, part, ui } = await import('../../colorStage');

afterEach(clear);
const codes = (): (string | null)[] =>
  all('li').map((el) => el.firstElementChild?.lastElementChild?.textContent ?? null);

describe('the values', () => {
  test('a scale holds the color at the place that fits how light it is', () => {
    const scale = ui.colorScale('#5B5BD6');
    expect(scale).toHaveLength(11);
    expect(scale.indexOf('#5b5bd6')).toBe(6);
    expect(scale.at(0)).toBe('#f2f4ff');
    // Fewer than two steps are two, and how much of the color shows does not count
    expect(ui.colorScale('#ffffff80', 1)).toEqual(['#ffffff', '#1b1b1b']);
    expect(ui.colorScale('#000000', 2)).toEqual(['#f5f5f5', '#000000']);
    expect(ui.colorScale('no color', 3).at(-1)).toBe('#000000');
  });
  test('a harmony turns the hue and keeps the rest', () => {
    expect(ui.colorHarmony('#ff0000', 'complementary')).toEqual(['#ff0000', '#00ffff']);
    expect(ui.colorHarmony('#ff0000', 'triadic')).toEqual(['#ff0000', '#00ff00', '#0000ff']);
    expect(ui.colorHarmony('#ff000080', 'square')).toEqual([
      '#ff0000',
      '#80ff00',
      '#00ffff',
      '#8000ff',
    ]);
    expect(ui.colorHarmony('#808080', 'analogous')).toEqual(['#808080', '#808080', '#808080']);
  });
  test('the contrast is the one of WCAG, with see-through text as it looks', () => {
    expect(ui.contrastOf('#000000', '#ffffff')).toBe(21);
    // The gray that WCAG names as the lightest that passes on white
    expect(ui.contrastOf('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(ui.contrastOf('#777777', '#ffffff')).toBeLessThan(4.5);
    expect(ui.contrastOf('#00000080', '#ffffff')).toBeCloseTo(
      ui.contrastOf('#7f7f7f', '#ffffff'),
      1,
    );
  });
});

describe('the steps of a color', () => {
  test('alone, they are a list that marks the color itself and has nothing to press', () => {
    draw(ui.ColorScale, { label: 'Shades', value: '#5b5bd6', steps: 5 });
    expect(named('Shades').tagName).toBe('UL');
    expect(codes()).toEqual(['#f2f4ff', '#9ea8fa', '#5b5bd6', '#353091', '#14084f']);
    expect(all('li').map((el) => el.firstElementChild?.firstElementChild?.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
    expect(all('[aria-current="true"]').map((el) => el.textContent)).toEqual(['3#5b5bd6']);
    expect(all('button')).toEqual([]);
  });
  test('with onChange, a press on a step says its color', () => {
    const onChange = mock();
    draw(ui.ColorScale, { label: 'Shades', value: '#5b5bd6', onChange });
    all('button')[8]?.click();
    expect(onChange.mock.calls).toEqual([['#353091']]);
  });
  test('in a group, they follow its color and a press changes it for the other parts', async () => {
    const said = group('#ff0000', [
      part(ui.ColorScale, { label: 'Shades', steps: 3 }),
      part(ui.ColorInput, {}),
    ]);
    expect(codes()).toEqual(['#fff1ef', '#ff0000', '#440000']);
    all('button')[2]?.click();
    await waitFor(() => field('Color code').value === '#440000');
    expect(said).toEqual(['#440000']);
  });
});

describe('the colors that go with a color', () => {
  test('are named by their kind, or by the label', () => {
    draw(ui.ColorHarmony, { value: '#ff0000' });
    expect(named('Complementary').textContent).toBe('#ff0000#00ffff');
    expect(all('select')).toEqual([]);
    const three: Parameters<typeof ui.ColorHarmony>[0] = {
      value: '#ff0000',
      kind: 'triadic',
      label: 'Chart colors',
    };
    draw(ui.ColorHarmony, three);
    expect(codes()).toEqual(['#ff0000', '#00ff00', '#0000ff']);
    expect(named('Chart colors').tagName).toBe('UL');
  });
  test('with more than one kind, a list chooses it', async () => {
    const said = group('#ff0000', [
      part(ui.ColorHarmony, { kind: 'analogous', kinds: ['complementary', 'analogous', 'square'] }),
    ]);
    const kinds = named('Harmony') as HTMLSelectElement;
    expect([...kinds.options].map((option) => option.textContent)).toEqual([
      'Complementary',
      'Analogous',
      'Square',
    ]);
    expect(codes()).toEqual(['#ff0000', '#ff8000', '#ff0080']);
    kinds.value = 'square';
    kinds.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor(() => all('li').length === 4);
    one('[aria-label="Square"] li:nth-child(3) button').click();
    await waitFor(() => said.length === 1);
    expect(said).toEqual(['#00ffff']);
  });
});

describe('a list of kinds without the kind', () => {
  test('shows the colors of the first in the list, as the list does', async () => {
    const given: Parameters<typeof ui.ColorHarmony>[0] = {
      value: '#ff0000',
      kinds: ['analogous', 'triadic'],
    };
    draw(ui.ColorHarmony, given);
    const kinds = named('Harmony') as HTMLSelectElement;
    expect(kinds.value).toBe('analogous');
    expect(named('Analogous').textContent).toBe('#ff0000#ff8000#ff0080');
    kinds.value = 'triadic';
    kinds.dispatchEvent(new Event('change', { bubbles: true }));
    await waitFor(() => all('[aria-label="Triadic"]').length === 1);
    expect(codes()).toEqual(['#ff0000', '#00ff00', '#0000ff']);
  });
  test('of one kind, shows that kind without a list', () => {
    const given: Parameters<typeof ui.ColorHarmony>[0] = { value: '#ff0000', kinds: ['triadic'] };
    draw(ui.ColorHarmony, given);
    expect(all('select')).toEqual([]);
    expect(named('Triadic').textContent).toBe('#ff0000#00ff00#0000ff');
  });
});

describe('the contrast', () => {
  const rows = (): (string | null)[] => all('li').map((el) => el.textContent);
  test('says the number, cut and not rounded, and what it is enough for', () => {
    draw(ui.ColorContrast, { value: '#767676', against: '#ffffff' });
    expect(named('Contrast').getAttribute('role')).toBe('group');
    expect(named('Contrast').textContent).toContain('4.54:1');
    expect(rows()).toEqual(['TextAA', 'Large textAAA', 'Icons and linesAA']);
    draw(ui.ColorContrast, { value: '#777777', against: '#ffffff' });
    expect(named('Contrast').textContent).toContain('4.47:1');
    expect(rows()).toEqual(['TextToo low', 'Large textAA', 'Icons and linesAA']);
    draw(ui.ColorContrast, { value: '#000000', against: '#ffffff', label: 'Ink', sample: 'Text' });
    expect(named('Ink').textContent).toContain('21.00:1');
    expect(rows()).toEqual(['TextAAA', 'Large textAAA', 'Icons and linesAA']);
    expect(one('[aria-hidden="true"]').dataset['sample']).toBe('Text');
  });
  test('shows the two colors as text and what is behind it, either way around', () => {
    draw(ui.ColorContrast, { value: '#ff000080', against: '#FFFF00CC' });
    const sample = (): string => one('[aria-hidden="true"]').getAttribute('style') ?? '';
    expect(sample()).toContain('background: #ffff00');
    expect(sample()).toContain('color: #ff000080');
    draw(ui.ColorContrast, { value: '#ff000080', against: '#FFFF00CC', behind: true });
    expect(sample()).toContain('background: #ff0000');
    expect(sample()).toContain('color: #ffff00cc');
    draw(ui.ColorContrast, { value: '#ff0000', against: 'no color', locale: 'de' });
    expect(named('Contrast').textContent).toContain('5,25:1');
  });
  test('in a group, it follows the color', () => {
    group('#ffff00', [part(ui.ColorContrast, { against: '#ffffff' })]);
    expect(named('Contrast').textContent).toContain('1.07:1');
    expect(rows()).toEqual(['TextToo low', 'Large textToo low', 'Icons and linesToo low']);
    expect(all('li svg')).toHaveLength(3);
  });
});

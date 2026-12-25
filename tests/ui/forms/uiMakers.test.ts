/** The color picker, the place to drop files, and the list that is put in order. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { ComponentChildren } from '#preact';

import { accepts } from '../../../packages/ui/jsx/lib/accepts';
import { hexOf, hsvOf, parseHex } from '../../../packages/ui/jsx/lib/color';
import { gapAt, withMoved } from '../../../packages/ui/jsx/lib/reorder';
import { get, press } from '../../chooseLists';
import { flush, setupDom } from '../../dom';

setupDom();
const { jsx, render } = await import('#preact');
const { useState } = await import('#jsx');
const ui = await import('../../../packages/ui/jsx/index');

afterEach(() => render(null, document.body));
const draw = async (view: ComponentChildren): Promise<void> => {
  render(view, document.body);
  await flush(60);
};
const field = (label: string): HTMLInputElement =>
  get(`input[aria-label="${label}"]`) as HTMLInputElement;
const type = async (label: string, value: string): Promise<void> => {
  field(label).value = value;
  field(label).dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
};
const click = async (label: string): Promise<void> => {
  get(`button[aria-label="${label}"]`).click();
  await flush(60);
};

test('the codes of colors', () => {
  expect(['#ABC', ' 112233', '#12', 'red', '#gggggg'].map(parseHex)).toEqual([
    '#aabbcc',
    '#112233',
    undefined,
    undefined,
    undefined,
  ]);
  expect(['#00ff00', '#0000ff', '#ff00ff'].map((hex) => hsvOf(hex).h)).toEqual([120, 240, 300]);
  expect(hexOf({ h: 360, s: 100, v: 100 })).toBe('#ff0000');
});

test('a color picker: the sliders, the code and the swatches', async () => {
  const onChange = mock();
  const App = () => {
    const [value, setValue] = useState('#808080');
    const change = (next: string): void => {
      onChange(next);
      setValue(next);
    };
    return jsx(ui.ColorPicker, {
      label: 'Accent',
      value,
      onChange: change,
      partLabels: { h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' },
      swatches: [{ value: '#F00', title: 'Red' }],
    });
  };
  await draw(jsx(App, {}));
  await type('Hue', '120');
  expect(field('Hue').getAttribute('aria-valuetext')).toBe('120°');
  await type('Saturation', '100');
  expect(onChange.mock.calls).toEqual([['#808080'], ['#008000']]);
  await click('Red');
  expect(get('button[aria-label="Red"]').getAttribute('aria-pressed')).toBe('true');
  expect(field('Hex').value).toBe('#ff0000');
  onChange.mockClear();
  await type('Hex', '#12');
  expect(field('Hex').getAttribute('aria-invalid')).toBe('true');
  await type('Hex', '#123');
  expect(onChange).not.toHaveBeenCalled(); // it may go on
  field('Hex').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  field('Hex').dispatchEvent(new FocusEvent('blur'));
  await flush(60);
  expect(field('Hex').value).toBe('#112233');
  await type('Hex', '#445566');
  expect(onChange.mock.calls).toEqual([['#112233'], ['#445566']]);
});

describe('a place to drop files', () => {
  const file = (name: string, kind: string): File => new File(['x'], name, { type: kind });
  test('takes the kinds that a file field would take', () => {
    const png = file('Cat.PNG', 'image/png');
    const kinds = ['', ' , ', '.png', 'image/*', 'IMAGE/PNG', '.pdf, .png', '.pdf', 'video/*'];
    expect(kinds.filter((kind) => !accepts(png, kind))).toEqual(['.pdf', 'video/*']);
  });

  const zone = () => get('[role="group"]');
  const drag = async (kind: string, files: File[], more = {}): Promise<Event> => {
    const event = new Event(kind, { bubbles: true, cancelable: true });
    const types = files.length > 0 ? ['Files'] : ['text/plain'];
    Object.assign(event, { dataTransfer: { types, files }, relatedTarget: null, ...more });
    zone().dispatchEvent(event);
    await flush(60);
    return event;
  };
  test('shows when files are over it, and sorts out what was dropped', async () => {
    const [onFiles, onRefuse] = [mock(), mock()];
    await draw(jsx(ui.DropZone, { title: 'Here', accept: '.png', onFiles, onRefuse }));
    const [one, two, pdf] = [file('1.png', ''), file('2.png', ''), file('3.pdf', '')];
    const words = await drag('dragover', []);
    expect(words.defaultPrevented).toBe(false);
    await drag('drop', []);
    const over = await drag('dragover', [one]);
    expect(over.defaultPrevented).toBe(true);
    expect(zone().className).toContain('is-over');
    await drag('dragleave', [one], { relatedTarget: zone().firstChild });
    expect(zone().className).toContain('is-over');
    await drag('dragleave', [one]);
    expect(zone().className).not.toContain('is-over');
    await drag('drop', [pdf, one, two]); // only one of them, without `multiple`
    expect(onFiles.mock.calls).toEqual([[[one]]]);
    expect(onRefuse.mock.calls).toEqual([[[pdf, two]]]);
  });
  test('turned off, it takes nothing, and the page does not go to the file', async () => {
    const onFiles = mock();
    await draw(jsx(ui.DropZone, { title: 'Here', disabled: true, onFiles }));
    const event = await drag('drop', [file('1.png', '')]);
    expect(event.defaultPrevented).toBe(true);
    expect(onFiles).not.toHaveBeenCalled();
  });
  test('files are chosen with the button in it', async () => {
    const onFiles = mock();
    await draw(jsx(ui.DropZone, { title: 'Here', multiple: true, onFiles }));
    const chosen = file('1.png', '');
    Object.defineProperty(field('Here'), 'files', { value: [chosen] });
    field('Here').dispatchEvent(new Event('change', { bubbles: true }));
    expect(onFiles.mock.calls).toEqual([[[chosen]]]);
  });
});

describe('a list that is put in order', () => {
  test('where an item goes', () => {
    expect([5, 15, 25, 99].map((y) => gapAt([10, 20, 30], y))).toEqual([0, 1, 2, 3]);
    expect(withMoved(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(withMoved(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  const drawList = async () => {
    const App = () => {
      const [items, setItems] = useState(['a', 'b', 'c'].map((id) => ({ id, title: id })));
      return jsx(ui.SortableList<{ id: string; title: string }>, {
        label: 'Order',
        items,
        onOrder: setItems,
        upLabel: 'Up',
        downLabel: 'Down',
        children: ({ title }) => title,
        moveLabel: (title) => `Move ${title}`,
        movedText: (title, place, count) => `${title} ${String(place)}/${String(count)}`,
      });
    };
    await draw(jsx(App, {}));
    // happy-dom lays nothing out: each row is 10 high, and one that is dragged takes no room
    const inFlow = () => [...get('ul').children].filter((el) => !el.matches('[data-dragging]'));
    [...get('ul').children].forEach((row) => {
      row.getBoundingClientRect = () => new DOMRect(0, inFlow().indexOf(row) * 10, 100, 10);
    });
  };
  const order = () => [...document.querySelectorAll('li')].map((el) => el.textContent).join('');
  const handle = (id: string) => get(`button[aria-label="Move ${id}"]`);
  const point = async (kind: string, clientY: number, on: EventTarget = globalThis, button = 0) => {
    const event = new Event(kind, { bubbles: true });
    on.dispatchEvent(Object.assign(event, { clientY, button }));
    await flush(60);
  };

  test('with the keys, and says where it went', async () => {
    await drawList();
    handle('a').focus();
    await press(handle('a'), 'ArrowUp', 'x', 'ArrowDown');
    expect(order()).toBe('bac');
    expect(get('[role="status"]').textContent).toBe('a 2/3');
    expect(document.activeElement).toBe(handle('a'));
    await press(handle('a'), 'End', 'ArrowDown');
    expect(order()).toBe('bca');
    await press(handle('a'), 'Home');
    expect(order()).toBe('abc');
  });
  test('with two buttons, after a press on the handle', async () => {
    await drawList();
    await click('Move b');
    await click('Up');
    await click('Up');
    expect(order()).toBe('bac');
    expect(get('button[aria-label="Up"]').getAttribute('aria-disabled')).toBe('true');
    await click('Down');
    expect(order()).toBe('abc');
    await press(handle('b'), 'Escape');
    expect(document.querySelector('button[aria-label="Up"]')).toBeNull();
    await click('Move c');
    await click('Move c');
    expect(document.querySelector('button[aria-label="Up"]')).toBeNull();
  });
  test('with the pointer', async () => {
    await drawList();
    await point('pointerdown', 5, handle('a'));
    await point('pointermove', 7); // not yet a drag
    expect(document.querySelector('[data-dragging]')).toBeNull();
    // The room is a copy of it, where it goes
    const shown = () => {
      const rows = [...get('ul').children].filter((el) => !el.matches('[data-drag-preview]'));
      return rows.map((el) => (el.matches('[data-dragging]') ? '' : el.textContent)).join('');
    };
    await point('pointermove', 18);
    expect(get('[data-dragging]').textContent).toBe('a');
    expect(get('[data-drag-preview]').textContent).toBe('a');
    expect(shown()).toBe('bac');
    await point('pointermove', 40);
    expect(shown()).toBe('bca');
    const dropped = point('pointerup', 40);
    handle('a').click(); // the click that the browser adds to a drag
    await dropped;
    expect(order()).toBe('bca');
    expect(document.querySelector('[data-dragging], [data-drag-preview]')).toBeNull();
    expect(document.querySelector('button[aria-label="Up"]')).toBeNull();
    await point('pointermove', 0);
    expect(order()).toBe('bca');
  });
  test('Escape, another button and leaving the page let it be', async () => {
    await drawList();
    await point('pointerdown', 5, handle('a'), 2);
    await point('pointermove', 40);
    await point('pointerup', 40);
    await point('pointerdown', 5, handle('a'));
    await point('pointermove', 40);
    await press(document.body, 'x', 'Escape');
    await point('pointerup', 40);
    expect(order()).toBe('abc');
    await point('pointerdown', 5, handle('a'));
    render(null, document.body);
    await flush(60);
    await point('pointermove', 40); // nothing is left to hear it
    expect(document.body.textContent).toBe('');
  });
});

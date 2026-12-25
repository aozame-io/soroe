/** What is typed, files and colors that are put in, and the tool that shows what is chosen. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { FIELD, ITEMS } from '../../chooseLists';
import { setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { toolSelect } = await import('../../../packages/ui/src/toolSelect');

afterEach(clear);

describe('a place to drop files', () => {
  const file = new File(['x'], '1.png', { type: 'image/png' });
  const drag = (kind: string): void => {
    const event = new Event(kind, { bubbles: true, cancelable: true });
    const dataTransfer = { types: ['Files'], files: [file] };
    one('[role="group"]').dispatchEvent(Object.assign(event, { dataTransfer }));
  };
  const isOver = (): boolean => one('[role="group"]').classList.contains('is-over');
  test('stops showing that files are over it once they are dropped', async () => {
    const [onFiles, onRefuse] = [mock(), mock()];
    draw(ui.DropZone, { title: 'Here', onFiles, onRefuse });
    expect([isOver(), all('[class*="hint"]').length]).toEqual([false, 0]);
    drag('dragover');
    await waitFor(isOver);
    drag('drop');
    await waitFor(() => !isOver());
    expect(onFiles.mock.calls).toEqual([[[file]]]);
    expect(onRefuse).not.toHaveBeenCalled(); // nothing was wrong
    draw(ui.DropZone, { title: 'Here', hint: 'Up to 5 MB', onFiles });
    expect(one('[class*="hint"]').textContent).toBe('Up to 5 MB');
  });
  test('the same file can be chosen again', () => {
    draw(ui.DropZone, { title: 'Here', onFiles: mock() });
    const field = one('input') as HTMLInputElement;
    const values: string[] = [];
    Object.defineProperty(field, 'files', { value: [file] });
    Object.defineProperty(field, 'value', { set: (value: string) => void values.push(value) });
    field.dispatchEvent(new Event('change', { bubbles: true }));
    expect(values).toEqual(['']);
  });
});

describe('a color picker', () => {
  const partLabels = { h: 'Hue', s: 'Saturation', v: 'Brightness', hex: 'Hex' };
  const drawOne = (value: string) => {
    const onChange = mock();
    const swatches = [
      { value: '#f00', title: 'Red' },
      { value: '#00f', title: 'Blue' },
    ];
    draw(ui.ColorPicker, { label: 'Accent', value, onChange, partLabels, swatches });
    return onChange;
  };
  const along = (nth: number): string[] =>
    [...(all('linearGradient')[nth]?.querySelectorAll('stop') ?? [])].map((el) =>
      (el.getAttribute('style') ?? '').replace(/^.*?(#\w+).*$/u, '$1'),
    );
  test('has a name, and shows the colors that each slider leads to', () => {
    drawOne('#ff0000');
    expect(one('[role="group"]').getAttribute('aria-label')).toBe('Accent');
    expect(all('input[type="range"]').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Hue',
      'Saturation',
      'Brightness',
    ]);
    const hues = ['#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#ff0000'];
    expect(along(0)).toEqual(hues);
    expect([along(1)[0], along(1)[6]]).toEqual(['#ffffff', '#ff0000']);
    expect([along(2)[0], along(2)[6]]).toEqual(['#000000', '#ff0000']);
    const pressed = all('button').map((el) => el.getAttribute('aria-pressed'));
    expect(pressed).toEqual(['true', 'false']);
  });
  test('the hues are the pure ones, also beside a dull color', () => {
    drawOne('#404040');
    expect([along(0)[0], along(0)[2]]).toEqual(['#ff0000', '#00ff00']);
  });
  test('leaving the code changes the color only when it is another one', async () => {
    const onChange = drawOne('#112233');
    const hex = () => named('Hex') as HTMLInputElement;
    const typeAndLeave = async (text: string): Promise<void> => {
      hex().value = text;
      hex().dispatchEvent(new Event('input', { bubbles: true }));
      await waitFor(() => hex().getAttribute('value') === text || hex().value === text);
      await Bun.sleep(20); // until the listener of the new drawing is on
      hex().dispatchEvent(new FocusEvent('blur'));
      await waitFor(() => hex().value === '#112233');
    };
    hex().dispatchEvent(new FocusEvent('blur'));
    await typeAndLeave('#123');
    await typeAndLeave('zz');
    expect(onChange).not.toHaveBeenCalled();
    await typeAndLeave('#abc');
    expect(onChange.mock.calls).toEqual([['#aabbcc']]);
  });
});

describe('a tool to choose with', () => {
  const tool = (value: string | undefined, first: string) =>
    toolSelect({
      label: 'Theme',
      value,
      onChange: () => undefined,
      items: [
        { value: first, title: 'None' },
        { value: 'dark', title: 'Dark' },
      ],
    });
  test('stands out only when there is something to take back', () => {
    const isActive = (el: HTMLElement): boolean => el.classList.contains('is-active');
    expect(isActive(tool('dark', ''))).toBe(true);
    expect(isActive(tool('', ''))).toBe(false);
    expect(isActive(tool(undefined, ''))).toBe(false);
    expect(isActive(tool('dark', 'light'))).toBe(false); // one of them always holds
  });
});

describe('the fields with buttons', () => {
  const field = () => one('input') as HTMLInputElement;
  test('a number goes up with the one and down with the other', () => {
    const labels = { decreaseLabel: 'Less', increaseLabel: 'More' };
    draw(ui.NumberField, { ...labels, defaultValue: 5, 'aria-label': 'Copies' });
    named('More').click();
    named('More').click();
    expect(field().value).toBe('7');
    named('Less').click();
    expect(field().value).toBe('6');
  });
  test('Escape empties a search before it closes the dialog around it', () => {
    draw(ui.SearchField, { clearLabel: 'Clear', 'aria-label': 'Find', defaultValue: 'x' });
    const around = mock((_event: Event): void => undefined);
    document.body.addEventListener('keydown', around);
    const escape = (): boolean =>
      field().dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
    expect([escape(), field().value, around.mock.calls.length]).toEqual([false, '', 0]);
    expect([escape(), around.mock.calls.length]).toEqual([true, 1]);
    document.body.removeEventListener('keydown', around);
  });
  test('Backspace takes the last choice away only when there is nothing to erase', () => {
    const onChange = mock();
    draw(ui.MultiSelect, {
      ...FIELD,
      value: ITEMS.slice(0, 1),
      onChange,
      chosenLabel: 'Chosen',
      removeLabel: String,
    });
    const key = (name: string): boolean =>
      field().dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    field().value = 'it';
    key('Backspace');
    field().value = '';
    key('x');
    expect(onChange).not.toHaveBeenCalled();
    key('Backspace');
    expect(onChange.mock.calls).toEqual([[[]]]);
  });
  test('the parts of a choice are one group with a name', () => {
    const items = ['a', 'b'].map((id) => ({ id, title: id }));
    draw(ui.SegmentedControl, { label: 'View', items, selected: 'a', onSelect: mock() });
    expect(one('[role="radiogroup"]').getAttribute('aria-label')).toBe('View');
    const names = all('input').map((el) => el.getAttribute('name'));
    expect(names[0]).not.toBe('');
    expect(names[0]).toBe(names[1] ?? null);
  });
});

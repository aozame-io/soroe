/** Making a guide on the screen: choosing what a step is about, its fields, and the order. */
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';

import type { GuideDraft } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { clear, draw } from '../../stage';
import { scrolledTo, setupGuides } from './guideStage';

setupDom();
setupGuides();
const ui = await import('../../../packages/ui/jsx/index');
const { isByPlace, namedAround, selectorFor } =
  await import('../../../packages/ui/jsx/lib/guideSelector');
const { nameOfPicked } = await import('../../../packages/ui/jsx/lib/guidePick');

let page: HTMLElement;
let steps: readonly GuideDraft[] = [];
const onClose = mock();
const pressed = mock();
const el = (selector: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found;
};
const show = async (next: readonly GuideDraft[]): Promise<void> => {
  steps = next;
  draw(ui.GuideEditor, {
    steps,
    open: true,
    onClose,
    onChange: (to: GuideDraft[]) => {
      void show(to);
    },
  });
  await flush(60);
};
const does = async (what: string): Promise<void> => {
  el(`[data-guide-does="${what}"]`).click();
  await flush(60);
};
const field = (name: string): HTMLInputElement => {
  const found = document.querySelector<HTMLInputElement>(`[data-guide] [name="${name}"]`);
  if (found === null) throw new Error(`no ${name}`);
  return found;
};
const write = async (name: string, value: string): Promise<void> => {
  field(name).value = value;
  field(name).dispatchEvent(new Event('input', { bubbles: true }));
  await flush(60);
};
const key = (at: Element, name: string, more: KeyboardEventInit = {}): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more });
  at.dispatchEvent(e);
  return e;
};
const THREE: GuideDraft[] = [
  { title: 'One' },
  { title: 'Two', target: '#send', action: 'press', side: 'above' },
  { title: 'Three', target: '#gone' },
];

beforeEach(() => {
  page = document.createElement('main');
  page.innerHTML = `
    <button id="opener">Open</button>
    <button id="send"><svg></svg><b>Send</b></button>
    <label>Amount <input id="amount"></label>
    <div id="state"><p>Nothing yet</p></div>`;
  document.body.append(page);
  el('#send').addEventListener('click', () => {
    pressed();
  });
  pressed.mockClear();
  onClose.mockClear();
});
afterEach(async () => {
  clear();
  page.remove();
  await flush(60);
});

describe('a new step', () => {
  test('is about what was pressed, says its name, and guesses what people do with it', async () => {
    await show([]);
    await does('add');
    el('#send b').click();
    await flush(60);
    expect(pressed).not.toHaveBeenCalled();
    expect(steps).toEqual([{ title: 'Send', target: '#send', action: 'press' }]);
    expect(document.activeElement).toBe(field('title'));

    await does('add');
    el('#amount').click();
    await flush(60);
    await does('add');
    el('#state p').click();
    await flush(60);
    expect(steps.slice(1)).toEqual([
      { title: 'Amount', target: '#amount', action: 'fill' },
      { title: 'Nothing yet', target: '#state' },
    ]);
    // The page is itself again
    el('#send').click();
    expect(pressed).toHaveBeenCalledTimes(1);
  });

  test('can be about nothing, and choosing can be called off', async () => {
    await show([]);
    await does('add');
    await does('cancel');
    expect(steps).toEqual([]);
    expect(document.activeElement).toBe(el('[data-guide-does="add"]'));
    await does('add');
    key(document.body, 'Escape');
    await flush(60);
    expect(steps).toEqual([]);
    await does('add');
    await does('nowhere');
    expect(steps).toEqual([{ title: 'New step' }]);
    expect(document.querySelector('[data-guide] [name="action"]')).toBeNull();
  });

  test('a press with Shift is one on the page, and one beside everything chooses nothing', async () => {
    await show([]);
    await does('add');
    el('#send').dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));
    expect(pressed).toHaveBeenCalledTimes(1);
    document.body.click();
    await flush(60);
    expect(steps).toEqual([]);
    const down = new Event('pointerdown', { bubbles: true, cancelable: true });
    el('#send').dispatchEvent(down);
    expect(down.defaultPrevented).toBe(true);
  });

  test('the keyboard chooses what has the focus', async () => {
    await show([]);
    await does('add');
    el('#amount').focus();
    await flush(60);
    expect(el('[data-around]')).toBeDefined();
    expect(key(el('#amount'), 'Enter').defaultPrevented).toBe(true);
    await flush(60);
    expect(steps).toMatchObject([{ target: '#amount' }]);
  });
});

describe('a step that is there', () => {
  test('its fields say what it has, and leave out what is empty', async () => {
    await show(THREE);
    await does('show:1');
    expect(scrolledTo).toContain(el('#send'));
    expect([field('title').value, field('action').value, field('side').value]).toEqual([
      'Two',
      'press',
      'above',
    ]);
    await write('text', 'Now');
    await write('side', '');
    expect(steps[1]).toEqual({ title: 'Two', target: '#send', action: 'press', text: 'Now' });
    await write('title', '');
    expect(steps[1]?.title).toBe('');
    await does('noPlace');
    expect(steps[1]).toEqual({ title: '', text: 'Now' });
  });

  test('another place keeps the words', async () => {
    await show(THREE);
    await does('show:1');
    await does('choose');
    el('#amount').click();
    await flush(60);
    expect(steps[1]).toEqual({ title: 'Two', target: '#amount', action: 'fill', side: 'above' });
  });

  test('it says what is not on the screen, and what may get lost', async () => {
    await show([...THREE, { title: 'Four', target: '#state > p' }]);
    await does('show:2');
    expect(el('[data-guide]').textContent).toContain('Not on the screen right now.');
    await does('show:3');
    expect(el('[data-guide]').textContent).toContain('no name of its own');
  });

  test('it moves, goes, and comes back', async () => {
    const titles = () => steps.map(({ title }) => title);
    await show(THREE);
    await does('up'); // The first one: nowhere to go
    expect(titles()).toEqual(['One', 'Two', 'Three']);
    await does('down');
    expect(titles()).toEqual(['Two', 'One', 'Three']);
    await does('up');
    await does('remove');
    expect(titles()).toEqual(['Two', 'Three']);
    expect(document.activeElement).toBe(el('[data-guide-does="undo"]'));
    await does('undo');
    expect(steps).toEqual(THREE);
  });
});

test.each(['title', 'text', 'side', 'action'])(
  'the panel is no part of the page: a step is never about its own field %s',
  async (name) => {
    await show([{ title: 'One', target: `[name="${name}"]` }]);
    expect(field(name).isConnected).toBe(true);
    expect(el('[data-guide]').textContent).toContain('Not on the screen right now.');
    expect(document.querySelector('[data-around]')).toBeNull();
    // One of that name on the page is found, and is the only one to have it
    page.insertAdjacentHTML('beforeend', `<input name="${name}" placeholder="Of the page">`);
    expect(selectorFor(el(`main [name="${name}"]`))).toBe(`[name="${name}"]`);
    await flush(60);
    expect(el('[data-guide]').textContent).toContain('Of the page');
  },
);

test('trying it shows the guide from the step, and comes back to it', async () => {
  await show(THREE);
  await does('show:1');
  await does('try');
  expect(el('[data-guide]').textContent).toContain('2 of 3');
  key(el('[data-guide]'), 'Escape');
  await flush(60);
  expect(field('title').value).toBe('Two');
});

test('keys in the panel do nothing to the page, and the focus goes back when it closes', async () => {
  el('#opener').focus();
  await show(THREE);
  expect(document.activeElement).toBe(el('[data-guide]'));
  expect(key(field('title'), 'Enter').defaultPrevented).toBe(true);
  expect(key(field('text'), 'Enter').defaultPrevented).toBe(false);
  expect(key(field('title'), 'Escape').defaultPrevented).toBe(true);
  await does('side');
  await does('close');
  expect(onClose).toHaveBeenCalledTimes(1);
  clear();
  expect(document.activeElement).toBe(el('#opener'));
});

describe('the name of a place', () => {
  const made = (html: string): Element => {
    page.innerHTML = html;
    return el('main > *');
  };
  test('ids that are counted up or made by a build are left out', () => {
    ['P0-12', ':r3:', '_R_1_', 'radix-7', 'field-20261224', 'a-9f3c1b2e'].forEach((id) => {
      expect(selectorFor(made(`<input id="${id}" name="amount">`))).toBe('[name="amount"]');
    });
    expect(selectorFor(made('<p id="x" data-guide-target="y"></p>'))).toBe('#x');
  });

  test('the way there starts at the nearest name', () => {
    made('<ul id="list"><li><a>1</a></li><li><a>2</a></li></ul>');
    const selector = selectorFor(el('li:last-child a'));
    expect(selector).toBe('#list > li:nth-of-type(2) > a');
    expect([isByPlace(selector), isByPlace('#list')]).toEqual([true, false]);
  });

  test('a box with a name stands for the words in it, unless it has more', () => {
    made('<div id="box"><p><i>Words</i></p></div>');
    expect(namedAround(el('i'))).toBe(el('#box'));
    made('<div id="box"><p>Words</p><p>More</p></div>');
    expect(namedAround(el('p'))).toBe(el('p'));
    expect(namedAround(made('<hr>'))).toBe(el('hr'));
  });

  test('only the start of a long text is read', () => {
    const table = document.createElement('div');
    table.innerHTML = '<p> Name \n of it </p>'.repeat(3000);
    const read = spyOn(Intl.Segmenter.prototype, 'segment');
    expect(nameOfPicked(table)).toBe('Name of it Name of it Name of it Name o…');
    expect(read.mock.calls.map(([text]) => text.length <= 1000)).toEqual([true]);
    read.mockRestore();
  });

  test('what people call it is short, and never empty', () => {
    expect(nameOfPicked(made('<button aria-label="Close">x</button>'))).toBe('Close');
    expect(nameOfPicked(made('<img alt="A cat">'))).toBe('A cat');
    expect(nameOfPicked(made('<hr>'))).toBe('hr');
    const long = nameOfPicked(made(`<p>${'👩‍👩‍👧 '.repeat(60)}</p>`));
    expect(long.endsWith('…')).toBe(true);
    expect([...new Intl.Segmenter().segment(long)]).toHaveLength(40);
  });
});

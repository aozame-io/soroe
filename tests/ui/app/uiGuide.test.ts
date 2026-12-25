/** A guide over the screen: what takes the person on, where the focus goes, and what is missing. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import type { GuideProps, GuideStep } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { clear, draw } from '../../stage';
import { scrolledTo, setupGuides, shown } from './guideStage';

setupDom();
setupGuides();
const ui = await import('../../../packages/ui/jsx/index');
const { placeGuide } = await import('../../../packages/ui/jsx/lib/guidePlace');
const { holdGuide } = await import('../../../packages/ui/jsx/lib/guideHold');
const { unfilled } = await import('../../../packages/ui/jsx/lib/guideTarget');

let page: HTMLElement;
beforeEach(() => {
  page = document.createElement('main');
  page.innerHTML = `
    <button id="before">Before</button>
    <button id="new" data-at="300,100">New</button>
    <p id="words" data-at="300,900">Words</p>
    <label id="field"><input id="amount" required></label>
    <a href="#after" id="after">After</a>`;
  document.body.append(page);
});
afterEach(() => {
  clear();
  page.remove();
});

const el = (selector: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found;
};
const card = (): HTMLElement => el('[data-guide]');
const button = (name: string): HTMLElement | undefined =>
  [...card().querySelectorAll('button')].find(
    (one) => one.textContent === name || one.getAttribute('aria-label') === name,
  );
const onEnd = mock<GuideProps['onEnd']>(() => undefined);

async function show(steps: readonly GuideStep[], more: Partial<GuideProps> = {}): Promise<void> {
  onEnd.mockClear();
  draw(ui.Guide, { steps, open: true, onEnd, ...more });
  await flush(60);
}
async function press(target: HTMLElement | undefined): Promise<void> {
  target?.click();
  await flush(60);
}
const key = (target: Element | null, name: string, shiftKey = false): KeyboardEvent => {
  const e = new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true });
  target?.dispatchEvent(e);
  return e;
};

describe('going through the steps', () => {
  test('one after the other, back, and to the end', async () => {
    el('#before').focus();
    const onStep = mock<(step: number) => void>(() => undefined);
    await show(
      [
        { title: 'One', text: 'Hello' },
        { title: 'Two', target: '#new' },
      ],
      { onStep },
    );
    expect(card().textContent).toContain('OneHello');
    expect(card().textContent).toContain('1 of 2');
    expect(document.activeElement).toBe(card());
    expect(button('Back')).toBeUndefined();
    await press(button('Next'));
    expect(card().textContent).toContain('Two');
    // Below the button, in its middle, and the card has no size here
    expect([card().style.left, card().style.top]).toEqual(['350px', '132px']);
    await press(button('Back'));
    expect(card().textContent).toContain('One');
    await press(button('Next'));
    await press(button('Done'));
    expect(onStep.mock.calls).toEqual([[1], [0], [1]]);
    expect(onEnd.mock.calls).toEqual([['done', 1]]);
    draw(ui.Guide, { steps: [{ title: 'One' }], open: false, onEnd });
    await flush(60);
    expect(document.querySelector('[data-guide]')).toBeNull();
    expect(document.activeElement).toBe(el('#before'));
  });
  test('the app can keep the step, and no steps show nothing', async () => {
    await show([{ title: 'One' }, { title: 'Two' }], { step: 1 });
    expect(card().textContent).toContain('Two');
    await show([], {});
    expect(document.querySelector('[data-guide]')).toBeNull();
  });
  test('Escape in the card and the cross end it; Escape elsewhere is not for the guide', async () => {
    await show([{ title: 'One' }]);
    key(el('#new'), 'Escape');
    expect(onEnd).not.toHaveBeenCalled();
    expect(key(card(), 'Escape').defaultPrevented).toBe(true);
    await press(button('Close'));
    expect(onEnd.mock.calls).toEqual([
      ['closed', 0],
      ['closed', 0],
    ]);
  });
});

describe('what the person does themselves', () => {
  test('a press on the thing goes on, once, and there is no Next', async () => {
    await show([
      { title: 'One', target: '#new', action: 'press' },
      { title: 'Two', target: '#after' },
      { title: 'Three' },
    ]);
    expect(button('Next')).toBeUndefined();
    await press(el('#before'));
    expect(card().textContent).toContain('One');
    el('#new').click();
    el('#new').click();
    await flush(60);
    expect(card().textContent).toContain('Two');
    await press(el('#new'));
    expect(card().textContent).toContain('Two');
  });
  test('a press that leaves the page is told before the page is gone', async () => {
    const onStep = mock<(step: number) => void>(() => undefined);
    await show([{ title: 'One', target: '#new', action: 'press' }, { title: 'Two' }], { onStep });
    el('#new').click();
    dispatchEvent(new Event('pagehide'));
    expect(onStep.mock.calls).toEqual([[1]]);
    await flush(60);
    expect(onStep).toHaveBeenCalledTimes(1);
  });
  test('Next says that the field is empty, and goes to it', async () => {
    await show([{ title: 'One', target: '#field', action: 'fill' }, { title: 'Two' }]);
    await press(button('Next'));
    expect(el('[data-guide] [role="alert"]').textContent).toBe('Fill this in first.');
    expect(document.activeElement).toBe(el('#amount'));
    el('#amount').setAttribute('value', '12');
    await press(button('Next'));
    expect(card().textContent).toContain('Two');
    expect(el('[data-guide] [role="alert"]').textContent).toBe('');
  });
});

describe('what counts as filled in', () => {
  const from = (html: string): Element => {
    const box = document.createElement('div');
    box.innerHTML = html;
    return box;
  };
  test('one field with a value, and none with a wrong one', () => {
    const radios = '<input type="radio" name="a"><input type="radio" name="a" checked>';
    expect(unfilled(from(radios))).toBeUndefined();
    expect(unfilled(from('<input type="checkbox">'))?.reason).toBe('');
    expect(unfilled(from('<textarea> </textarea>'))?.reason).toBe('');
    expect(unfilled(from('<select><option value="">-</option></select>'))?.reason).toBe('');
    expect(unfilled(from('<input type="email" value="nobody">'))?.field.tagName).toBe('INPUT');
    // Nothing to fill in, or only what the app fills in
    expect(unfilled(from('<p>Text</p><input type="hidden">'))).toBeUndefined();
  });
  test('text that is edited in place', () => {
    expect(unfilled(from('<p contenteditable="true"></p>'))?.reason).toBe('');
    expect(unfilled(from('<p contenteditable="true">Hi</p>'))).toBeUndefined();
  });
});

describe('finding what a step is about', () => {
  test('it is scrolled to, and Tab goes from the card to it and back', async () => {
    await show([{ title: 'One', target: '#new' }]);
    expect(scrolledTo).toEqual([el('#new')]);
    button('Done')?.focus();
    expect(key(button('Done') ?? null, 'Tab').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(el('#new'));
    key(el('#new'), 'Tab', true);
    expect(document.activeElement).toBe(button('Done') ?? null);
    expect(key(el('#after'), 'Tab').defaultPrevented).toBe(false);
  });
  test('Tab goes on after something that takes no focus', async () => {
    await show([{ title: 'One', target: '#words' }]);
    button('Done')?.focus();
    key(button('Done') ?? null, 'Tab');
    expect(document.activeElement).toBe(el('#amount'));
  });
  test('it may come later, found by a function too, and what is hidden is not there', async () => {
    el('#new').hidden = true;
    await show([{ title: 'One', target: () => document.querySelector('#new') }]);
    expect(shown.has(card())).toBe(false);
    el('#new').hidden = false;
    await flush(60);
    expect(shown.has(card())).toBe(true);
  });
  test('after a while the card says that it is missing, and the person can go on', async () => {
    const onMissing = mock<(step: number) => void>(() => undefined);
    const steps: GuideStep[] = [
      { title: 'One', target: '#late', action: 'press' },
      // Not a selector at all
      { title: 'Two', target: '##' },
    ];
    await show(steps, { onMissing });
    await flush(2100);
    expect(onMissing.mock.calls).toEqual([[0]]);
    expect(card().textContent).toContain('This is not on the screen right now.');
    expect(button('Next')).toBeDefined();
    page.insertAdjacentHTML('beforeend', '<button id="late">Late</button>');
    await flush(60);
    expect(card().textContent).not.toContain('This is not on the screen right now.');
    expect(button('Next')).toBeUndefined();
    await press(el('#late'));
    expect(shown.has(card())).toBe(false);
  });
  test('it shows once it is on the page, which with hono/jsx is after its effects', async () => {
    const [home, box, ring] = ['div', 'div', 'div'].map((tag) => document.createElement(tag));
    if (home === undefined || box === undefined || ring === undefined) throw new Error('no parts');
    const hold = holdGuide(
      { home, card: box, ring },
      () => ({ target: '#new' }),
      () => undefined,
    );
    await flush(60);
    expect(shown.has(box)).toBe(false);
    page.append(home);
    await flush(60);
    expect(shown.has(box)).toBe(true);
    hold.letGo();
    expect(shown.has(box)).toBe(false);
  });
  test('in a menu the focus stays, or the menu would close; the item says what the card says', async () => {
    page.insertAdjacentHTML(
      'beforeend',
      '<details open><summary id="opener">Menu</summary><div role="menu"><button role="menuitem" id="item">Item</button></div></details>',
    );
    el('#opener').focus();
    await show([{ title: 'One', target: '#item' }]);
    expect(document.activeElement).toBe(el('#opener'));
    expect(el('#item').getAttribute('aria-describedby')).toBe(card().id);
    clear();
    await flush(60);
    expect(el('#item').hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('a modal dialog', () => {
  test('the card goes into it and comes out again, and the focus goes with it', async () => {
    page.insertAdjacentHTML('beforeend', '<dialog><input id="name"></dialog>');
    const dialog = document.querySelector('dialog');
    dialog?.setAttribute('open', '');
    await show([{ title: 'One', target: '#name' }]);
    expect(card().parentElement).toBe(dialog);
    // hono/jsx puts what it has drawn back with every change
    const moved = card();
    moved.remove();
    shown.delete(moved);
    dialog?.append(moved);
    await flush(60);
    expect(shown.has(card())).toBe(true);
    dialog?.removeAttribute('open');
    await flush(60);
    expect(card().parentElement).not.toBe(dialog);
    clear();
    await flush(60);
    expect(document.querySelector('[data-guide]')).toBeNull();
    // What was hidden behind the dialog is gone: the focus goes to what the step was about
    expect(document.activeElement).toBe(el('#name'));
  });
});

describe('the place of the card', () => {
  const room = { width: 1000, height: 600 };
  const size = { width: 300, height: 200 };
  const box = (left: number, top: number, width: number, height: number) => ({
    left,
    top,
    width,
    height,
  });
  test('the wanted side, the other one, and then where there is room', () => {
    const middle = box(400, 280, 100, 40);
    expect(placeGuide(middle, size, room)).toEqual({ left: 300, top: 332 });
    expect(placeGuide(middle, size, room, { side: 'above' })).toEqual({ left: 300, top: 68 });
    expect(placeGuide(middle, size, room, { side: 'end' })).toEqual({ left: 512, top: 200 });
    expect(placeGuide(middle, size, room, { side: 'end', isRtl: true })).toEqual({
      left: 88,
      top: 200,
    });
    // At the bottom of the window
    expect(placeGuide(box(400, 550, 100, 40), size, room)).toEqual({ left: 300, top: 338 });
    // A sidebar
    expect(placeGuide(box(0, 0, 200, 600), size, room)).toEqual({ left: 212, top: 200 });
  });
  test('without room beside it over it, and without anything in the middle', () => {
    expect(placeGuide(box(0, 100, 1000, 500), size, room)).toEqual({ left: 350, top: 8 });
    expect(placeGuide(box(0, 0, 1000, 500), size, room)).toEqual({ left: 350, top: 392 });
    expect(placeGuide(undefined, size, room)).toEqual({ left: 350, top: 200 });
  });
});

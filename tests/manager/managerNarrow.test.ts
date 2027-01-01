/** The sidebar in a phone-sized window: closed at first, and closed again once it did its job. */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import { flush, setupDom } from '../support/dom';
import {
  $,
  bootManager,
  entry,
  key,
  managerConfigScript,
  path,
  type Boot,
} from '../support/managerBoot';
import { link } from '../support/sidebar';

const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';
const COMPUTER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
let userAgent = PHONE;

setupDom(managerConfigScript());

let booted: Boot;
let narrow = true;
let onItsSide = false;
const listeners: (() => void)[] = [];
const isHidden = (): boolean => $('#app').classList.contains('no-sidebar');
const stored = (): string | null => localStorage.getItem('soroe:sidebarOpen');

function resize(toNarrow: boolean): void {
  narrow = toNarrow;
  onItsSide = false;
  listeners.forEach((listener) => {
    listener();
  });
}

beforeAll(async () => {
  Object.defineProperty(navigator, 'userAgent', { get: () => userAgent, configurable: true });
  const original = globalThis.matchMedia.bind(globalThis);
  spyOn(globalThis, 'matchMedia').mockImplementation((query) => {
    const list = original(query);
    if (!query.includes('760px') && !query.includes('560px')) return list;
    Object.defineProperty(list, 'matches', {
      get: () => (query.includes('760px') ? narrow : onItsSide),
    });
    spyOn(list, 'addEventListener').mockImplementation((_type: string, listener: unknown) => {
      if (typeof listener === 'function')
        listeners.push(() => void Reflect.apply(listener, list, []));
    });
    return list;
  });
  // an earlier visit in a wide window left it open
  localStorage.setItem('soroe:sidebarOpen', 'true');
  localStorage.setItem('soroe:panelOpen', 'true');
  booted = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary'), entry('Button', 'Danger')],
  });
});

beforeEach(() => {
  userAgent = PHONE;
  resize(true);
});

test('it starts closed, whatever a wide window stored', () => {
  expect(isHidden()).toBe(true);
});

test('picking a story closes it', () => {
  booted.api.toggleNav(true);
  expect(isHidden()).toBe(false);
  $(link('button--danger')).click();
  expect(path()).toBe('/story/button--danger');
  expect(isHidden()).toBe(true);
});

test('Enter in the filter box closes it', () => {
  booted.api.toggleNav(true);
  key('Enter', {}, $('.soroe-sidebar input'));
  expect(isHidden()).toBe(true);
});

test('a tap beside it closes it, one on the toolbar does not', () => {
  booted.api.toggleNav(true);
  $('.soroe-toolbar').click();
  expect(isHidden()).toBe(false);
  $('.soroe-main').click();
  expect(isHidden()).toBe(true);
});

test('a wide window keeps its own state', () => {
  booted.api.toggleNav(true);
  booted.api.toggleNav(false);
  expect(stored()).toBe('true');
  resize(false);
  expect(isHidden()).toBe(false);
  $(link('button--primary')).click();
  expect(isHidden()).toBe(false);
  resize(true);
  expect(isHidden()).toBe(true);
});

const has = (name: string): boolean => $('#app').classList.contains(name);
const bar = (): HTMLButtonElement[] => [
  ...document.querySelectorAll<HTMLButtonElement>('.soroe-bottom-bar button'),
];
const inToolbar = (name: string): Element | null =>
  document.querySelector(`.soroe-toolbar [aria-label^="${name}"]`);

test('the bar at the bottom names the story, and opens the sidebar and the panel', () => {
  booted.api.selectStory('button--danger');
  const [story, panel] = bar();
  expect(story?.textContent).toBe('Button / Danger');
  expect(story?.getAttribute('aria-label')).toBe('Button / Danger: Show sidebar');
  expect(has('no-panel')).toBe(true);
  panel?.click();
  expect(has('no-panel')).toBe(false);
  expect(localStorage.getItem('soroe:panelOpen')).toBe('true');
  panel?.click();
  expect(has('no-panel')).toBe(true);
  // closed here, but a wide window still has it
  expect(localStorage.getItem('soroe:panelOpen')).toBe('true');
  story?.click();
  expect(isHidden()).toBe(false);
  expect($('.soroe-sidebar').contains(document.activeElement)).toBe(true);
});

test('the close button of the sidebar closes it, and the focus goes to the bar', () => {
  booted.api.toggleNav(true);
  const close = $('.soroe-close-sidebar');
  close.focus();
  close.click();
  expect(isHidden()).toBe(true);
  expect(document.activeElement).toBe(bar()[0] ?? null);
});

test('its buttons are not in the toolbar too, except in full screen, which has no bar', () => {
  expect(inToolbar('Toggle sidebar')).toBeNull();
  expect(inToolbar('Toggle addons panel')).toBeNull();
  booted.api.toggleFullscreen(true);
  expect(bar()).toEqual([]);
  expect(inToolbar('Toggle sidebar')).not.toBeNull();
  booted.api.toggleFullscreen(false);
  expect(bar()).toHaveLength(2);
});

test('a wide window has no bar, and its panel is back', () => {
  resize(false);
  expect(bar()).toEqual([]);
  expect(has('no-panel')).toBe(false);
  expect(inToolbar('Toggle sidebar')).not.toBeNull();
});

test('a slim window of a computer keeps the sidebar on the left, and the panel goes below', () => {
  userAgent = COMPUTER;
  resize(false);
  if (!has('panel-right')) booted.api.togglePanelPosition('right');
  expect(has('panel-right')).toBe(true);
  resize(true);
  expect(isHidden()).toBe(false);
  expect(has('is-narrow')).toBe(false);
  expect(bar()).toEqual([]);
  expect(has('panel-right')).toBe(false);
  $(link('button--danger')).click();
  expect(isHidden()).toBe(false);
  resize(false);
  expect(has('panel-right')).toBe(true);
  booted.api.togglePanelPosition('bottom');
});

test('on its side a phone has the panel beside the canvas', () => {
  expect(has('panel-right')).toBe(false);
  onItsSide = true;
  listeners.forEach((listener) => {
    listener();
  });
  expect(has('panel-right')).toBe(true);
});

test('on a settings page the bar still opens the sidebar, and has no panel button', () => {
  booted.api.toggleNav(true);
  booted.api.navigate('/settings/about');
  expect(isHidden()).toBe(true);
  const [stories, ...rest] = bar();
  expect(stories?.textContent).toBe('Stories');
  expect(rest).toEqual([]);
});

test('the menu of the sidebar closes it, unless what it does shows in the sidebar', async () => {
  booted.api.toggleNav(true);
  const pick = async (name: string): Promise<void> => {
    $('.soroe-sidebar [aria-label="Settings"]').click();
    await flush();
    [...document.querySelectorAll<HTMLElement>('.soroe-sidebar [role^="menuitem"]')]
      .find((item) => item.textContent.includes(name))
      ?.click();
    await flush();
  };
  await pick('Collapse all');
  expect(isHidden()).toBe(false);
  await pick('Show addons panel');
  expect(isHidden()).toBe(true);
});

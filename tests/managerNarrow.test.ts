/** The sidebar in a phone-sized window: closed at first, and closed again once it did its job. */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import { setupDom } from './dom';
import { $, bootManager, entry, key, managerConfigScript, path, type Boot } from './managerBoot';

setupDom(managerConfigScript());

let booted: Boot;
let narrow = true;
const listeners: (() => void)[] = [];
const isHidden = (): boolean => $('#app').classList.contains('no-sidebar');
const stored = (): string | null => localStorage.getItem('soroe:sidebarOpen');

function resize(toNarrow: boolean): void {
  narrow = toNarrow;
  for (const listener of listeners) listener();
}

beforeAll(async () => {
  const original = globalThis.matchMedia.bind(globalThis);
  spyOn(globalThis, 'matchMedia').mockImplementation((query) => {
    const list = original(query);
    if (!query.includes('760px')) return list;
    Object.defineProperty(list, 'matches', { get: () => narrow });
    spyOn(list, 'addEventListener').mockImplementation((_type: string, listener: unknown) => {
      if (typeof listener === 'function')
        listeners.push(() => void Reflect.apply(listener, list, []));
    });
    return list;
  });
  // an earlier visit in a wide window left it open
  localStorage.setItem('soroe:sidebarOpen', 'true');
  booted = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary'), entry('Button', 'Danger')],
  });
});

beforeEach(() => {
  resize(true);
});

test('it starts closed, whatever a wide window stored', () => {
  expect(isHidden()).toBe(true);
});

test('picking a story closes it', () => {
  booted.api.toggleNav(true);
  expect(isHidden()).toBe(false);
  $('[data-id="button--danger"]').click();
  expect(path()).toBe('/story/button--danger');
  expect(isHidden()).toBe(true);
});

test('Enter in the search box closes it', () => {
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
  $('[data-id="button--primary"]').click();
  expect(isHidden()).toBe(false);
  resize(true);
  expect(isHidden()).toBe(true);
});

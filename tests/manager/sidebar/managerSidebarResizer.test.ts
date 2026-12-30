/** Resizing the sidebar with the pointer and the keyboard, as in Storybook. */
import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../support/dom';
import {
  $,
  bootManager,
  entry,
  key,
  managerConfigScript,
  type Boot,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

let booted: Boot;
const handle = (): HTMLElement => $('.soroe-sidebar-resizer');
const width = (): string => $('#app').style.getPropertyValue('--sidebar-w');
const isHidden = (): boolean => $('#app').classList.contains('no-sidebar');
const stored = (k: string): string | null => localStorage.getItem(`soroe:${k}`);
const pointer = (type: string, clientX = 0, button = 0): void => {
  handle().dispatchEvent(
    new PointerEvent(type, { pointerId: 1, clientX, button, bubbles: true, cancelable: true }),
  );
};
const drag = (...xs: number[]): void => {
  pointer('pointerdown', 300);
  xs.forEach((x) => {
    pointer('pointermove', x);
  });
};

beforeAll(async () => {
  Element.prototype.setPointerCapture = () => undefined;
  Object.defineProperty(globalThis, 'innerWidth', { configurable: true, value: 1200 });
  booted = await bootManager({
    url: '/?path=/story/button--primary',
    entries: [entry('Button', 'Primary'), entry('Landing', 'Page')],
    register: (api) => {
      api.setOptions({
        navSize: 280,
        layoutCustomisations: {
          showSidebar: (state, shown) => (state.storyId === 'landing--page' ? false : shown),
        },
      });
    },
  });
});

beforeEach(() => {
  booted.api.toggleNav(true);
  drag(300);
  pointer('pointerup');
});

describe('sidebar resizer', () => {
  test('dragging sets the width, and the width is kept over the config', () => {
    drag(350, 400);
    expect($('#app').classList.contains('is-resizing-sidebar')).toBe(true);
    expect(width()).toBe('400px');
    pointer('pointerup');
    expect($('#app').classList.contains('is-resizing-sidebar')).toBe(false);
    expect(handle().getAttribute('aria-valuenow')).toBe('400');
    expect(stored('navSize')).toBe('400');
    pointer('pointermove', 500);
    expect(width()).toBe('400px');
    booted.api.setOptions({ navSize: 280 });
    expect(width()).toBe('400px');
  });

  test('other mouse buttons do not drag', () => {
    pointer('pointerdown', 300, 2);
    pointer('pointermove', 400);
    expect(width()).toBe('300px');
  });

  test('stays between the minimum and the room the canvas and the panel need', () => {
    drag(140);
    expect(width()).toBe('230px'); // resists on the way
    pointer('pointerup');
    expect(width()).toBe('240px');
    drag(1190);
    pointer('pointerup');
    expect(width()).toBe('740px'); // 1200 - 100 - 360 (bottom panel)
    booted.api.togglePanel(false);
    drag(1190);
    pointer('pointercancel');
    expect(width()).toBe('1100px');
    booted.api.togglePanel(true);
  });

  test('dragging to the edge hides the sidebar, dragging back shows it', () => {
    drag(200, 20);
    expect(isHidden()).toBe(true);
    pointer('pointerup');
    expect(stored('sidebarOpen')).toBe('false');
    expect(handle().getAttribute('aria-valuenow')).toBe('0');
    expect(width()).toBe('300px'); // the width it opens with again
    drag(20, 320);
    pointer('pointerup');
    expect(isHidden()).toBe(false);
    expect(width()).toBe('320px');
    expect(stored('sidebarOpen')).toBe('true');
  });

  test('arrow keys, Home and End', () => {
    key('ArrowRight', {}, handle());
    expect(width()).toBe('310px');
    key('ArrowLeft', { shiftKey: true }, handle());
    expect(width()).toBe('260px');
    expect(stored('navSize')).toBe('260');
    key('ArrowLeft', { shiftKey: true }, handle());
    expect(isHidden()).toBe(true);
    key('ArrowRight', {}, handle());
    expect(isHidden()).toBe(false);
    expect(width()).toBe('240px');
    key('End', {}, handle());
    expect(width()).toBe('740px');
    key('Home', {}, handle());
    expect(isHidden()).toBe(true);
    key('a', {}, handle());
    expect(isHidden()).toBe(true);
  });

  test('a button brings the hidden sidebar back, also without the toolbar', () => {
    const button = $('.soroe-show-sidebar');
    expect(button.hidden).toBe(true);
    booted.api.toggleToolbar(false);
    key('Home', {}, handle());
    expect(button.hidden).toBe(false);
    expect(button.title).toBe('Show sidebar [Alt S]');
    button.click();
    expect(isHidden()).toBe(false);
    expect(button.hidden).toBe(true);
    expect(document.activeElement).toBe($('.soroe-sidebar'));
    // full screen without a toolbar would have no way back either
    booted.api.toggleFullscreen(true);
    expect(button.hidden).toBe(false);
    booted.api.toggleToolbar(true);
    // the toolbar's button leaves full screen
    $('.soroe-toolbar [aria-label^="Toggle sidebar"]').click();
    expect(isHidden()).toBe(false);
    expect(booted.api.getIsFullscreen()).toBe(false);
  });

  test('the edge button also stands in for a toolbar button hidden by the config', () => {
    const standsIn = (): boolean => $('#app').classList.contains('no-sidebar-tool');
    expect(standsIn()).toBe(false);
    booted.api.setOptions({ toolbar: { sidebar: { hidden: true } } });
    booted.api.toggleNav(false);
    expect(standsIn()).toBe(true);
    booted.api.toggleFullscreen(true);
    expect(standsIn()).toBe(false); // nothing over the canvas
    booted.api.toggleFullscreen(false);
    booted.api.setOptions({ toolbar: { sidebar: { hidden: false } } });
    booted.api.toggleNav(true);
    expect(standsIn()).toBe(false);
  });

  test('has no handle in full screen or where layoutCustomisations hides the sidebar', () => {
    expect(handle().hidden).toBe(false);
    booted.api.toggleFullscreen(true);
    expect(handle().hidden).toBe(true);
    booted.api.toggleFullscreen(false);
    // Alt+→ on the handle is still "next story"
    key('ArrowRight', { altKey: true }, handle());
    expect(width()).toBe('300px');
    booted.api.togglePanel(true);
    expect(handle().hidden).toBe(true);
    expect($('.soroe-show-sidebar').hidden).toBe(true);
  });
});

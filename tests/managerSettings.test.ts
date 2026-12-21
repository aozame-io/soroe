/** Settings pages, sidebar menu, F6 landmarks and "Open in editor" against a booted manager. */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import type { API } from '../src/client/manager/storybookApi';
import type { IndexEntry } from '../src/types';
import { fakeWindow, flush, setupDom, urlOf } from './dom';

setupDom(
  `<div id="app"></div><script type="application/json" id="wc-config">${JSON.stringify({ title: 'My Catalog', dev: true, version: '0.0.9' })}</script>`,
);

const entry = (title: string, name: string): IndexEntry => ({
  id: `${title.toLowerCase()}--${name.toLowerCase()}`,
  title,
  name,
  exportName: name,
  importPath: `./src/${title}.stories.ts`,
  type: 'story',
  tags: [],
});
const ENTRIES = [entry('Button', 'Primary'), entry('Button', 'Secondary'), entry('Card', 'Basic')];
const INDEX = { v: 5, entries: Object.fromEntries(ENTRIES.map((e) => [e.id, e])) };

/** Requests to the open-in-editor endpoint, and what it answers next. */
const editorCalls: unknown[] = [];
let editorAnswer: () => Response = () => Response.json({ error: null });

const preview = fakeWindow();
let api: API | undefined;
const $ = (sel: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(sel);
  if (el === null) throw new Error(`not found: ${sel}`);
  return el;
};
const $$ = (sel: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(sel)];
const key = (
  k: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body,
): void => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
};
const path = (): string | null => new URLSearchParams(location.search).get('path');
const input = (label: string): HTMLInputElement => {
  const el = document.querySelector<HTMLInputElement>(`.wc-shortcut-input[aria-label="${label}"]`);
  if (el === null) throw new Error(`no input ${label}`);
  return el;
};
const app = (): HTMLElement => $('#app');

beforeAll(async () => {
  globalThis.fetch = Object.assign(
    async (req: string | URL | Request, init?: RequestInit): Promise<Response> => {
      if (urlOf(req).endsWith('/__web-catalog/open-in-editor')) {
        editorCalls.push(JSON.parse(typeof init?.body === 'string' ? init.body : ''));
        return editorAnswer();
      }
      return Response.json(INDEX);
    },
    { preconnect: () => undefined },
  );
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (args[0] instanceof Error && args[0].message.includes('Iframe page loading is disabled'))
      return;
    logError(...args);
  });
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
    configurable: true,
    get: () => preview.win,
  });
  Element.prototype.scrollIntoView = () => undefined;
  Object.assign(globalThis, {
    WebSocket: class {
      addEventListener(): void {
        // the dev socket is not under test here
      }
    },
  });
  const { addons } = await import('../src/client/manager/storybookApi');
  addons.register('acme/menu', (registered) => {
    api = registered;
    void registered.setAddonShortcut('acme/menu', {
      label: 'Say hi',
      defaultShortcut: ['alt', 'H'],
      actionName: 'hi',
      showInMenu: true,
      action: () => {
        document.body.dataset['hi'] = String(Number(document.body.dataset['hi'] ?? 0) + 1);
      },
    });
  });
  history.replaceState(null, '', '/?path=/settings/shortcuts');
  const { boot } = await import('../src/client/manager/main');
  await boot();
  await flush();
});

describe('settings pages', () => {
  test('a /settings/ path opens the page instead of the canvas', () => {
    expect(app().classList.contains('is-page')).toBe(true);
    expect($('.wc-settings h1').textContent).toBe('Keyboard shortcuts');
    expect($$('.wc-settings .wc-tab').map((t) => t.textContent)).toEqual([
      'About',
      'Keyboard shortcuts',
    ]);
    expect($('.wc-tab[aria-selected="true"]').textContent).toBe('Keyboard shortcuts');
    // every Storybook command, then the addon's
    expect($$('.wc-shortcut-row span:first-child').map((s) => s.textContent)).toContain(
      'Open story in editor',
    );
    expect(input('Say hi').value).toBe('Alt H');
    expect(input('Go to next landmark').getAttribute('aria-disabled')).toBe('true');
  });

  test('rebinding a shortcut: type keys, leave the field to save', () => {
    const field = input('Toggle sidebar');
    field.dispatchEvent(new Event('focus'));
    expect(field.value).toBe('');
    key('Shift', { shiftKey: true }, field);
    expect(field.value).toBe('');
    key('b', { code: 'KeyB', altKey: true }, field);
    expect(field.value).toBe('Alt B');
    field.dispatchEvent(new Event('blur'));
    expect($$('.wc-shortcut-mark').some((m) => m.textContent === '✓')).toBe(true);
    expect(JSON.parse(localStorage.getItem('wc:shortcuts') ?? '{}')).toEqual({
      toggleNav: ['alt', 'B'],
    });
    expect(api?.getShortcutKeys()['toggleNav']).toEqual(['alt', 'B']);

    // a binding another command has is refused
    const panel = input('Toggle addons');
    panel.dispatchEvent(new Event('focus'));
    key('b', { code: 'KeyB', altKey: true }, panel);
    expect(panel.getAttribute('aria-invalid')).toBe('true');
    panel.dispatchEvent(new Event('blur'));
    expect(panel.value).toBe('Alt A');

    // Backspace restores the default
    field.dispatchEvent(new Event('focus'));
    key('Backspace', {}, field);
    expect(api?.getShortcutKeys()['toggleNav']).toEqual(['alt', 'S']);

    // fixed ones ignore focus
    const f6 = input('Go to next landmark');
    f6.dispatchEvent(new Event('focus'));
    expect(f6.value).toBe('F6');
  });

  test('a rebound addon shortcut, and Restore defaults', () => {
    const field = input('Say hi');
    field.dispatchEvent(new Event('focus'));
    key('j', { code: 'KeyJ', altKey: true, shiftKey: true }, field);
    field.dispatchEvent(new Event('blur'));
    key('j', { code: 'KeyJ', altKey: true, shiftKey: true });
    expect(document.body.dataset['hi']).toBe('1');
    $('#restoreDefaultsHotkeys').click();
    expect(localStorage.getItem('wc:shortcuts')).toBe('{}');
    expect(input('Say hi').value).toBe('Alt H');
  });

  test('tabs, Escape and the close button', () => {
    $$('.wc-settings .wc-tab')[0]?.click();
    expect(path()).toBe('/settings/about');
    expect($('.wc-about').textContent).toContain('You are on web-catalog 0.0.9.');
    key('Escape');
    expect(app().classList.contains('is-page')).toBe(false);
    expect(path()).toBe('/story/button--primary');

    // ⌘, / Ctrl+, opens About, ⌘⇧, (Shift+, types "<") the shortcuts page
    key(',', { code: 'Comma', ctrlKey: true });
    expect(path()).toBe('/settings/about');
    key('<', { code: 'Comma', ctrlKey: true, shiftKey: true });
    expect(path()).toBe('/settings/shortcuts');
    $('[aria-label="Close settings page"]').click();
    expect(path()).toBe('/story/button--primary');

    api?.changeSettingsTab('about');
    expect(path()).toBe('/settings/about');
    api?.changeSettingsTab('nope');
    api?.closeSettings();
    expect(path()).toBe('/story/button--primary');
    api?.closeSettings();
  });

  test('without shortcuts there is no shortcuts tab', async () => {
    const { setConfig } = await import('../src/client/manager/registry');
    setConfig({ enableShortcuts: false });
    api?.changeSettingsTab('shortcuts');
    expect(path()).toBe('/story/button--primary');
    api?.changeSettingsTab('about');
    expect($$('.wc-settings .wc-tab').map((t) => t.textContent)).toEqual(['About']);
    api?.closeSettings();
    setConfig({ enableShortcuts: true });
  });
});

describe('sidebar menu', () => {
  const toggle = (): HTMLElement => $('.wc-sidebar-head [aria-label="Settings"]');
  const open = (): void => {
    toggle().click();
  };
  const isOpen = (): boolean => toggle().getAttribute('aria-expanded') === 'true';
  const item = (title: string): HTMLElement => {
    const found = $$('.wc-sidebar-menu .wc-menu-action').find((b) =>
      b.textContent.startsWith(title),
    );
    if (found === undefined) throw new Error(`no item ${title}`);
    return found;
  };

  test('settings pages, layout toggles, navigation and addon shortcuts', () => {
    open();
    const titles = $$('.wc-sidebar-menu .wc-menu-title').map((t) => t.textContent);
    expect(titles.join(' | ')).toBe(
      'About web-catalog | Keyboard shortcuts | Show sidebar | Show toolbar | Show addons panel | ' +
        'Previous component or page | Next component or page | Previous story | Next story | ' +
        'Collapse all | Say hi',
    );
    expect(item('Show toolbar').getAttribute('aria-checked')).toBe('true');
    item('Show toolbar').click();
    expect(app().classList.contains('no-toolbar')).toBe(true);
    expect(isOpen()).toBe(false);
    open();
    expect(item('Show toolbar').getAttribute('aria-checked')).toBe('false');
    item('Show toolbar').click();
    open();
    item('Next story').click();
    expect(path()).toBe('/story/button--secondary');
    open();
    item('Keyboard shortcuts').click();
    expect(path()).toBe('/settings/shortcuts');
    open();
    item('About').click();
    expect(path()).toBe('/settings/about');
    key('Escape');
    open();
    open();
    expect(isOpen()).toBe(false);
    open();
    toggle().dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(isOpen()).toBe(true);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(isOpen()).toBe(false);
  });
});

describe('F6 landmarks', () => {
  test('moves the focus between sidebar, preview and panel, skipping hidden ones', () => {
    (document.activeElement as HTMLElement | null)?.blur();
    key('F6');
    expect(document.activeElement?.classList.contains('wc-leaf')).toBe(true);
    key('F6');
    expect(document.activeElement).toBe($('.wc-iframe'));
    key('F6');
    expect(document.activeElement).toBe($('.wc-panel'));
    key('F6');
    expect(document.activeElement?.classList.contains('wc-leaf')).toBe(true);
    key('F6', { shiftKey: true });
    expect(document.activeElement).toBe($('.wc-panel'));
    (document.activeElement as HTMLElement | null)?.blur();
    key('F6', { shiftKey: true });
    expect(document.activeElement).toBe($('.wc-panel'));
    // on a page, the page is the main landmark
    key(',', { code: 'Comma', ctrlKey: true });
    key('F6', { shiftKey: true });
    expect(document.activeElement).toBe($('.wc-page'));
    key('Escape');
  });
});

describe('open in editor', () => {
  test('toolbar button and Alt+Shift+E post the story file to the dev server', async () => {
    $('.wc-toolbar [aria-label^="Open in editor"]').click();
    await flush();
    expect(editorCalls.at(-1)).toEqual({ file: './src/Button.stories.ts' });
    key('E', { code: 'KeyE', altKey: true, shiftKey: true });
    await flush();
    expect(editorCalls).toHaveLength(2);
  });

  test('failures show a notification', async () => {
    editorAnswer = () => Response.json({ error: 'No editor found' }, { status: 500 });
    const res = await api?.openInEditor({ file: './x.ts', line: 3 });
    expect(res).toEqual({ file: './x.ts', line: 3, error: 'No editor found' });
    expect($('.wc-toast').textContent).toBe('Failed to open in editor — No editor found');
    const errorOf = async (answer: () => Response): Promise<string | null | undefined> => {
      editorAnswer = answer;
      const result = await api?.openInEditor({ file: './x.ts' });
      return result?.error;
    };
    expect(await errorOf(() => new Response('nope', { status: 502 }))).toBe('HTTP 502');
    const offline = (): never => {
      throw new TypeError('offline');
    };
    expect(await errorOf(offline)).toBe('TypeError: offline');
  });
});

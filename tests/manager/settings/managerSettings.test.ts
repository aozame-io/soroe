/** Settings pages, sidebar menu, F6 landmarks and "Open in editor" against a booted manager. */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { API } from '../../../src/ui/manager/apiTypes';
import { flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  entry,
  key,
  managerConfigScript,
  path,
} from '../../support/managerBoot';

setupDom(managerConfigScript());

/** Requests to the open-in-editor endpoint, and what it answers next. */
const editorCalls: unknown[] = [];
let editorAnswer: () => Response = () => Response.json({ error: null });

let api: API | undefined;
const input = (label: string): HTMLInputElement => {
  const el = document.querySelector<HTMLInputElement>(
    `.soroe-shortcut-input[aria-label="${label}"]`,
  );
  if (el === null) throw new Error(`no input ${label}`);
  return el;
};
const app = (): HTMLElement => $('#app');

beforeAll(async () => {
  ({ api } = await bootManager({
    url: '/?path=/settings/shortcuts',
    entries: [entry('Button', 'Primary'), entry('Button', 'Secondary'), entry('Card', 'Basic')],
    fetchOther: (url, init) => {
      if (!url.endsWith('/__soroe/open-in-editor')) return undefined;
      editorCalls.push(JSON.parse(typeof init?.body === 'string' ? init.body : ''));
      return editorAnswer();
    },
    register: (registered) => {
      void registered.setAddonShortcut('acme/menu', {
        label: 'Say hi',
        defaultShortcut: ['alt', 'H'],
        actionName: 'hi',
        showInMenu: true,
        action: () => {
          document.body.dataset['hi'] = String(Number(document.body.dataset['hi'] ?? 0) + 1);
        },
      });
    },
  }));
});

describe('settings pages', () => {
  test('a /settings/ path opens the page instead of the canvas', () => {
    expect(app().classList.contains('is-page')).toBe(true);
    expect($('.soroe-settings h1').textContent).toBe('Keyboard shortcuts');
    expect($$('.soroe-settings .soroe-tabs-tab').map((t) => t.textContent)).toEqual([
      'About',
      'Keyboard shortcuts',
      'Language',
      'Theme',
    ]);
    expect($('.soroe-tabs-tab[aria-selected="true"]').textContent).toBe('Keyboard shortcuts');
    // every Storybook command, then the addon's
    expect($$('.soroe-shortcut-row span:first-child').map((s) => s.textContent)).toContain(
      'Open story in editor',
    );
    expect(input('Say hi').value).toBe('Alt H');
    expect(input('Go to next landmark').getAttribute('aria-disabled')).toBe('true');
  });

  test('rebinding a shortcut: type keys, leave the field to save', async () => {
    const field = input('Toggle sidebar');
    field.dispatchEvent(new Event('focus'));
    await flush();
    expect(field.value).toBe('');
    key('Shift', { shiftKey: true }, field);
    await flush();
    expect(field.value).toBe('');
    key('b', { code: 'KeyB', altKey: true }, field);
    await flush();
    expect(field.value).toBe('Alt B');
    field.dispatchEvent(new Event('blur'));
    await flush();
    expect($$('.soroe-shortcut-mark').some((m) => m.querySelector('svg') !== null)).toBe(true);
    expect(JSON.parse(localStorage.getItem('soroe:shortcuts') ?? '{}')).toEqual({
      toggleNav: ['alt', 'B'],
    });
    expect(api?.getShortcutKeys()['toggleNav']).toEqual(['alt', 'B']);

    // a binding another command has is refused
    const panel = input('Toggle addons');
    panel.dispatchEvent(new Event('focus'));
    await flush();
    key('b', { code: 'KeyB', altKey: true }, panel);
    await flush();
    expect(panel.getAttribute('aria-invalid')).toBe('true');
    expect(panel.classList.contains('soroe-field-is-invalid')).toBe(true);
    panel.dispatchEvent(new Event('blur'));
    await flush();
    expect(panel.value).toBe('Alt A');

    // Backspace restores the default
    field.dispatchEvent(new Event('focus'));
    await flush();
    key('Backspace', {}, field);
    await flush();
    expect(api?.getShortcutKeys()['toggleNav']).toEqual(['alt', 'S']);

    // fixed ones ignore focus
    const f6 = input('Go to next landmark');
    f6.dispatchEvent(new Event('focus'));
    await flush();
    expect(f6.value).toBe('F6');
  });

  test('a rebound addon shortcut, and Restore defaults', async () => {
    const field = input('Say hi');
    field.dispatchEvent(new Event('focus'));
    await flush();
    key('j', { code: 'KeyJ', altKey: true, shiftKey: true }, field);
    await flush();
    field.dispatchEvent(new Event('blur'));
    await flush();
    key('j', { code: 'KeyJ', altKey: true, shiftKey: true });
    expect(document.body.dataset['hi']).toBe('1');
    $('#restoreDefaultsHotkeys').click();
    await flush();
    expect(localStorage.getItem('soroe:shortcuts')).toBe('{}');
    expect(input('Say hi').value).toBe('Alt H');
  });

  test('tabs, Escape and the close button', () => {
    $$('.soroe-settings .soroe-tabs-tab')[0]?.click();
    expect(path()).toBe('/settings/about');
    expect($('.soroe-about').textContent).toContain('You are on soroe 0.0.9.');
    // the name `soroe` is not ours on npm
    expect($('.soroe-about a').getAttribute('href')).toBe('https://aozame-io.github.io/soroe/');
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
    const { setConfig } = await import('../../../src/ui/manager/registry');
    setConfig({ enableShortcuts: false });
    api?.changeSettingsTab('shortcuts');
    expect(path()).toBe('/story/button--primary');
    api?.changeSettingsTab('about');
    expect($$('.soroe-settings .soroe-tabs-tab').map((t) => t.textContent)).toEqual([
      'About',
      'Language',
      'Theme',
    ]);
    api?.closeSettings();
    setConfig({ enableShortcuts: true });
  });
});

describe('sidebar menu', () => {
  const toggle = (): HTMLElement => $('.soroe-sidebar-head [aria-label="Settings"]');
  const open = async (): Promise<void> => {
    toggle().click();
    await flush();
  };
  const isOpen = (): boolean => toggle().closest('details')?.open === true;
  const item = (title: string): HTMLElement => {
    const found = $$('.soroe-sidebar-menu .soroe-menu-item').find((b) =>
      b.textContent.startsWith(title),
    );
    if (found === undefined) throw new Error(`no item ${title}`);
    return found;
  };
  const choose = async (title: string): Promise<void> => {
    if (!isOpen()) await open();
    item(title).click();
    await flush();
  };

  test('the Language and Theme entries open their pages', async () => {
    const show = async (title: string): Promise<void> => {
      await choose(title);
      expect(path()).toBe(`/settings/${title.toLowerCase()}`);
      expect($('.soroe-settings h1').textContent).toBe(title);
      expect(document.activeElement).toBe($('.soroe-page'));
    };
    await show('Language');
    await show('Theme');
    api?.closeSettings();
  });

  test('settings pages, layout toggles, navigation and addon shortcuts', async () => {
    await open();
    const titles = $$('.soroe-sidebar-menu .soroe-menu-title').map((t) => t.textContent);
    expect(titles.join(' | ')).toBe(
      'About soroe | Keyboard shortcuts | Language | Theme | Show sidebar | Show toolbar | Show addons panel | ' +
        'Wide sidebar | Large addons panel | Previous component or page | Next component or page | Previous story | Next story | ' +
        'Collapse all | Say hi',
    );
    expect(item('Show toolbar').getAttribute('aria-checked')).toBe('true');
    await choose('Show toolbar');
    expect(app().classList.contains('no-toolbar')).toBe(true);
    expect(isOpen()).toBe(false);
    await open();
    expect(item('Show toolbar').getAttribute('aria-checked')).toBe('false');
    await choose('Show toolbar');
    await choose('Next story');
    expect(path()).toBe('/story/button--secondary');
    await choose('Keyboard shortcuts');
    expect(path()).toBe('/settings/shortcuts');
    await choose('About');
    expect(path()).toBe('/settings/about');
    key('Escape');
    await open();
    await open();
    expect(isOpen()).toBe(false);
    await open();
    toggle().dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(isOpen()).toBe(true);
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(isOpen()).toBe(false);
    // A press in the canvas is an event of its own document: here, the window loses the focus
    await open();
    globalThis.dispatchEvent(new Event('blur'));
    expect(isOpen()).toBe(false);
  });
});

describe('F6 landmarks', () => {
  test('moves the focus between sidebar, preview and panel, skipping hidden ones', () => {
    (document.activeElement as HTMLElement | null)?.blur();
    key('F6');
    expect(document.activeElement?.getAttribute('role')).toBe('treeitem');
    key('F6');
    expect(document.activeElement).toBe($('.soroe-iframe'));
    key('F6');
    expect(document.activeElement).toBe($('.soroe-panel'));
    key('F6');
    expect(document.activeElement?.getAttribute('role')).toBe('treeitem');
    key('F6', { shiftKey: true });
    expect(document.activeElement).toBe($('.soroe-panel'));
    (document.activeElement as HTMLElement | null)?.blur();
    key('F6', { shiftKey: true });
    expect(document.activeElement).toBe($('.soroe-panel'));
    // on a page, the page is the main landmark
    key(',', { code: 'Comma', ctrlKey: true });
    expect(document.activeElement).toBe($('.soroe-page'));
    key('F6');
    expect(document.activeElement?.getAttribute('role')).toBe('treeitem');
    key('F6', { shiftKey: true });
    expect(document.activeElement).toBe($('.soroe-page'));
    key('Escape');
  });
});

describe('open in editor', () => {
  test('toolbar button and Alt+Shift+E post the story file to the dev server', async () => {
    $('.soroe-toolbar [aria-label^="Open in editor"]').click();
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
    expect($('.soroe-toast').textContent).toBe('Failed to open in editor — No editor found');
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

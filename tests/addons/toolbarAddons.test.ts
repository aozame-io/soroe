/** The toolbar and panel halves of the bundled addons, each drawn on its own (happy-dom). */
import { beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import type { API } from '../../src/manager';
import type { ManagerContext, visiblePanels, visibleTools } from '../../src/ui/manager/registry';
import { flush, openList, setupDom, toolSelectOf, waitFor } from '../support/dom';

setupDom('<div id="app"></div>');

let globals: Record<string, unknown> = {};
let storyGlobals: Record<string, unknown> = {};
let parameters: Record<string, unknown> = {};
const states = new Map<string, unknown>();
const shortcuts = new Map<string, () => void>();
const listeners: Record<string, (value?: unknown) => void> = {};
let updates = 0;
const api = {
  getGlobals: () => ({ ...globals, ...storyGlobals }),
  getStoryGlobals: () => storyGlobals,
  getUserGlobals: () => globals,
  getGlobalTypes: () => ({}),
  getCurrentParameter: (key: string) => parameters[key],
  updateGlobals: (patch: Record<string, unknown>) => {
    globals = { ...globals, ...patch };
    updates += 1;
  },
  getAddonState: (id: string) => states.get(id),
  setAddonState: async (id: string, next: unknown) => {
    states.set(id, next);
  },
  setAddonShortcut: async (_id: string, s: { actionName: string; action: () => void }) => {
    shortcuts.set(s.actionName, s.action);
  },
  on: (event: string, fn: (value?: unknown) => void) => {
    listeners[event] = fn;
  },
  emit: () => undefined,
  refresh: () => undefined,
  getIsPanelShown: () => true,
  togglePanel: () => undefined,
  getSelectedPanel: () => 'controls',
  setSelectedPanel: () => undefined,
  togglePanelPosition: () => undefined,
} as unknown as API;

let registry: { visiblePanels: typeof visiblePanels; visibleTools: typeof visibleTools };
const context = (viewMode = 'story'): ManagerContext =>
  ({ storyId: 'a--b', viewMode, parameters, storyGlobals, globals }) as unknown as ManagerContext;
/** Draws a tool as the toolbar does, in place of what was there. */
function tool(id: string, viewMode?: string): HTMLElement | undefined {
  const ctx = context(viewMode);
  const el = registry
    .visibleTools(ctx, 'start')
    .find((t) => t.id === id)
    ?.render(ctx);
  document.body.replaceChildren(...(el instanceof HTMLElement ? [el] : []));
  return el instanceof HTMLElement ? el : undefined;
}
const pressed = (id: string): string | null | undefined => tool(id)?.getAttribute('aria-pressed');

beforeAll(async () => {
  registry = await import('../../src/ui/manager/registry');
  const { loadAddons } = await import('../../src/ui/manager/storybookApi');
  await import('../../src/ui/addons/measure/manager');
  await import('../../src/ui/addons/devtools/manager');
  await import('../../src/ui/addons/pseudoStates/manager');
  await import('../../src/ui/addons/themes/manager');
  await import('../../src/ui/addons/design/manager');
  loadAddons(api);
});
beforeEach(() => {
  globals = {};
  storyGlobals = {};
  parameters = {};
  updates = 0;
});

describe('Measure', () => {
  const ID = 'storybook/measure-addon/tool';

  test('the button and M turn it on and off, and it shows which', () => {
    expect(pressed(ID)).toBe('false');
    tool(ID)?.click();
    expect(globals).toEqual({ measureEnabled: true });
    expect(pressed(ID)).toBe('true');
    shortcuts.get('measure')?.();
    expect(globals).toEqual({ measureEnabled: false });
  });

  test('turning it on turns Inspect off: both draw on the element under the pointer', () => {
    globals = { inspect: true };
    tool(ID)?.click();
    expect(globals).toEqual({ measureEnabled: true, inspect: false });
    tool('soroe/devtools/inspect')?.click();
    expect(globals).toEqual({ measureEnabled: false, inspect: true });
  });

  test('a story that sets it itself keeps it, also with the shortcut', () => {
    storyGlobals = { measureEnabled: true };
    expect(tool(ID)?.matches(':disabled, [aria-disabled="true"]')).toBe(true);
    shortcuts.get('measure')?.();
    expect(updates).toBe(0);
  });

  test('on docs pages it and Inspect stay in their place, but cannot be used', async () => {
    const { state } = await import('../../src/ui/manager/state');
    globals = { measureEnabled: true };
    state.viewMode = 'docs';
    try {
      [ID, 'soroe/devtools/inspect'].forEach((id) => {
        const button = tool(id, 'docs');
        expect(button?.matches(':disabled, [aria-disabled="true"]'), id).toBe(true);
        expect(button?.getAttribute('aria-pressed'), id).toBe('false');
        expect(button?.getAttribute('aria-label'), id).toContain('(on stories only)');
      });
    } finally {
      state.viewMode = 'story';
    }
  });
});

describe('Pseudo states', () => {
  const menu = (): HTMLDetailsElement => {
    const el = tool('storybook/pseudo-states/tool');
    if (!(el instanceof HTMLDetailsElement)) throw new Error('not a menu');
    return el;
  };
  const tick = (el: HTMLElement, index: number): void => {
    const box = el.querySelectorAll('input')[index];
    if (box === undefined) throw new Error('no box');
    box.focus();
    box.click();
  };

  test('the menu stays open, with its focus, to tick several; a click in the canvas closes it', async () => {
    const first = menu();
    first.open = true;
    tick(first, 0);
    const second = menu();
    await flush();
    expect(second.open).toBe(true);
    expect(document.activeElement).toBe(second.querySelector('input'));
    tick(second, 1);
    expect(Object.values(globals['pseudo'] ?? {})).toEqual([true, true]);
    const third = menu();
    expect([...third.querySelectorAll('input')].slice(0, 3).map((box) => box.checked)).toEqual([
      true,
      true,
      false,
    ]);
    expect(third.open).toBe(true);
    globalThis.dispatchEvent(new Event('blur'));
    expect(third.open).toBe(false);
    expect(menu().open).toBe(false);
  });

  test('a story that sets it itself keeps it: nothing to open', () => {
    const open = menu();
    open.open = true;
    storyGlobals = { pseudo: { hover: true } };
    expect(menu().open).toBe(false);
    storyGlobals = {};
    open.open = false;
    menu();
  });

  test('closed by the user, it stays closed; without its focus, that is left where it is', async () => {
    const first = menu();
    first.open = true;
    const elsewhere = document.createElement('button');
    document.body.append(elsewhere);
    elsewhere.focus();
    const second = menu();
    document.body.append(elsewhere);
    elsewhere.focus();
    await flush();
    expect(second.open).toBe(true);
    expect(document.activeElement).toBe(elsewhere);
    second.open = false;
    expect(menu().open).toBe(false);
  });
});

describe('Themes', () => {
  const ID = 'storybook/themes/tool';
  /** The option marked as chosen in the open list. */
  const shown = (): string | undefined => {
    const button = toolSelectOf('Theme');
    const chosen = openList(button).find((o) => o.getAttribute('aria-selected') === 'true');
    button.click();
    return chosen?.dataset['value'];
  };
  const announce = (payload: unknown): void => {
    listeners['storybook/themes/REGISTER_THEMES']?.(payload);
  };
  const two = { themes: ['sea', 'forest'], defaultTheme: 'forest' };

  test('shows with two themes or more, on stories and docs pages, until another story', () => {
    expect(tool(ID)).toBeUndefined();
    announce({ themes: ['only'] });
    expect(tool(ID)).toBeUndefined();
    announce('junk');
    expect(tool(ID)).toBeUndefined();
    announce(two);
    expect(tool(ID)).toBeDefined();
    expect(tool(ID, 'docs')).toBeDefined();
    listeners['storyChanged']?.();
    expect(tool(ID)).toBeUndefined();
  });

  test('names what is shown: the pick, else the default; a story’s own cannot be changed', () => {
    announce(two);
    tool(ID);
    expect(shown()).toBe('forest');
    globals = { theme: 'sea' };
    tool(ID);
    expect(shown()).toBe('sea');
    storyGlobals = { theme: 'forest' };
    tool(ID);
    expect(toolSelectOf('Theme (fixed by the story: forest)').disabled).toBe(true);
    storyGlobals = {};
    parameters = { themes: { themeOverride: 'forest' } };
    tool(ID);
    expect(toolSelectOf('Theme (fixed by the story: forest)').disabled).toBe(true);
  });
});

describe('Design', () => {
  const panel = (design: unknown): HTMLElement | undefined => {
    parameters = { design };
    const ctx = context();
    const el = registry
      .visiblePanels(ctx)
      .find((p) => p.id === 'storybook/design/panel')
      ?.render(ctx, document.createElement('div'));
    return el instanceof HTMLElement ? el : undefined;
  };

  test('each type is shown its own way, always with a link', () => {
    const el = panel([
      { type: 'figma', url: 'https://www.figma.com/design/a?x=1' },
      { type: 'image', url: '/spec.png', name: 'Spec' },
      { type: 'image', url: '/other.png' },
      { type: 'iframe', url: 'https://example.com/', name: 'Page' },
      { type: 'link', url: 'https://example.com/doc' },
      { type: 'figspec', url: 'https://example.com/nope' },
    ]);
    const shown = [...(el?.querySelectorAll('section') ?? [])].map((section) => {
      const media = section.querySelector('img, iframe');
      const name = media?.getAttribute('alt') ?? media?.getAttribute('title');
      return [media?.tagName, media?.getAttribute('src'), name];
    });
    const embed = `https://www.figma.com/embed?embed_host=soroe&url=${encodeURIComponent('https://www.figma.com/design/a?x=1')}`;
    expect(shown).toEqual([
      ['IFRAME', embed, 'Design'],
      ['IMG', '/spec.png', 'Spec'],
      ['IMG', '/other.png', 'Design'],
      ['IFRAME', 'https://example.com/', 'Page'],
      [undefined, undefined, undefined],
      [undefined, undefined, undefined],
    ]);
    expect(el?.querySelector('iframe')?.hasAttribute('allowfullscreen')).toBe(true);
    expect([...(el?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href'))).toEqual([
      'https://www.figma.com/design/a?x=1',
      '/spec.png',
      '/other.png',
      'https://example.com/',
      'https://example.com/doc',
      'https://example.com/nope',
    ]);
  });

  test('figspec without an accessToken says what it needs', async () => {
    const url = 'https://www.figma.com/design/KeyA/Buttons?node-id=1-2';
    const el = panel({ type: 'figspec', url });
    await waitFor(() => el?.textContent.includes('and an accessToken') === true);
    expect(el?.querySelector('img')).toBeNull();
  });

  test('the same designs keep their node, so an embedded page is not loaded again', () => {
    const one = { type: 'iframe', url: 'https://example.com/1' };
    const first = panel(one);
    expect(panel({ ...one })).toBe(first);
    expect(panel({ ...one, url: 'https://example.com/2' })).not.toBe(first);
  });
});

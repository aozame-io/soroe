/* oxlint-disable max-lines -- main.ts は 1 プロセスで 1 回しか起動できないので、起動を共有する試験は 1 ファイルにまとめる */
/**
 * The addon API inside the real manager UI (happy-dom): the bundled addons (measure, pseudo-states,
 * themes, design) and a test addon are registered before `boot()`, like the generated manager entry
 * does, then driven through the Storybook-shaped API, the toolbar, the panel and pages.
 */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import type { IndexEntry } from '../../src/shared/types';
import type { API } from '../../src/ui/manager/apiTypes';
import { deliver, fakeWindow, flush, pick, setupDom, toolSelectOf } from '../support/dom';
import { SECTION, link } from '../support/sidebar';

setupDom(
  `<div id="app"></div><script type="application/json" id="soroe-config">${JSON.stringify({ title: 'Addons', dev: false, version: '0.0.1', features: { outline: false } })}</script>`,
);

const entry = (title: string, name: string): IndexEntry => ({
  id: `${title.toLowerCase()}--${name.toLowerCase()}`,
  title,
  name,
  exportName: name,
  importPath: `./${title}.stories.ts`,
  type: 'story',
  tags: ['dev'],
});
const ENTRIES = [
  entry('Button', 'Primary'),
  entry('Button', 'Secondary'),
  entry('Card', 'Basic'),
  { ...entry('Card', 'Docs'), type: 'docs' as const },
];

const preview = fakeWindow();
const posts = (type: string): Record<string, unknown>[] =>
  (preview.posted as Record<string, unknown>[]).filter((m) => m['type'] === type);
const fromPreview = (data: Record<string, unknown>): void => {
  deliver(data, preview.win);
};
const $ = (sel: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(sel);
  if (el === null) throw new Error(`not found: ${sel}`);
  return el;
};
const key = (k: string, init: KeyboardEventInit = {}): void => {
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
};

let api: API;
const pageRenders: string[] = [];
const channelSeen: unknown[] = [];

const prepared = (id: string, parameters: Record<string, unknown> = {}) => ({
  type: 'storyPrepared',
  id,
  args: { label: 'Hi' },
  initialArgs: { label: 'Hi' },
  argTypes: { label: { control: 'text' } },
  parameters,
  storyGlobals: {},
});

beforeAll(async () => {
  globalThis.fetch = Object.assign(
    async () => Response.json({ v: 5, entries: Object.fromEntries(ENTRIES.map((e) => [e.id, e])) }),
    { preconnect: () => undefined },
  );
  spyOn(console, 'warn').mockImplementation(() => undefined);
  spyOn(console, 'error').mockImplementation(() => undefined);
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
    configurable: true,
    get: () => preview.win,
  });
  Element.prototype.scrollIntoView = () => undefined;
  history.replaceState(null, '', '/?path=/story/button--primary');

  // What the generated manager entry does: addons first, then the project's manager file, then boot.
  await import('../../src/ui/addons/measure/manager');
  await import('../../src/ui/addons/pseudoStates/manager');
  await import('../../src/ui/addons/themes/manager');
  await import('../../src/ui/addons/design/manager');
  const { addons, h, types, useChannel, useStorybookState } = await import('../../src/manager');
  function AcmePage(): HTMLElement {
    pageRenders.push(useStorybookState().path);
    return h('p', { class: 'acme-page' }, 'Acme page');
  }
  function Extra(): string {
    useChannel({
      'acme/ping': (n: never) => {
        channelSeen.push(n);
      },
    });
    return 'extra';
  }
  addons.register('acme/page', (registered) => {
    api = registered;
    addons.add('acme/page/page', {
      type: types.experimental_PAGE,
      url: '/acme',
      title: 'Acme',
      render: () => AcmePage(),
    });
    addons.add('acme/page/broken', {
      type: types.experimental_PAGE,
      url: '/broken',
      title: 'Broken',
      render: () => {
        throw new Error('page broke');
      },
    });
    addons.add('acme/page/panel', {
      type: types.PANEL,
      title: 'Throws',
      paramKey: 'throws',
      disabled: (p) => p['throws'] === undefined,
      render: () => {
        throw new Error('panel broke');
      },
    });
    addons.add('acme/page/extra', {
      type: types.TOOLEXTRA,
      title: 'Extra',
      render: () => Extra(),
    });
  });
  addons.setConfig({
    sidebar: { showRoots: false },
    toolbar: { zoom: { hidden: true } },
    selectedPanel: 'controls',
  });
  const { boot } = await import('../../src/ui/manager/main');
  await boot();
  await flush();
  fromPreview({ type: 'previewReady', globalTypes: {}, initialGlobals: { theme: 'light' } });
  fromPreview(prepared('button--primary', { notes: 'n' }));
  await flush();
});

describe('addons in the manager', () => {
  test('config: hidden toolbar items, features and sidebar options', () => {
    expect(document.querySelector('.soroe-toolbar [title^="Zoom in"]')).toBeNull();
    expect(document.querySelector('.soroe-toolbar [title^="Apply outlines"]')).toBeNull();
    expect(document.querySelector(SECTION)).toBeNull();
    expect(document.querySelector('.soroe-toolbar [title="Pseudo states"]')).not.toBeNull();
  });

  test('measure: the tool and its M shortcut toggle the global', () => {
    const tool = $('.soroe-toolbar [title="Rulers and measure [M]"]');
    tool.click();
    expect(posts('setGlobals').at(-1)).toMatchObject({ globals: { measureEnabled: true } });
    key('m', { code: 'KeyM' });
    expect(api.getGlobals()['measureEnabled']).toBe(false);
  });

  test('pseudo-states: the menu sets and clears the global', () => {
    const menu = $('.soroe-toolbar details.soroe-menu');
    const box = menu.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (box === null) throw new Error('no checkbox');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    expect(api.getGlobals()['pseudo']).toEqual({ hover: true });
    // the keys are Storybook's (camelCase)
    const boxes = $('.soroe-toolbar details.soroe-menu').querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    const visible = boxes[2];
    if (visible === undefined) throw new Error('no focus-visible checkbox');
    visible.checked = true;
    visible.dispatchEvent(new Event('change', { bubbles: true }));
    expect(api.getGlobals()['pseudo']).toEqual({ hover: true, focusVisible: true });
    visible.checked = false;
    visible.dispatchEvent(new Event('change', { bubbles: true }));
    const again = $('.soroe-toolbar details.soroe-menu input[type="checkbox"]');
    if (again instanceof HTMLInputElement) again.checked = false;
    again.dispatchEvent(new Event('change', { bubbles: true }));
    expect(api.getGlobals()['pseudo']).toBeUndefined();
  });

  test('themes: the picker appears once a decorator announced its themes', () => {
    const announce = (themes: string[]): void =>
      fromPreview({
        type: 'addonEvent',
        event: 'storybook/themes/REGISTER_THEMES',
        args: [{ themes, defaultTheme: 'light' }],
      });
    const button = (label: string): HTMLButtonElement => {
      const el = $(`.soroe-toolbar [aria-label="${label}"]`);
      if (!(el instanceof HTMLButtonElement)) throw new Error('not a button');
      return el;
    };
    expect(() => toolSelectOf('Theme')).toThrow();
    announce(['light', 'dark', 'brand']);
    expect(toolSelectOf('Theme').textContent).toBe('');
    pick(toolSelectOf('Theme'), 'brand');
    expect(api.getGlobals()['theme']).toBe('brand');
    fromPreview(prepared('button--primary', { themes: { themeOverride: 'light' } }));
    expect(toolSelectOf('Theme (fixed by the story: light)').disabled).toBe(true);
    // Only light and dark: one button that switches
    announce(['light', 'dark']);
    expect(button('Light mode, set by this story').disabled).toBe(true);
    fromPreview(prepared('button--primary', {}));
    button('Change components to dark mode').click();
    expect(api.getGlobals()['theme']).toBe('dark');
    button('Change components to light mode').click();
    expect(api.getGlobals()['theme']).toBe('light');
  });

  test('design: the panel shows each design and figspec needs a token', async () => {
    const figspecFetch = Object.assign(
      async () => Response.json({ images: { '1:2': 'https://img.example/frame.svg' } }),
      { preconnect: () => undefined },
    );
    globalThis.fetch = figspecFetch;
    fromPreview(
      prepared('button--primary', {
        design: [
          { type: 'figma', url: 'https://www.figma.com/design/abc/x?node-id=1-2' },
          { type: 'image', url: '/spec.png', name: 'Spec' },
          { type: 'iframe', url: 'https://example.com' },
          { type: 'link', url: 'https://example.com/doc' },
          {
            type: 'figspec',
            url: 'https://www.figma.com/design/abc/x?node-id=1-2',
            accessToken: 't',
          },
          { type: 'figspec', url: 'https://example.com/nope' },
        ],
      }),
    );
    api.setSelectedPanel('storybook/design/panel');
    await flush();
    const panel = $('.soroe-panel-body');
    expect([...panel.querySelectorAll('.soroe-design strong')].map((s) => s.textContent)).toEqual([
      'figma',
      'Spec',
      'iframe',
      'link',
      'figspec',
      'figspec',
    ]);
    expect(panel.querySelector('img[src="https://img.example/frame.svg"]')).not.toBeNull();
    expect(panel.textContent).toContain('figspec needs a Figma URL');
    globalThis.fetch = Object.assign(async () => new Response('{}', { status: 403 }), {
      preconnect: () => undefined,
    });
    fromPreview(
      prepared('button--primary', {
        design: {
          type: 'figspec',
          url: 'https://www.figma.com/design/q/x?node-id=3-4',
          accessToken: 't',
        },
      }),
    );
    await flush();
    expect($('.soroe-panel-body').textContent).toContain('Could not load the frame');
  });

  test('the API reads and changes the story, args and globals', () => {
    expect(api.getCurrentStoryData()?.id).toBe('button--primary');
    expect(api.getData('card--basic')?.title).toBe('Card');
    expect(api.getUrlState()).toMatchObject({ storyId: 'button--primary', viewMode: 'story' });
    expect(api.getQueryParam('path')).toBe('/story/button--primary');
    expect(api.getQueryParam('nope')).toBeUndefined();
    expect(api.getUserGlobals()).toBeDefined();
    expect(api.getStoryGlobals()).toEqual({});
    expect(api.getGlobalTypes()).toEqual({});
    api.updateStoryArgs(api.getCurrentStoryData(), { label: 'Changed' });
    expect(posts('updateArgs').at(-1)).toMatchObject({ args: { label: 'Changed' } });
    api.resetStoryArgs(api.getCurrentStoryData(), ['label']);
    expect(posts('resetArgs').length).toBeGreaterThan(0);
    api.updateGlobals({ theme: 'light' });
    expect(api.getGlobals()['theme']).toBe('light');
  });

  test('channel: emit goes to the preview and listeners; on/off/once/last; core events', () => {
    const channel = api.getChannel();
    const got: unknown[] = [];
    const fn = (n: never): void => {
      got.push(n);
    };
    channel.on('acme/x', fn);
    channel.once('acme/x', (n: never) => {
      got.push(`once ${String(n)}`);
    });
    channel.emit('acme/x', 1);
    channel.off('acme/x', fn);
    channel.emit('acme/x', 2);
    expect(got).toEqual([1, 'once 1']);
    expect(channel.last('acme/x')).toEqual([2]);
    expect(posts('addonEvent').at(-1)).toMatchObject({ event: 'acme/x', args: [2] });
    const off = api.on('acme/y', fn);
    off();
    api.emit('acme/ping', 5);
    expect(channelSeen).toEqual([5]);

    // Sent once when the preview became ready, as Storybook's preview does
    const [ready] = (channel.last('setGlobals') ?? []) as [
      { globals: Record<string, unknown>; globalTypes: unknown }?,
    ];
    expect(ready?.globals['theme']).toBe('light');
    expect(ready?.globalTypes).toEqual({});
    channel.emit('updateGlobals', { globals: { theme: 'dark' } });
    expect(api.getGlobals()['theme']).toBe('dark');
    channel.emit('updateStoryArgs', { storyId: 'button--primary', updatedArgs: { label: 'Yo' } });
    expect(posts('updateArgs').at(-1)).toMatchObject({ args: { label: 'Yo' } });
    channel.emit('resetStoryArgs', { storyId: 'button--primary' });
    const reruns = posts('rerun').length;
    channel.emit('forceReRender');
    channel.emit('forceRemount', { storyId: 'button--primary' });
    expect(posts('rerun').length).toBe(reruns + 2);
    channel.emit('selectStory', { storyId: 'button--secondary' });
    expect(api.getCurrentStoryData()?.id).toBe('button--secondary');
    channel.emit('selectStory', { kind: 'Card', story: 'Basic' });
    expect(api.getCurrentStoryData()?.id).toBe('card--basic');
  });

  test('navigation, addon state, shortcuts, layout and notifications', async () => {
    api.selectStory('Button', 'Primary');
    expect(api.getCurrentStoryData()?.id).toBe('button--primary');
    api.selectStory('button--secondary');
    expect(api.getCurrentStoryData()?.id).toBe('button--secondary');
    api.navigate('/story/button--primary');
    expect(api.getCurrentStoryData()?.id).toBe('button--primary');

    expect(api.getAddonState('acme/state')).toBeUndefined();
    await api.setAddonState('acme/state', 1);
    expect(await api.setAddonState<number>('acme/state', (n) => (n ?? 0) + 1)).toBe(2);

    let hits = 0;
    await api.setAddonShortcut('acme/page', {
      label: 'Hit [H]',
      defaultShortcut: ['shift', 'H'],
      actionName: 'hit',
      action: () => {
        hits += 1;
      },
    });
    key('H', { shiftKey: true, code: 'KeyH' });
    expect(hits).toBe(1);

    const app = $('#app');
    api.togglePanel(false);
    expect(app.classList.contains('no-panel')).toBe(true);
    api.togglePanel();
    api.toggleNav(false);
    expect(app.classList.contains('no-sidebar')).toBe(true);
    api.toggleNav(true);
    api.togglePanelPosition('right');
    expect(app.classList.contains('panel-right')).toBe(true);
    api.togglePanelPosition();
    api.toggleToolbar(false);
    api.toggleToolbar(true);
    api.toggleFullscreen(true);
    api.toggleFullscreen(false);
    api.setSelectedPanel('controls');
    expect(api.getSelectedPanel()).toBe('controls');
    api.addNotification({ id: 'n', content: { headline: 'Saved', subHeadline: 'ok' } });
    api.addNotification({ id: 'n2', content: { headline: 'Plain' } });
    expect($('.soroe-toast').textContent).toContain('Plain');
    api.clearNotification('n');
    api.setOptions({ showToolbar: true });
    api.refresh();
  });

  test('pages: navigate shows the page instead of the canvas, and back', async () => {
    api.navigate('/acme');
    await flush();
    expect($('#app').classList.contains('is-page')).toBe(true);
    expect($('.acme-page').textContent).toBe('Acme page');
    expect(pageRenders.length).toBeGreaterThan(0);
    expect(location.search).toContain('path=/acme');
    $(link('card--basic')).click();
    await flush();
    expect($('#app').classList.contains('is-page')).toBe(false);
  });

  test('failing pages and panels show the error; menus close and refuse when locked', async () => {
    api.navigate('/broken');
    await flush();
    expect($('.soroe-page .soroe-feedback-error').textContent).toContain('page broke');
    api.navigate('/story/button--primary');
    fromPreview(prepared('button--primary', { throws: true }));
    api.setSelectedPanel('acme/page/panel');
    await flush();
    expect($('.soroe-panel-body .soroe-feedback-error').textContent).toContain('panel broke');

    const menu = $('.soroe-toolbar details.soroe-menu');
    if (!(menu instanceof HTMLDetailsElement)) throw new Error('not details');
    menu.open = true;
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(menu.open).toBe(false);
    // Fixed by the story: the menu does not open.
    fromPreview({ ...prepared('button--primary'), storyGlobals: { pseudo: { hover: true } } });
    const locked = $('.soroe-toolbar details.soroe-menu summary');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    locked.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    menu.remove();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  });
});

/** The bar above the canvas drawn alone: which tools are there, how they look, what hides them. */
import { afterEach, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import type { App } from '../../../src/client/manager/app';
// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as Registry from '../../../src/client/manager/registry';
import type { state as State } from '../../../src/client/manager/state';
import type { Toolbar as ToolbarType } from '../../../src/client/manager/toolbar/toolbar';
import { setupDom } from '../../dom';
import { entry, managerConfigScript } from '../../managerBoot';
import { all, clear, draw, named, one } from '../../stage';

setupDom(managerConfigScript());

let state: typeof State;
let registry: typeof Registry;
let Toolbar: typeof ToolbarType;
const globals: unknown[] = [];
const app = {
  context: () => ({ parameters: {}, viewMode: state.viewMode }),
  setGlobals: (patch: unknown) => globals.push(patch),
} as unknown as App;
const bar = (): void => draw(Toolbar, { app });
/** The names of the tools, without their shortcuts. */
const names = (): string[] =>
  all('button').map((el) => (el.getAttribute('aria-label') ?? '').replace(/ \[.*/u, ''));
const starting = (name: string): HTMLElement => one(`[aria-label^="${name}"]`);

beforeAll(async () => {
  ({ state } = await import('../../../src/client/manager/state'));
  registry = await import('../../../src/client/manager/registry');
  ({ Toolbar } = await import('../../../src/client/manager/toolbar/toolbar'));
});
beforeEach(() => {
  const story = entry('Button', 'One');
  state.index = { v: 5, entries: { [story.id]: story } };
  state.selectedId = story.id;
  state.viewMode = 'story';
  state.renderMs = 12;
  state.globalTypes = {};
  state.sidebarOpen = true;
  state.fullscreen = false;
  state.panelPosition = 'bottom';
});
afterEach(() => {
  clear();
  registry.setConfig({ toolbar: { renderTime: {} } });
  globals.length = 0;
});

const ALWAYS = ['Remount component', 'Go full screen', 'Open canvas in new tab', 'Copy link'];

const NO_PANEL = 'Toggle addons panel';

test('a docs page has the same tools; the panel is disabled', () => {
  bar();
  expect(names()).toEqual(['Toggle sidebar', ...ALWAYS, 'Open in editor', 'Toggle addons panel']);
  // The render time is there only when the project asks for it
  expect(all('[title^="Render time"]')).toEqual([]);
  registry.setConfig({ toolbar: { renderTime: { hidden: false } } });
  bar();
  expect(one('[title="Render time"]').textContent).toBe('12 ms');
  state.viewMode = 'docs';
  bar();
  expect(names()).toEqual(['Toggle sidebar', ...ALWAYS, 'Open in editor', NO_PANEL]);
  expect(starting(NO_PANEL).hasAttribute('disabled')).toBe(true);
  expect(one('[title="Render time of the whole page"]').textContent).toBe('12 ms');
  state.renderMs = undefined; // still being drawn
  bar();
  expect(all('[title^="Render time"]')).toEqual([]);
  state.selectedId = undefined; // nothing to open
  bar();
  expect(names()).toEqual(['Toggle sidebar', ...ALWAYS, NO_PANEL]);
});

test('a docs page brings its render time; one that was left does not', async () => {
  const { handlePreviewMessage } = await import('../../../src/client/manager/messages');
  const docs = { ...entry('Button', 'Docs'), type: 'docs' as const };
  state.selectedId = docs.id;
  state.viewMode = 'docs';
  const rendered = (id: string, ms: number): void => {
    const shown = { ...app, renderToolbar: bar };
    handlePreviewMessage(shown, { type: 'docsRendered', id, ms }, () => undefined);
  };
  registry.setConfig({ toolbar: { renderTime: { hidden: false } } });
  rendered(docs.id, 34);
  expect(one('[title="Render time of the whole page"]').textContent).toBe('34 ms');
  rendered('other--docs', 56);
  expect(state.renderMs).toBe(34);
});

test('the config hides each tool by its id', () => {
  const ids = {
    sidebar: 'Toggle sidebar',
    remount: 'Remount component',
    fullscreen: 'Go full screen',
    eject: 'Open canvas in new tab',
    copy: 'Copy link',
    'open-in-editor': 'Open in editor',
    addons: 'Toggle addons panel',
  };
  for (const [id, name] of Object.entries(ids)) {
    registry.setConfig({ toolbar: { [id]: { hidden: true } } });
    bar();
    expect(names()).toEqual(Object.values(ids).filter((other) => other !== name));
    registry.setConfig({ toolbar: { [id]: { hidden: false } } });
  }
});

test('the sidebar button is pressed only while the sidebar can be seen', () => {
  const pressed = (): (string | null)[] =>
    ['Toggle sidebar', 'Go full screen'].map((name) => starting(name).getAttribute('aria-pressed'));
  bar();
  expect(pressed()).toEqual(['true', 'false']);
  state.fullscreen = true;
  bar();
  expect(pressed()).toEqual(['false', 'true']);
  state.fullscreen = false;
  state.sidebarOpen = false;
  bar();
  expect(pressed()).toEqual(['false', 'false']);
});

test('the panel button shows the side that the panel is on', () => {
  const drawing = (): string => starting('Toggle addons panel').innerHTML;
  bar();
  const below = drawing();
  state.panelPosition = 'right';
  bar();
  expect(drawing()).not.toBe(below);
});

test('a global with a toolbar is a choice, one without is not shown', () => {
  state.globalTypes = {
    theme: { description: 'The colors', toolbar: { items: ['light', { value: 1, title: 'One' }] } },
    hidden: { description: 'Only for decorators' },
  };
  bar();
  expect(all('[data-tool]').map((el) => el.dataset['tool'])).toEqual(['theme']);
  expect(named('theme').title).toBe('The colors');
  named('theme').click();
  document.querySelector<HTMLElement>('[role="option"]:last-child')?.click();
  expect(globals).toEqual([{ theme: 1 }]);
});

test('a global for the language, and one with many themes, are icons that open the list', () => {
  state.globalTypes = {
    locale: { toolbar: { title: 'Locale', items: ['en', 'ja'] } },
    theme: { toolbar: { items: ['light', 'dark', 'brand'] } },
    density: { toolbar: { items: ['cosy', 'compact'] } },
  };
  state.globals = { locale: 'ja' };
  bar();
  expect(all('[data-tool]').map((el) => el.textContent)).toEqual(['', '', 'density']);
  expect(named('Locale: ja').title).toBe('Locale: ja');
});

test('beside a switch for the theme, the background is in the box of more tools', () => {
  registry.addTool({ id: 'storybook/background', render: () => document.createTextNode('bg') });
  const place = (): boolean =>
    one('[data-slot="storybook/background"]').closest('[role="group"]') !== null;
  bar();
  expect(place()).toBe(false);
  state.globalTypes = { theme: { toolbar: { items: ['light', 'dark'] } } };
  bar();
  expect(place()).toBe(true);
});

test('a tool that throws is left out, and said in the console', () => {
  registry.addTool({ id: 'mine', render: () => document.createTextNode('mine') });
  registry.addTool({
    id: 'broken',
    render: () => {
      throw new Error('no');
    },
  });
  const log = spyOn(console, 'error').mockImplementation(() => undefined);
  bar();
  expect(log.mock.calls.map(([text]): unknown => text)).toEqual([
    '[soroe] tool "broken" failed to render',
  ]);
  log.mockRestore();
  expect(all('span').some((el) => el.textContent === 'mine')).toBe(true);
  expect(names()).toContain('Copy link');
});

test('a line stands before the first tool of another kind, wherever the addons were registered', () => {
  registry.addTool({ id: 'storybook/outline', render: () => document.createTextNode('outline') });
  registry.addTool({ id: 'storybook/viewport', render: () => document.createTextNode('viewport') });
  registry.addTool({ id: 'storybook/dark-mode', render: () => document.createTextNode('dark') });
  bar();
  const slots = all('[data-slot]').map((el) => el.dataset['slot']);
  const at = (id: string): number => slots.indexOf(id);
  expect(at('storybook/viewport')).toBeLessThan(at('storybook/dark-mode'));
  expect(at('storybook/dark-mode')).toBeLessThan(at('storybook/outline'));
  const line = (id: string): boolean =>
    one(`[data-slot="${id}"]`).firstElementChild?.childNodes.length === 0;
  expect(line('storybook/dark-mode')).toBe(false);
  expect(line('storybook/outline')).toBe(true);
});

/* oxlint-disable max-lines -- main.ts は読み込んだ時点で画面を組み立てて document に結び付くので、1 プロセスで 1 回しか起動できない。起動を共有する試験は 1 ファイルにまとめる */
/**
 * The manager UI end to end, in happy-dom: `main.ts` boots against a fake index, a fake preview
 * window and a fake dev-server socket, and the test clicks through the sidebar, toolbar and panel.
 */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import type { IndexEntry } from '../../src/shared/types';
import {
  deliver,
  fakeWindow,
  flush,
  openList,
  pick,
  setupDom,
  toolSelectOf,
  urlOf,
} from '../support/dom';
import { range } from '../support/range';

const REFS = [
  { id: 'design', title: 'Design', url: 'https://design.example', expanded: true },
  { id: 'broken', title: 'Broken', url: 'https://broken.example', expanded: false },
  { title: 'no id' },
];
setupDom(
  `<div id="app"></div><script type="application/json" id="soroe-config">${JSON.stringify({ title: 'My Catalog', dev: true, version: '0.0.1', refs: REFS })}</script>`,
);

const entry = (title: string, name: string, more: Partial<IndexEntry> = {}): IndexEntry => {
  const id = `${title.toLowerCase().replaceAll('/', '-')}--${name.toLowerCase()}`;
  return {
    id,
    title,
    name,
    exportName: name,
    importPath: `./${title}.stories.ts`,
    type: 'story',
    ...more,
    // the index gives every story the default tags (`dev` keeps it in the sidebar)
    tags: ['dev', ...(more.tags ?? [])],
  };
};

const ENTRIES = [
  entry('Components/Button', 'Docs', { type: 'docs' }),
  entry('Components/Button', 'Primary', { tags: ['autodocs'] }),
  entry('Components/Button', 'Secondary'),
  entry('Components/Badge', 'Success', { tags: ['status'] }),
  entry('Intro', 'Welcome', { type: 'docs' }),
];
const indexOf = (entries: IndexEntry[]) => ({
  v: 5,
  entries: Object.fromEntries(entries.map((e) => [e.id, e])),
});

/** Another catalog composed in through `refs` (a Storybook 7+ index). */
const REF_INDEX = {
  v: 5,
  entries: {
    'card--basic': { id: 'card--basic', title: 'Card', name: 'Basic', type: 'story', tags: [] },
    'card--docs': { id: 'card--docs', title: 'Card', name: 'Docs', type: 'docs' },
    broken: { id: 'broken' },
  },
};
let localIndex: unknown = indexOf(ENTRIES);
const routedFetch = Object.assign(
  async (input: string | URL | Request): Promise<Response> => {
    const url = urlOf(input);
    if (url === 'https://design.example/index.json') return Response.json(REF_INDEX);
    if (url === 'https://broken.example/index.json') throw new TypeError('network down');
    if (url.startsWith('https://broken.example/')) return new Response('', { status: 404 });
    return Response.json(localIndex);
  },
  { preconnect: () => undefined },
);

const preview = fakeWindow();
type Socket = { listeners: Map<string, (ev: { data: unknown }) => void>; url: string };
const sockets: Socket[] = [];
const opened: string[] = [];
const copied: string[] = [];

function $(sel: string): HTMLElement;
function $<K extends keyof HTMLElementTagNameMap>(sel: string, tag: K): HTMLElementTagNameMap[K];
function $(sel: string, tag?: string): Element {
  const el = document.querySelector(sel);
  if (el === null) throw new Error(`not found: ${sel}`);
  if (tag !== undefined && el.tagName.toLowerCase() !== tag)
    throw new Error(`${sel} is not <${tag}>`);
  return el;
}
/** The n-th `<input>` of a control row. */
function inputOf(row: HTMLElement, n = 0): HTMLInputElement {
  const el = row.querySelectorAll('input')[n];
  if (el === undefined) throw new Error(`no input ${String(n)}`);
  return el;
}
const $$ = (sel: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(sel)];
const lastPost = (): Record<string, unknown> =>
  (preview.posted.at(-1) ?? {}) as Record<string, unknown>;
const postsOf = (type: string): Record<string, unknown>[] =>
  (preview.posted as Record<string, unknown>[]).filter((m) => m['type'] === type);
const fromPreview = (data: Record<string, unknown>): void => deliver(data, preview.win);
const tool = (title: string): HTMLElement => $(`.soroe-toolbar [title^="${title}"]`);
const tab = (label: string): HTMLElement => {
  const found = $$('.soroe-tabs-tab').find((t) => t.textContent.startsWith(label));
  if (found === undefined) throw new Error(`no tab ${label}`);
  return found;
};
const change = (el: Element, type = 'change'): void => {
  el.dispatchEvent(new Event(type, { bubbles: true }));
};
const key = (
  k: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body,
): void => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
};
const row = (name: string): HTMLElement => {
  const found = $$('.soroe-controls tbody tr').find(
    (tr) => tr.querySelector('.soroe-col-name span')?.textContent === name,
  );
  if (found === undefined) throw new Error(`no row ${name}`);
  return found;
};

const ARG_TYPES = {
  flag: { control: 'boolean', type: { name: 'boolean', required: true } },
  count: { control: { type: 'number', min: 0, max: 9 }, table: { category: 'Numbers' } },
  size: { control: { type: 'range', min: 0, max: 10 }, table: { category: 'Numbers' } },
  color: { control: { type: 'color', presetColors: ['#ff0000'] } },
  date: { control: 'date' },
  kind: { control: 'select', options: ['a', 'b'] },
  many: { control: 'multi-select', options: ['x', 'y'] },
  radio: { control: { type: 'inline-radio', labels: { r1: 'Radio 1' } }, options: ['r1', 'r2'] },
  checks: { control: 'check', options: ['c1', 'c2'] },
  data: { control: 'object' },
  label: { control: 'text', description: 'The label', table: { type: { summary: 'string' } } },
  note: { control: 'text' },
  onClick: { action: 'clicked' },
  onHover: { action: true },
  upload: {
    control: { type: 'file', accept: '.png' },
    table: { category: 'Numbers', subcategory: 'Files' },
  },
  locked: { control: 'text', table: { readonly: true } },
  odd: { control: { type: 'not-a-control' } },
  plain: { control: false, type: 'string' },
  hidden: { table: { disable: true } },
  dependent: { control: 'text', if: { arg: 'flag' } },
};
const ARGS = {
  flag: true,
  count: 1,
  size: 5,
  color: '#00ff00',
  date: 0,
  kind: 'a',
  many: ['x'],
  radio: 'r1',
  checks: ['c1'],
  data: { a: 1 },
  label: 'Hi',
  note: 'line1\nline2',
  dependent: 'shown',
};

beforeAll(async () => {
  localStorage.setItem('soroe:panelTab', '{broken json');
  localStorage.setItem('soroe:panelH', '"240px"');
  localStorage.setItem('soroe:panelW', '"300px"');
  localStorage.setItem('soroe:expanded', '["Components"]');
  globalThis.fetch = routedFetch;
  spyOn(console, 'warn').mockImplementation(() => undefined);
  // happy-dom never loads iframe pages and logs each attempt; the tests stand in for the preview.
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
  Element.prototype.setPointerCapture = () => undefined;
  Object.assign(globalThis, {
    WebSocket: class {
      readonly listeners = new Map<string, (ev: { data: unknown }) => void>();
      readonly url: string;
      constructor(url: string) {
        this.url = url;
        sockets.push(this);
      }

      addEventListener(type: string, fn: (ev: { data: unknown }) => void): void {
        this.listeners.set(type, fn);
      }
    },
    open: (url: string) => {
      opened.push(url);
      return null;
    },
  });
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        if (text === 'fail') throw new Error('denied');
        copied.push(text);
      },
    },
  });
  history.replaceState(
    null,
    '',
    '/?path=/story/components-button--secondary&globals=outline:!true;brand.dense:!true',
  );
  // the generated manager entry imports the addons, then calls boot()
  const { boot } = await import('../../src/ui/manager/main');
  await boot();
  await flush();
});

describe('manager', () => {
  test('boots: sidebar from the index, selection from the URL, dev socket', () => {
    expect(document.title).toBe('Button › Secondary · My Catalog');
    expect($('.soroe-logo').textContent).toContain('My Catalog');
    // "Intro" holds only a docs page, so it is that page (Storybook's hoisting)
    expect($$('.soroe-leaf').map((a) => a.textContent)).toEqual([
      'Intro',
      'Docs',
      'Primary',
      'Secondary',
    ]);
    expect($('.soroe-leaf.is-selected').dataset['id']).toBe('components-button--secondary');
    expect($('main').style.getPropertyValue('--panel-h')).toBe('240px');
    expect(sockets[0]?.url).toBe('ws://localhost:6006/__soroe/ws');
    // Nothing else is sent before the preview says it is ready.
    expect(preview.posted).toEqual([
      { soroe: true, type: 'setColorMode', mode: 'light', shade: 'off-white' },
      { soroe: true, type: 'setA11y', enabled: false },
    ]);
  });

  test('previewReady → globals, toolbar pickers, and the selected story is requested', () => {
    fromPreview({
      type: 'previewReady',
      globalTypes: {
        theme: {
          description: 'Theme',
          toolbar: { title: 'Theme', items: ['light', { value: 'dark', title: 'Dark' }] },
        },
        locale: { toolbar: { items: ['en'] } },
        silent: { defaultValue: 1 },
      },
      initialGlobals: { theme: 'light', brand: { name: 'acme', dense: false } },
    });
    // A new preview is told again.
    expect(postsOf('setA11y')).toHaveLength(2);
    expect(lastPost()).toMatchObject({
      type: 'selectStory',
      id: 'components-button--secondary',
      viewMode: 'story',
      // the URL has only the changed key of `brand`
      globals: { theme: 'light', outline: true, brand: { name: 'acme', dense: true } },
    });
    // Light and dark only: one button that switches
    tool('Change components to dark mode').click();
    expect(tool('Change components to light mode').hasAttribute('disabled')).toBe(false);
    expect(lastPost()).toMatchObject({ type: 'setGlobals', globals: { theme: 'dark' } });
    expect(decodeURIComponent(location.search)).toContain(
      'globals=theme:dark;brand.dense:!true;outline:!true',
    );
    expect(toolSelectOf('locale')).toBeDefined();
  });

  test('storiesUpdated (hot-updated stories) selects the story again', () => {
    const before = postsOf('selectStory').length;
    fromPreview({ type: 'storiesUpdated' });
    expect(postsOf('selectStory')).toHaveLength(before + 1);
  });

  test('messages from other windows are ignored', () => {
    const before = preview.posted.length;
    deliver({ type: 'navigate', id: 'intro--welcome' }, null);
    expect(preview.posted.length).toBe(before);
    expect(document.title).toContain('Secondary');
  });

  test('storyPrepared fills the Controls panel with every control type', () => {
    fromPreview({
      type: 'storyPrepared',
      id: 'other--story',
      args: {},
      initialArgs: {},
      argTypes: {},
      parameters: {},
      storyGlobals: {},
    });
    // Another story's: whether this one has args is not known yet
    expect($('.soroe-panel-body').textContent).toBe('Loading…');
    fromPreview({
      type: 'storyPrepared',
      id: 'components-button--secondary',
      args: { ...ARGS, label: 'Changed' },
      initialArgs: ARGS,
      argTypes: ARG_TYPES,
      parameters: {
        backgrounds: { options: { brand: { name: 'Brand', value: '#123456' }, bad: { x: 1 } } },
        controls: { expanded: true },
      },
      storyGlobals: {},
      source: { code: '<Button />', language: 'tsx' },
    });
    // `table.subcategory` is a second heading inside its category
    const sections = [...document.querySelectorAll('.soroe-category')].map((el) => el.textContent);
    expect(sections).toContain('Numbers');
    expect(sections).toContain('Files');
    const upload = row('upload').querySelector('input') as HTMLInputElement;
    expect([upload.type, upload.accept, upload.multiple]).toEqual(['file', '.png', true]);
    // `table.readonly` shows the control and keeps it from changing
    expect((row('locked').querySelector('button') as HTMLButtonElement).disabled).toBe(true);
    expect((row('label').querySelector('input') as HTMLInputElement).disabled).toBe(false);
    // A control type Soroe doesn't know must not take the whole panel down
    expect((row('odd').querySelector('input') as HTMLInputElement).type).toBe('text');
    expect(row('flag').querySelector('.soroe-required')).not.toBeNull();
    expect(row('label').classList.contains('is-changed')).toBe(true);
    expect(row('label').querySelector('.soroe-type')?.textContent).toBe('string');
    expect(row('kind').querySelector('.soroe-type')?.textContent).toBe('"a" | "b"');
    expect(row('plain').textContent).toContain('string-—');
    expect(row('onClick').textContent).toContain('action → clicked');
    expect(row('onHover').textContent).toContain('action → onHover');
    expect(row('radio').textContent).toContain('Radio 1');
    expect($$('.soroe-controls tbody tr').some((tr) => tr.textContent.includes('hidden'))).toBe(
      false,
    );
    // As in Storybook, the count is the rows with a control: not the hidden one, the two actions
    // (onClick, onHover) and `plain`, which has none
    expect($('.soroe-tabs-tab').textContent).toBe(
      `Controls${String(Object.keys(ARG_TYPES).length - 4)}`,
    );
  });

  test('editing controls posts updateArgs', () => {
    const updates = (): unknown => postsOf('updateArgs').at(-1)?.['args'];

    const flag = row('flag').querySelector('input') as HTMLInputElement;
    flag.checked = false;
    change(flag);
    expect(updates()).toEqual({ flag: false });

    const count = row('count').querySelector('input') as HTMLInputElement;
    count.value = '3';
    change(count, 'input');
    expect(updates()).toEqual({ count: 3 });
    count.value = '';
    change(count, 'input');
    expect(updates()).toEqual({ count: undefined });

    const size = row('size').querySelector('input') as HTMLInputElement;
    size.value = '7';
    change(size, 'input');
    expect(row('size').querySelector('output')?.textContent).toBe('7');

    const picker = inputOf(row('color'), 0);
    const field = inputOf(row('color'), 1);
    picker.value = '#0000ff';
    change(picker, 'input');
    expect(updates()).toEqual({ color: '#0000ff' });
    field.value = 'red';
    change(field, 'input');
    expect(updates()).toEqual({ color: 'red' });
    (row('color').querySelector('[role="radio"]') as HTMLElement).click();
    expect(updates()).toEqual({ color: '#ff0000' });

    const date = row('date').querySelector('input') as HTMLInputElement;
    // The day and the time, in the user's time zone (bun test runs in UTC)
    expect(date.type).toBe('datetime-local');
    expect(date.value).toBe('1970-01-01T00:00');
    date.value = '2026-01-02T03:04';
    change(date);
    expect(updates()).toEqual({ date: new Date(2026, 0, 2, 3, 4).getTime() });
    // An emptied field is no date at all, not "Invalid Date"
    date.value = '';
    change(date);
    expect(updates()).toEqual({ date: undefined });

    // The file control gives the picked files as object URLs, and nothing once the choice is cleared
    const upload = row('upload').querySelector('input') as HTMLInputElement;
    Object.defineProperty(upload, 'files', {
      configurable: true,
      value: [new File(['a'], 'a.png'), new File(['b'], 'b.png')],
    });
    change(upload);
    const picked = (updates() as { upload: string[] }).upload;
    expect(picked.map((url) => url.slice(0, 5))).toEqual(['blob:', 'blob:']);
    Object.defineProperty(upload, 'files', { configurable: true, value: [] });
    change(upload);
    expect(updates()).toEqual({ upload: undefined });

    const kind = row('kind').querySelector('select') as HTMLSelectElement;
    kind.value = '1';
    change(kind);
    expect(updates()).toEqual({ kind: 'b' });
    const many = row('many').querySelector('select') as HTMLSelectElement;
    [...many.options].forEach((o) => {
      o.selected = true;
    });
    change(many);
    expect(updates()).toEqual({ many: ['x', 'y'] });

    const r2 = inputOf(row('radio'), 1);
    r2.checked = true;
    change(r2);
    expect(updates()).toEqual({ radio: 'r2' });
    const c1 = inputOf(row('checks'), 0);
    const c2 = inputOf(row('checks'), 1);
    c2.checked = true;
    change(c2);
    expect(updates()).toEqual({ checks: ['c1', 'c2'] });
    c1.checked = false;
    change(c1);
    // The focus is still in the table, so its inputs stayed: they know about the edit before
    expect(updates()).toEqual({ checks: ['c2'] });

    // An object opens as a tree: the JSON text is behind its button
    row('data').querySelector<HTMLElement>('button[aria-pressed]')?.click();
    const data = row('data').querySelector('textarea') as HTMLTextAreaElement;
    data.value = '{"b":2}';
    change(data);
    expect(updates()).toEqual({ data: { b: 2 } });
    data.value = '{oops';
    change(data);
    expect(data.classList.contains('soroe-field-is-invalid')).toBe(true);
    data.value = ' ';
    change(data);
    expect(updates()).toEqual({ data: undefined });

    const label = row('label').querySelector('input') as HTMLInputElement;
    label.value = 'Typed';
    change(label, 'input');
    expect(updates()).toEqual({ label: 'Typed' });
    expect(row('note').querySelector('textarea')).not.toBeNull();
  });

  test('while typing, rows only update their "changed" marker', () => {
    const label = row('label').querySelector('input') as HTMLInputElement;
    label.focus();
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: { ...ARGS, label: 'Hi' },
      source: { code: '<Button label="Hi" />', language: 'tsx' },
    });
    expect(row('label').querySelector('input')).toBe(label);
    expect(row('label').classList.contains('is-changed')).toBe(false);
    // The reset button is always there (CSS shows it on changed rows), so it works mid-typing.
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: { ...ARGS, label: 'Typed' },
    });
    expect(row('label').querySelector('input')).toBe(label);
    expect(row('label').classList.contains('is-changed')).toBe(true);
    (row('label').querySelector('.soroe-col-reset button') as HTMLElement).click();
    expect(lastPost()).toMatchObject({ type: 'resetArgs', keys: ['label'] });
    label.blur();
    fromPreview({ type: 'argsUpdated', id: 'someone--else', args: {} });
  });

  test('reset buttons', () => {
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: { ...ARGS, label: 'Changed' },
    });
    (row('label').querySelector('.soroe-col-reset button') as HTMLElement).click();
    expect(lastPost()).toMatchObject({ type: 'resetArgs', keys: ['label'] });
    $('thead .soroe-button-icon-btn').click();
    expect(lastPost()).toEqual({ soroe: true, type: 'resetArgs' });
    // An `if` that is no longer met hides its row.
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: { ...ARGS, flag: false },
    });
    expect(() => row('dependent')).toThrow();
    expect(location.search).toContain('args=');
  });

  /** The story the sidebar has selected: the preview speaks about that one. */
  const onScreen = (): string => $('.soroe-leaf.is-selected').dataset['id'] ?? '';

  test('Actions tab collapses repeated calls and can be cleared', () => {
    tab('Actions').click();
    expect($('.soroe-panel-body').textContent).toContain('No actions yet');
    const action = (args: unknown[]): void => {
      fromPreview({ type: 'action', id: onScreen(), name: 'onClick', args, time: 1000 });
    };
    const badge = (): string | undefined =>
      tab('Actions').querySelector('.soroe-badge')?.textContent;
    // The story that was shown before may still be running (a play function): not this story's
    fromPreview({
      type: 'action',
      id: 'components-button--primary',
      name: 'onLate',
      args: [],
      time: 1,
    });
    fromPreview({
      type: 'playStatus',
      id: 'components-button--primary',
      status: 'failed',
      steps: [],
    });
    expect($('.soroe-panel-body').textContent).toContain('No actions yet');
    action([{ __event: 'click', target: 'button' }]);
    expect($('.soroe-panel-header').textContent).toContain('1 call');
    expect($('.soroe-panel-header').textContent).not.toContain('1 calls');
    expect(badge()).toBe('1');
    // The same call again stays one row, and the tab still counts it
    action([{ __event: 'click', target: 'button' }]);
    expect($$('.soroe-panel-list > li')).toHaveLength(1);
    expect(badge()).toBe('2');
    action([
      { __event: 'focus' },
      { __element: 'Icon' },
      undefined,
      { __fn: 'f' },
      'x'.repeat(300),
    ]);
    action([1]);
    const items = $$('.soroe-panel-list > li');
    expect(items).toHaveLength(3);
    expect(items[2]?.textContent).toContain('onClick: clickEvent {"target":"button"}');
    expect(items[2]?.textContent).toContain('×2');
    expect(items[1]?.textContent).toContain('focusEvent, <Icon />, undefined, {"__fn":"f"}, "xxx');
    expect(items[1]?.textContent).toContain('…');
    expect($('.soroe-panel-header').textContent).toContain('4 calls');
    expect(badge()).toBe('4');
    range(0, 55).forEach((i) => {
      action([i]);
    });
    expect($$('.soroe-panel-list > li')).toHaveLength(50);
    $('.soroe-panel-header .soroe-button-btn').click();
    expect($('.soroe-panel-body').textContent).toContain('No actions yet');
    expect(badge()).toBeUndefined();
  });

  test('Interactions tab shows play steps and errors', () => {
    tab('Interactions').click();
    expect($('.soroe-panel-body').textContent).toContain('has no play function');
    fromPreview({
      type: 'playStatus',
      id: onScreen(),
      status: 'failed',
      steps: [
        { label: 'click', status: 'passed', ms: 3 },
        { label: 'check', status: 'failed', error: 'expected 1' },
      ],
      error: 'expected 1',
    });
    expect($('.soroe-play-status').textContent).toBe('Fail');
    expect($$('.soroe-play li').map((li) => li.textContent)).toEqual([
      'click 3 ms',
      'checkexpected 1',
    ]);
    expect($$('.soroe-play > .soroe-feedback-error')).toHaveLength(0);
    fromPreview({
      type: 'playStatus',
      id: onScreen(),
      status: 'failed',
      steps: [],
      error: 'outside a step',
    });
    expect($('.soroe-play > .soroe-feedback-error').textContent).toBe('outside a step');
    expect(
      tab('Interactions').querySelector('.soroe-badge-dot.soroe-badge-is-danger'),
    ).not.toBeNull();
    $('.soroe-play-head > .soroe-button-btn:not(.soroe-play-controls .soroe-button-btn)').click();
    expect(lastPost()).toMatchObject({ type: 'rerun' });
    // The step debugger: paused in the middle, every control and every step can be used.
    fromPreview({
      type: 'playStatus',
      id: onScreen(),
      status: 'paused',
      steps: [
        { label: 'click', status: 'passed', ms: 1 },
        { label: 'nested', status: 'pending', depth: 1 },
      ],
    });
    ['Go to start', 'Go back', 'Go forward', 'Go to end'].forEach((label) => {
      const button = $(`.soroe-play-controls .soroe-button-icon-btn[title="${label}"]`, 'button');
      expect(button.disabled).toBe(false);
      button.click();
    });
    expect(postsOf('playControl').map((m) => m['action'])).toEqual([
      'start',
      'back',
      'next',
      'end',
    ]);
    $$('.soroe-play li')[1]?.click();
    expect(lastPost()).toMatchObject({ type: 'playControl', action: 'goto', index: 1 });
    expect($$('.soroe-play li')[1]?.style.paddingLeft).toBe('calc(var(--soroe-space-l) + 16px)');
    // While it runs, steps cannot be jumped to.
    fromPreview({
      type: 'playStatus',
      id: onScreen(),
      status: 'running',
      steps: [{ label: 'a', status: 'pending' }],
    });
    expect($('.soroe-play li').title).toBe('');
  });

  test('Accessibility tab: turns checks on, sorts by impact, modes', () => {
    tab('Accessibility').click();
    expect(lastPost()).toMatchObject({ type: 'setA11y', enabled: true });
    expect($('.soroe-panel-body').textContent).toContain('Checking with axe-core');
    const v = (id: string, impact: string) => ({
      id,
      impact,
      help: `help ${id}`,
      helpUrl: `https://dequeuniversity.com/${id}`,
      nodes: [{ target: '#x', html: '<img>' }],
    });
    fromPreview({
      type: 'a11yResults',
      id: 'another--story',
      mode: 'todo',
      violations: [],
      passes: [],
      incomplete: [],
    });
    expect($('.soroe-panel-body').textContent).toContain('Checking with axe-core');
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'error',
      violations: [v('minor-one', 'minor'), v('odd', 'unknown'), v('crit', 'critical')],
      passes: [],
      incomplete: [],
    });
    expect($$('.soroe-a11y-head .soroe-badge').map((s) => s.textContent)).toEqual([
      'critical',
      'minor',
      'unknown',
    ]);
    expect($('.soroe-panel-header .soroe-feedback-muted').textContent).toBe(
      '3 violations (fails soroe test)',
    );
    $('.soroe-panel-header .soroe-button-btn').click();
    expect(lastPost()).toMatchObject({ type: 'rerun' });
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'todo',
      violations: [v('one', 'serious')],
      passes: [],
      incomplete: [],
    });
    expect($('.soroe-panel-header .soroe-feedback-muted').textContent).toBe('1 violation');
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'todo',
      violations: [],
      passes: [],
      incomplete: [],
    });
    expect($('.soroe-panel-header .soroe-feedback-muted').textContent).toBe('No violations found.');
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'off',
      violations: [],
      passes: [],
      incomplete: [],
    });
    expect($('.soroe-panel-body').textContent).toContain('checks are off');
  });

  test('parameters.controls / actions .disable hide those tabs', () => {
    const tabs = (): string[] => $$('.soroe-tabs-tab').map((t) => t.textContent);
    const prepared = (parameters: Record<string, unknown>): void => {
      fromPreview({
        type: 'storyPrepared',
        id: 'components-button--secondary',
        args: ARGS,
        initialArgs: ARGS,
        argTypes: ARG_TYPES,
        parameters,
        storyGlobals: {},
      });
    };
    prepared({ controls: { disable: true }, actions: { disable: true } });
    expect(tabs().some((t) => t.startsWith('Controls') || t.startsWith('Actions'))).toBe(false);
    prepared({});
    expect(tabs().some((t) => t.startsWith('Controls'))).toBe(true);
  });

  test('parameters.docs.codePanel: false hides the Code tab', () => {
    const shown = (docs?: Record<string, unknown>): boolean => {
      fromPreview({
        type: 'storyPrepared',
        id: 'components-button--secondary',
        args: ARGS,
        initialArgs: ARGS,
        argTypes: ARG_TYPES,
        parameters: docs === undefined ? {} : { docs },
        storyGlobals: {},
      });
      return $$('.soroe-tabs-tab').some((t) => t.textContent === 'Code');
    };
    expect(shown({ codePanel: false })).toBe(false);
    expect(shown({ codePanel: true })).toBe(true);
    expect(shown()).toBe(true);
  });

  test('Code tab shows and copies the source', async () => {
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: ARGS,
      source: { code: '<Button label="Hi" />', language: 'tsx' },
    });
    tab('Code').click();
    expect($('.soroe-code code').textContent).toBe('<Button label="Hi" />');
    $('.soroe-code .soroe-button-btn').click();
    await flush();
    expect(copied).toEqual(['<Button label="Hi" />']);
    expect($('.soroe-toast').textContent).toBe('Copied');
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: ARGS,
      source: { code: '', language: 'tsx' },
    });
    expect($('.soroe-panel-body').textContent).toBe('No source available.');
    $('.soroe-panel-body').scrollTop = 100;
    tab('Controls').click();
    expect($('.soroe-panel-body').scrollTop).toBe(0); // another panel starts at its top
  });

  test('the canvas has the color of the UI until something is drawn', async () => {
    const { setCanvasLoading } = await import('../../src/ui/manager/ui');
    const loading = (): boolean => $('#storybook-preview-iframe').classList.contains('is-loading');
    const id = 'components-button--secondary';
    [
      { type: 'storyRendered', id, ms: 12 },
      { type: 'storyError', id, message: 'kaboom' },
      { type: 'docsRendered', id: 'components-button--docs', ms: 34 },
    ].forEach((drawn) => {
      setCanvasLoading(true);
      expect(loading()).toBe(true);
      fromPreview(drawn);
      expect(loading()).toBe(false);
    });
  });

  test('render time, errors without controls', async () => {
    const { getConfig, setConfig } = await import('../../src/ui/manager/registry');
    const toolbarBefore = getConfig().toolbar ?? {};
    fromPreview({ type: 'storyRendered', id: 'components-button--secondary', ms: 12 });
    // Off until the project turns it on
    expect($$('[title="Render time"]')).toEqual([]);
    setConfig({ toolbar: { ...toolbarBefore, renderTime: { hidden: false } } });
    fromPreview({ type: 'storyRendered', id: 'components-button--secondary', ms: 12 });
    expect($('[title="Render time"]').textContent).toBe('12 ms');
    fromPreview({ type: 'storyError', id: 'components-button--secondary', message: 'kaboom' });
    expect($('.soroe-controls')).toBeDefined();
    const prepared = {
      type: 'storyPrepared',
      id: 'components-button--secondary',
      args: ARGS,
      initialArgs: ARGS,
      parameters: { backgrounds: { options: { brand: { name: 'Brand', value: '#123456' } } } },
      storyGlobals: {},
    };
    fromPreview({ ...prepared, argTypes: {} });
    fromPreview({ type: 'storyError', id: 'components-button--secondary', message: 'kaboom' });
    expect($('.soroe-panel-body .soroe-feedback-error').textContent).toBe('kaboom');
    // Globals fixed by the story are shown locked in the toolbar.
    fromPreview({
      ...prepared,
      argTypes: ARG_TYPES,
      storyGlobals: { backgrounds: 'brand', outline: true, viewport: 'tablet', theme: 'dark' },
    });
    expect(toolSelectOf('Background color').disabled).toBe(true);
    expect($('.soroe-swatch-dot').getAttribute('style')).toContain('#123456');
    expect($('.soroe-toolbar button[title="Set by this story (globals)"]', 'button').disabled).toBe(
      true,
    );
    expect(tool('Dark mode, set by this story').hasAttribute('disabled')).toBe(true);
    expect(toolSelectOf('Viewport').disabled).toBe(true);
    expect($('.soroe-iframe').style.width).toBe('834px');
    // Addons a story switches off leave the toolbar.
    fromPreview({
      ...prepared,
      argTypes: ARG_TYPES,
      parameters: { backgrounds: { disable: true }, viewport: { disable: true } },
    });
    expect(() => toolSelectOf('Background color')).toThrow();
    expect(() => toolSelectOf('Viewport')).toThrow();
    fromPreview({ ...prepared, argTypes: ARG_TYPES });
    expect(toolSelectOf('Background color').disabled).toBe(false);
    // A docs page that finishes after a story was opened does not change the story's time
    fromPreview({ type: 'storyRendered', id: 'components-button--secondary', ms: 12 });
    fromPreview({ type: 'docsRendered', id: 'components-button--docs', ms: 34 });
    expect($('[title="Render time"]').textContent).toBe('12 ms');
    setConfig({ toolbar: toolbarBefore });
  });

  test('toolbar: zoom, background, grid, outline, viewport, rotate', () => {
    const iframe = $('.soroe-iframe');
    tool('Zoom in').click();
    expect(iframe.style.transform).toBe('scale(1.25)');
    tool('Zoom out').click();
    tool('Zoom out').click();
    expect(iframe.style.transform).toBe('scale(0.8)');
    tool('Reset zoom').click();
    expect(iframe.style.transform).toBe('');

    const bg = toolSelectOf('Background color');
    expect(openList(bg).map((o) => o.textContent)).toEqual(['Reset background', 'Brand']);
    bg.click();
    pick(bg, 'brand');
    expect(lastPost()).toMatchObject({
      type: 'setGlobals',
      globals: { backgrounds: { value: 'brand', grid: false } },
    });
    expect($('.soroe-swatch-dot').getAttribute('style')).toContain('#123456');
    pick(toolSelectOf('Background color'), '');
    expect(lastPost()).toMatchObject({ globals: { backgrounds: { grid: false } } });

    tool('Apply a grid').click();
    expect(lastPost()).toMatchObject({ globals: { backgrounds: { grid: true } } });
    tool('Apply outlines').click();
    expect(lastPost()).toMatchObject({ globals: { outline: false } });

    pick(toolSelectOf('Viewport'), 'mobile1');
    expect(iframe.style.width).toBe('320px');
    expect($('.soroe-canvas').classList.contains('is-fixed')).toBe(true);
    tool('Zoom in').click();
    expect($('.soroe-frame-wrap').style.width).toBe('400px');
    tool('Fit into the canvas').click();
    const rotate = (): HTMLElement => $('[aria-label="Viewport size"] [title="Rotate viewport"]');
    rotate().click();
    expect(iframe.style.width).toBe('568px');
    rotate().click();
    expect(lastPost()).toMatchObject({
      globals: { viewport: { value: 'mobile1', isRotated: false } },
    });
    pick(toolSelectOf('Viewport'), '');
    expect(iframe.style.width).toBe('100%');
    expect(rotate).toThrow();
  });

  test('toolbar: reload, open, copy link, theme, panel, sidebar, fullscreen', async () => {
    tool('Remount component').click();
    expect(lastPost()).toMatchObject({ type: 'rerun' });
    tool('Open canvas in new tab').click();
    expect(opened.at(-1)).toStartWith('iframe.html?id=components-button--secondary&viewMode=story');
    expect(opened.at(-1)).toContain('globals=');
    tool('Copy link').click();
    await flush();
    expect(copied.at(-1)).toBe(location.href);

    // Like Storybook, the UI follows the OS color scheme (happy-dom reports light).
    expect(document.documentElement.dataset['soroeTheme']).toBe('light');
    expect(localStorage.getItem('soroe:shownMode')).toBe('"light"');

    const app = $('#app');
    expect(tool('Toggle addons panel').title).toBe('Toggle addons panel [Alt A]');
    tool('Toggle addons panel').click();
    expect(app.classList.contains('no-panel')).toBe(true);
    tool('Toggle addons panel').click();
    tool('Toggle sidebar').click();
    expect(app.classList.contains('no-sidebar')).toBe(true);
    tool('Toggle sidebar').click();
    tool('Go full screen').click();
    expect(app.classList.contains('no-sidebar')).toBe(true);
    tool('Go full screen').click();
    expect(app.classList.contains('no-sidebar')).toBe(false);
  });

  test('sidebar: select, collapse, modifier clicks, search', async () => {
    const primary = $('.soroe-leaf[data-id="components-button--primary"]');
    primary.click();
    await flush();
    expect(lastPost()).toMatchObject({ type: 'selectStory', id: 'components-button--primary' });
    expect(decodeURIComponent(location.search)).toBe(
      '?path=/story/components-button--primary&globals=theme:dark;brand.dense:!true;outline:!false;backgrounds.value:!undefined;backgrounds.grid:!true;viewport.value:!undefined;viewport.isRotated:!false',
    );

    const before = preview.posted.length;
    $('.soroe-leaf[data-id="components-button--secondary"]').dispatchEvent(
      new MouseEvent('click', { metaKey: true, bubbles: true, cancelable: true }),
    );
    expect(preview.posted.length).toBe(before);

    const branch = (label: string): HTMLElement => {
      const found = $$('.soroe-branch').find((b) => b.textContent === label);
      if (found === undefined) throw new Error(`no branch ${label}`);
      return found;
    };
    branch('Badge').click();
    expect($$('.soroe-leaf').map((a) => a.textContent)).toContain('Success');
    branch('Badge').click();
    expect($$('.soroe-leaf').map((a) => a.textContent)).not.toContain('Success');

    const search = $('.soroe-search', 'input');
    search.value = 'components/badge';
    change(search, 'input');
    await flush(100);
    expect($$('.soroe-leaf').map((a) => a.textContent)).toContain('Success');
    key('Enter', {}, search);
    await flush();
    expect(lastPost()).toMatchObject({ id: 'components-badge--success' });
    // A story wins over a docs page that comes first in the tree.
    search.value = 'button';
    change(search, 'input');
    await flush(100);
    expect($$('.soroe-leaf')[0]?.dataset['id']).toBe('components-button--docs');
    key('Enter', {}, search);
    await flush();
    expect(lastPost()).toMatchObject({ type: 'selectStory', id: 'components-button--primary' });
    // Back to the story the following tests expect.
    search.value = 'components/badge';
    change(search, 'input');
    await flush(100);
    key('Enter', {}, search);
    await flush();
    expect(lastPost()).toMatchObject({ id: 'components-badge--success' });
    search.value = 'zzz';
    change(search, 'input');
    await flush(100);
    expect($('.soroe-sidebar-body').textContent).toBe(
      'No component has this name.Search everything',
    );
    key('Enter', {}, search);
    key('Escape', {}, search);
    key('x', {}, search);
    expect(search.value).toBe('');
    // The button in the box does the same for a pointer, and leaves the box ready for the next search.
    search.value = 'zzz';
    change(search, 'input');
    await flush(100);
    $('.soroe-search-clear').click();
    expect(search.value).toBe('');
    expect(document.activeElement).toBe(search);
    search.blur();
    expect($('.soroe-sidebar-body').textContent).not.toContain('No component');
    // Top-level groups are section headers (Storybook's showRoots); composed catalogs stay branches.
    expect($$('.soroe-root-label').map((b) => b.textContent)).toEqual(['Components']);
    expect($$('.soroe-branch').map((b) => b.textContent)).toEqual([
      // composed catalogs come after the roots ("Intro", a single docs page, is a leaf before them)
      'Button',
      'Badge',
      'Design',
      'Card',
    ]);
  });

  test('keyboard shortcuts (Storybook defaults), also forwarded from the preview', async () => {
    const selected = (): string | undefined => $('.soroe-leaf.is-selected').dataset['id'];
    const start = selected();
    key('ArrowLeft', { altKey: true });
    expect(selected()).not.toBe(start);
    key('ArrowRight', { altKey: true });
    expect(selected()).toBe(start);
    key('ArrowUp', { altKey: true });
    expect(selected()).toStartWith('components-button--');
    key('ArrowUp', { altKey: true });
    expect(selected()).toBe('intro--welcome');
    key('ArrowDown', { altKey: true });
    key('ArrowDown', { altKey: true });
    expect(selected()).toBe('components-badge--success');

    key('k', { code: 'KeyK', metaKey: true });
    await flush();
    const box = $('#soroe-search input');
    expect(document.activeElement).toBe(box);
    // Typing there is not a shortcut, but ⌘K / Ctrl+K still is.
    key('s', { code: 'KeyS', altKey: true }, box);
    expect($('#app').classList.contains('no-sidebar')).toBe(false);
    key('k', { code: 'KeyK', ctrlKey: true }, box);
    key('Escape', {}, box);
    expect($$('#soroe-search')).toHaveLength(0);
    key('z');

    const app = $('#app');
    const toggles = (code: string, cls: string): void => {
      key('x', { code, altKey: true });
      expect(app.classList.contains(cls)).toBe(true);
      key('x', { code, altKey: true });
      expect(app.classList.contains(cls)).toBe(false);
    };
    toggles('KeyA', 'no-panel');
    toggles('KeyT', 'no-toolbar');
    toggles('KeyD', 'panel-right');
    // macOS reports Alt+S as "ß": the physical key decides.
    key('ß', { code: 'KeyS', altKey: true });
    expect(app.classList.contains('no-sidebar')).toBe(true);
    fromPreview({ type: 'shortcut', key: 'ß', code: 'KeyS', shift: false, alt: true, meta: false });
    expect(app.classList.contains('no-sidebar')).toBe(false);
    // ⌘K needs no sidebar, and leaves it hidden.
    key('ß', { code: 'KeyS', altKey: true });
    key('k', { code: 'KeyK', metaKey: true });
    await flush();
    key('Escape', {}, $('#soroe-search input'));
    expect(app.classList.contains('no-sidebar')).toBe(true);
    key('ß', { code: 'KeyS', altKey: true });

    key('ƒ', { code: 'KeyF', altKey: true });
    expect(app.classList.contains('no-sidebar')).toBe(true);
    key('Escape');
    expect(app.classList.contains('no-sidebar')).toBe(false);
    key('Escape');

    key('1', { code: 'Digit1' });
    expect(document.activeElement?.getAttribute('role')).toBe('treeitem');
    key('2', { code: 'Digit2' });
    key('3', { code: 'Digit3' });

    key('ArrowUp', { metaKey: true, shiftKey: true });
    expect($$('.soroe-branch').map((b) => b.textContent)).not.toContain('Card');
    key('ArrowDown', { ctrlKey: true, shiftKey: true });
    expect($$('.soroe-branch').map((b) => b.textContent)).toContain('Card');

    key('r', { code: 'KeyR', altKey: true });
    expect(lastPost()).toMatchObject({ type: 'rerun' });
    key('i', { code: 'KeyI', altKey: true, shiftKey: true });
    expect(opened.at(-1)).toStartWith('iframe.html?id=');
    key('l', { code: 'KeyL', altKey: true, shiftKey: true });

    const div = document.createElement('div');
    div.contentEditable = 'true';
    document.body.append(div);
    key('ß', { code: 'KeyS', altKey: true }, div);
    expect(app.classList.contains('no-sidebar')).toBe(false);
    div.remove();
  });

  test('shortcut labels follow the platform', async () => {
    const { shortcutLabel } = await import('../../src/ui/manager/settings/shortcuts');
    expect(shortcutLabel('search', true)).toBe('⌘ K');
    expect(shortcutLabel('openInIsolation', true)).toBe('⌥ ⇧ I');
    expect(shortcutLabel('prevStory', false)).toBe('Alt ←');
    expect(shortcutLabel('collapseAll', false)).toBe('Ctrl ⇧ ↑');
  });

  test('docs entries switch the canvas to docs mode', () => {
    fromPreview({ type: 'navigate', id: 'intro--welcome' });
    expect(lastPost()).toMatchObject({
      type: 'selectStory',
      id: 'intro--welcome',
      viewMode: 'docs',
    });
    // Until the page is drawn, the canvas keeps its size with what it shows
    expect($('#app').classList.contains('no-panel')).toBe(false);
    fromPreview({ type: 'docsRendered', id: 'intro--welcome', ms: 1 });
    expect($('#app').classList.contains('no-panel')).toBe(true);
    // The same tools as on a story; one that needs a story is disabled
    expect(tool('Zoom in').hasAttribute('disabled')).toBe(false);
    expect(toolSelectOf('Viewport').disabled).toBe(true);
    expect(tool('Toggle addons panel').title).toContain('(on stories only)');
    expect($('.soroe-iframe').style.width).toBe('100%');
    tool('Open canvas in new tab').click();
    // The standalone canvas keeps `false` globals; the manager URL drops them.
    expect(decodeURIComponent(opened.at(-1) ?? '')).toBe(
      'iframe.html?id=intro--welcome&viewMode=docs&globals=theme:dark;brand.name:acme;brand.dense:!true;outline:!false;backgrounds.value:!undefined;backgrounds.grid:!true;viewport.value:!undefined;viewport.isRotated:!false',
    );
    fromPreview({ type: 'navigate', id: 'does-not--exist' });
    expect(document.title).toContain('Welcome');
  });

  test('browser back/forward restores the selection', () => {
    history.pushState(null, '', '?path=/story/components-button--primary');
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    expect(document.title).toContain('Primary');
    history.pushState(null, '', '?args=not-json');
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    expect(document.title).toContain('Primary');
  });

  test('browser back to another story leaves what the panels held of the one that was left', () => {
    const secondary = 'components-button--secondary';
    history.pushState(null, '', `?path=/story/${secondary}`);
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    fromPreview({
      type: 'storyPrepared',
      id: secondary,
      args: { label: 'Hi' },
      initialArgs: { label: 'Hi' },
      argTypes: { label: { control: 'text' } },
      parameters: {},
      storyGlobals: {},
    });
    fromPreview({ type: 'argsUpdated', id: secondary, args: { label: 'Edited' } });
    fromPreview({ type: 'action', id: secondary, name: 'onClick', args: [], time: 1 });
    expect(location.search).toContain('args=label:Edited');
    // "Back" in the browser: the address is already the one of the other story
    history.pushState(null, '', '?path=/story/components-button--primary');
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    expect(document.title).toContain('Primary');
    expect(location.search).not.toContain('args=');
    tab('Actions').click();
    expect($('.soroe-panel-body').textContent).toContain('No actions yet');
    // "Forward" to an address with args: those are the story's again
    history.pushState(null, '', `?path=/story/${secondary}&args=label:Edited`);
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    expect(postsOf('selectStory').at(-1)).toMatchObject({
      id: secondary,
      urlArgs: { label: 'Edited' },
    });
  });

  test('panel buttons: move to the right / bottom, and hide', () => {
    const app = $('#app');
    const position = $('.soroe-panel-position');
    const inPanel = (label: string): HTMLElement =>
      $(`.soroe-panel-tools [aria-label^="${label}"]`);
    expect(position.title).toBe('Move addon panel to right [Alt D]');
    position.focus();
    position.click();
    expect(app.classList.contains('panel-right')).toBe(true);
    expect(localStorage.getItem('soroe:panelPosition')).toBe('"right"');
    // the same button, still focused, now moves it back
    expect(document.activeElement).toBe(position);
    expect(position.title).toBe('Move addon panel to bottom [Alt D]');
    inPanel('Move addon panel to bottom').click();
    expect(app.classList.contains('panel-right')).toBe(false);

    inPanel('Hide addon panel').click();
    expect(app.classList.contains('no-panel')).toBe(true);
    expect(document.activeElement).toBe(tool('Toggle addons panel'));
    tool('Toggle addons panel').click();
    expect(app.classList.contains('no-panel')).toBe(false);
  });

  test('panel resizer', () => {
    const resizer = $('.soroe-resizer');
    resizer.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }));
    expect($('.soroe-iframe').style.pointerEvents).toBe('none');
    resizer.dispatchEvent(new PointerEvent('pointermove', { clientY: 100, bubbles: true }));
    expect($('main').style.getPropertyValue('--panel-h')).toMatch(/px$/u);
    resizer.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect($('.soroe-iframe').style.pointerEvents).toBe('');
    expect(localStorage.getItem('soroe:panelH')).toMatch(/px"$/u);
    // With the panel on the right, the resizer sets its width.
    key('x', { code: 'KeyD', altKey: true });
    resizer.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }));
    resizer.dispatchEvent(new PointerEvent('pointermove', { clientX: 100, bubbles: true }));
    resizer.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect(localStorage.getItem('soroe:panelW')).toMatch(/px"$/u);
    key('x', { code: 'KeyD', altKey: true });
  });

  test('dev server: index errors, MDX reloads, index changes', async () => {
    const socket = sockets[0];
    const send = async (msg: unknown): Promise<void> => {
      socket?.listeners.get('message')?.({ data: JSON.stringify(msg) });
      await flush();
    };
    await send({ type: 'error', errors: ['a.stories.ts: bad', 'b'] });
    expect($('.soroe-banner').hidden).toBe(false);
    expect($('.soroe-banner pre').textContent).toBe('a.stories.ts: bad\n\nb');
    await send({ type: 'error' });
    await send(['not', 'a', 'message']);
    await send({ type: 'index', files: ['src/Guide.mdx'] });
    expect($('.soroe-banner').hidden).toBe(true);
    expect(preview.reloads).toBe(1);
    // The selected story was removed: the first remaining story is selected instead.
    localIndex = indexOf(ENTRIES.filter((e) => e.name !== 'Primary'));
    await send({ type: 'index', files: ['x.stories.ts'], indexChanged: true });
    expect(document.title).toContain('Secondary');
    localIndex = indexOf([...ENTRIES, entry('New', 'One')]);
    await send({ type: 'index', indexChanged: true });
    expect($$('.soroe-branch').map((b) => b.textContent)).toContain('New');
    // Reconnects after the socket closes. The first socket's opening loaded nothing again
    const reload = spyOn(location, 'reload').mockImplementation(() => undefined);
    socket?.listeners.get('open')?.({ data: undefined });
    expect(reload).not.toHaveBeenCalled();
    socket?.listeners.get('close')?.({ data: undefined });
    await flush(1100);
    expect(sockets).toHaveLength(2);
    // The server it reaches again may be a new one (restarted), whose pages and HMR socket this
    // page does not have: it loads itself again, as Vite's client does.
    sockets[1]?.listeners.get('open')?.({ data: undefined });
    expect(reload).toHaveBeenCalledTimes(1);
    reload.mockRestore();
  });

  test('composed catalogs (refs): sidebar, canvas and panel', async () => {
    const branches = (): string[] => $$('.soroe-branch').map((b) => b.textContent);
    // A ref that fails to load is left out; an expanded one is open.
    expect(branches()).toContain('Design');
    expect(branches()).not.toContain('Broken');
    // "Expand all" above opened the ref's components too.
    tab('Code').click();
    $('.soroe-leaf[data-id="design_card--basic"]').click();
    const iframe = $('.soroe-iframe', 'iframe');
    expect(iframe.src).toBe('https://design.example/iframe.html?id=card--basic&viewMode=story');
    expect($('.soroe-panel-body a').getAttribute('href')).toBe(
      'https://design.example/?path=%2Fstory%2Fcard--basic',
    );
    expect($('.soroe-panel-body').textContent).toContain('This story comes from “Design”');
    // Messages from the other catalog's canvas are not ours.
    fromPreview({ type: 'navigate', id: 'intro--welcome' });
    expect(document.title).toContain('Basic');
    tool('Open canvas in new tab').click();
    expect(opened.at(-1)).toBe('https://design.example/iframe.html?id=card--basic&viewMode=story');
    $('.soroe-leaf[data-id="design_card--docs"]').click();
    expect($('.soroe-panel-body').textContent).toContain('This page comes from');

    // Back to a local story: our preview is loaded again and asked once it is ready.
    history.pushState(null, '', '?path=/story/components-button--secondary');
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    expect(iframe.src).toEndWith('iframe.html');
    expect($('.soroe-panel-body').textContent).not.toContain('comes from');
    expect($('.soroe-panel-body').childElementCount).toBe(1);
    const before = postsOf('selectStory').length;
    fromPreview({ type: 'previewReady', globalTypes: {}, initialGlobals: {} });
    expect(postsOf('selectStory')).toHaveLength(before + 1);
    await flush();
  });

  test('a failing clipboard says so', async () => {
    const { copy } = await import('../../src/ui/manager/ui');
    await copy('fail', 'nope');
    expect($('.soroe-toast').textContent).toBe('Copy failed');
    // The toast hides itself again.
    await flush(1700);
    expect($('.soroe-toast').classList.contains('is-visible')).toBe(false);
  });

  test('state: storage failures and backgrounds', async () => {
    const { store } = await import('../../src/ui/manager/state');
    const setItem = spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => store.set('navSize', 300)).not.toThrow();
    setItem.mockRestore();
    localStorage.setItem('soroe:navSize', '{not json');
    expect(store.get('navSize')).toBeUndefined();
    localStorage.removeItem('soroe:navSize');
  });

  test('dom helpers', async () => {
    const { h, valueOf } = await import('#ui');
    const { mustFind } = await import('../../src/ui/manager/dom');
    expect(() => mustFind('#missing')).toThrow('Missing element: #missing');
    const opt = h(
      'option',
      { selected: true, value: 'v', 'data-x': 1, onClick: () => undefined, title: null },
      'o',
    );
    expect(opt.selected).toBe(true);
    expect(h('div', { hidden: true, plain: () => undefined }).outerHTML).toBe(
      '<div hidden=""></div>',
    );
    expect(valueOf(new Event('x'))).toBe('');
  });
});

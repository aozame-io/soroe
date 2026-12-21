/* oxlint-disable max-lines -- main.ts は読み込んだ時点で画面を組み立てて document に結び付くので、1 プロセスで 1 回しか起動できない。起動を共有する試験は 1 ファイルにまとめる */
/**
 * The manager UI end to end, in happy-dom: `main.ts` boots against a fake index, a fake preview
 * window and a fake dev-server socket, and the test clicks through the sidebar, toolbar and panel.
 */
import { beforeAll, describe, expect, spyOn, test } from 'bun:test';

import type { IndexEntry } from '../src/types';
import { deliver, fakeWindow, flush, jsonFetch, setupDom } from './dom';

setupDom(
  '<div id="app"></div><script type="application/json" id="wc-config">{"title":"My Catalog","dev":true,"version":"0.0.1"}</script>',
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
    tags: [],
    ...more,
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
  v: 1,
  entries: Object.fromEntries(entries.map((e) => [e.id, e])),
});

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
const tool = (title: string): HTMLElement => $(`.wc-toolbar [title="${title}"]`);
const tab = (label: string): HTMLElement => {
  const found = $$('.wc-tab').find((t) => t.textContent.startsWith(label));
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
  const found = $$('.wc-controls tbody tr').find(
    (tr) => tr.querySelector('.wc-col-name span')?.textContent === name,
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
  localStorage.setItem('wc:theme', '{broken json');
  localStorage.setItem('wc:panelH', '"240px"');
  localStorage.setItem('wc:expanded', '["Components"]');
  globalThis.fetch = jsonFetch(indexOf(ENTRIES));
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
    '/?path=/story/components-button--secondary&globals={"grid":true}',
  );
  await import('../src/client/manager/main');
  await flush();
});

describe('manager', () => {
  test('boots: sidebar from the index, selection from the URL, dev socket', () => {
    expect(document.title).toBe('Button › Secondary · My Catalog');
    expect($('.wc-logo').textContent).toContain('My Catalog');
    expect($$('.wc-leaf').map((a) => a.textContent)).toEqual(['Docs', 'Primary', 'Secondary']);
    expect($('.wc-leaf.is-selected').dataset['id']).toBe('components-button--secondary');
    expect($('main').style.getPropertyValue('--panel-h')).toBe('240px');
    expect(sockets[0]?.url).toBe('ws://localhost:6006/__web-catalog/ws');
    // Only "no a11y checks" is sent before the preview says it is ready.
    expect(preview.posted).toEqual([{ 'web-catalog': true, type: 'setA11y', enabled: false }]);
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
      initialGlobals: { theme: 'light' },
    });
    // A new preview is told again.
    expect(postsOf('setA11y')).toHaveLength(2);
    expect(lastPost()).toMatchObject({
      type: 'selectStory',
      id: 'components-button--secondary',
      viewMode: 'story',
      globals: { theme: 'light', grid: true },
    });
    const theme = $('select[aria-label="Theme"]', 'select');
    expect([...theme.options].map((o) => o.textContent)).toEqual(['Theme: light', 'Theme: Dark']);
    theme.value = '"dark"';
    change(theme);
    expect(lastPost()).toMatchObject({ type: 'setGlobals', globals: { theme: 'dark' } });
    expect(decodeURIComponent(location.search)).toContain('globals={"theme":"dark","grid":true}');
    expect($('select[aria-label="locale"]')).toBeDefined();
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
    expect($('.wc-panel-body').textContent).toContain('This story has no args');
    fromPreview({
      type: 'storyPrepared',
      id: 'components-button--secondary',
      args: { ...ARGS, label: 'Changed' },
      initialArgs: ARGS,
      argTypes: ARG_TYPES,
      parameters: { backgrounds: { values: [{ name: 'brand', value: '#123456' }, { bad: 1 }] } },
      storyGlobals: {},
      source: '<Button />',
    });
    expect($('.wc-category').textContent).toBe('Numbers');
    expect(row('flag').querySelector('.wc-required')).not.toBeNull();
    expect(row('label').classList.contains('is-changed')).toBe(true);
    expect(row('label').querySelector('.wc-type')?.textContent).toBe('string');
    expect(row('kind').querySelector('.wc-type')?.textContent).toBe('"a" | "b"');
    expect(row('plain').textContent).toContain('string—');
    expect(row('onClick').textContent).toContain('action → clicked');
    expect(row('onHover').textContent).toContain('action → onHover');
    expect(row('radio').textContent).toContain('Radio 1');
    expect($$('.wc-controls tbody tr').some((tr) => tr.textContent.includes('hidden'))).toBe(false);
    expect($('.wc-tab').textContent).toBe(`Controls${String(Object.keys(ARG_TYPES).length)}`);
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
    change(field);
    expect(updates()).toEqual({ color: 'red' });
    (row('color').querySelector('.wc-swatch') as HTMLElement).click();
    expect(updates()).toEqual({ color: '#ff0000' });

    const date = row('date').querySelector('input') as HTMLInputElement;
    expect(date.value).toBe('1970-01-01');
    date.value = '2026-01-02';
    change(date);
    expect(updates()).toEqual({ date: Date.UTC(2026, 0, 2) });

    const kind = row('kind').querySelector('select') as HTMLSelectElement;
    kind.value = '1';
    change(kind);
    expect(updates()).toEqual({ kind: 'b' });
    const many = row('many').querySelector('select') as HTMLSelectElement;
    for (const o of many.options) o.selected = true;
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
    expect(updates()).toEqual({ checks: [] });

    const data = row('data').querySelector('textarea') as HTMLTextAreaElement;
    data.value = '{"b":2}';
    change(data);
    expect(updates()).toEqual({ data: { b: 2 } });
    data.value = '{oops';
    change(data);
    expect(data.classList.contains('is-invalid')).toBe(true);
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
      source: '<Button label="Hi" />',
    });
    expect(row('label').querySelector('input')).toBe(label);
    expect(row('label').classList.contains('is-changed')).toBe(false);
    label.blur();
    fromPreview({ type: 'argsUpdated', id: 'someone--else', args: {} });
  });

  test('reset buttons', () => {
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: { ...ARGS, label: 'Changed' },
    });
    (row('label').querySelector('.wc-col-reset button') as HTMLElement).click();
    expect(lastPost()).toMatchObject({ type: 'resetArgs', keys: ['label'] });
    $('thead .wc-icon-btn').click();
    expect(lastPost()).toEqual({ 'web-catalog': true, type: 'resetArgs' });
    // An `if` that is no longer met hides its row.
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: { ...ARGS, flag: false },
    });
    expect(() => row('dependent')).toThrow();
    expect(location.search).toContain('args=');
  });

  test('Actions tab collapses repeated calls and can be cleared', () => {
    tab('Actions').click();
    expect($('.wc-panel-body').textContent).toContain('No actions yet');
    const action = (args: unknown[]): void => {
      fromPreview({ type: 'action', id: 'x', name: 'onClick', args, time: 1000 });
    };
    action([{ __event: 'click', target: 'button' }]);
    action([{ __event: 'click', target: 'button' }]);
    action([
      { __event: 'focus' },
      { __element: 'Icon' },
      undefined,
      { __fn: 'f' },
      'x'.repeat(300),
    ]);
    action([1]);
    const items = $$('.wc-action-list li');
    expect(items).toHaveLength(3);
    expect(items[2]?.textContent).toContain('clickEvent {"target":"button"}×2');
    expect(items[1]?.textContent).toContain('focusEvent, <Icon />, undefined, {"__fn":"f"}, "xxx');
    expect(items[1]?.textContent).toContain('…');
    expect($('.wc-actions-head').textContent).toContain('4 calls');
    for (let i = 0; i < 205; i += 1) action([i]);
    expect($$('.wc-action-list li')).toHaveLength(200);
    $('.wc-actions-head .wc-btn').click();
    expect($('.wc-panel-body').textContent).toContain('No actions yet');
  });

  test('Interactions tab shows play steps and errors', () => {
    tab('Interactions').click();
    expect($('.wc-panel-body').textContent).toContain('has no play function');
    fromPreview({
      type: 'playStatus',
      id: 'x',
      status: 'failed',
      steps: [
        { label: 'click', status: 'passed', ms: 3 },
        { label: 'check', status: 'failed', error: 'expected 1' },
      ],
      error: 'expected 1',
    });
    expect($('.wc-play-status').textContent).toBe('Fail');
    expect($$('.wc-play li').map((li) => li.textContent)).toEqual([
      'click 3 ms',
      'checkexpected 1',
    ]);
    expect($$('.wc-play > .wc-error')).toHaveLength(0);
    fromPreview({
      type: 'playStatus',
      id: 'x',
      status: 'failed',
      steps: [],
      error: 'outside a step',
    });
    expect($('.wc-play > .wc-error').textContent).toBe('outside a step');
    expect(tab('Interactions').querySelector('.wc-dot.is-failed')).not.toBeNull();
    $('.wc-play .wc-btn').click();
    expect(lastPost()).toMatchObject({ type: 'rerun' });
  });

  test('Accessibility tab: turns checks on, sorts by impact, modes', () => {
    tab('Accessibility').click();
    expect(lastPost()).toMatchObject({ type: 'setA11y', enabled: true });
    expect($('.wc-panel-body').textContent).toContain('Checking with axe-core');
    const v = (id: string, impact: string) => ({
      id,
      impact,
      help: `help ${id}`,
      helpUrl: `https://dequeuniversity.com/${id}`,
      nodes: [{ target: '#x', html: '<img>' }],
    });
    fromPreview({ type: 'a11yResults', id: 'another--story', mode: 'todo', violations: [] });
    expect($('.wc-panel-body').textContent).toContain('Checking with axe-core');
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'error',
      violations: [v('minor-one', 'minor'), v('odd', 'unknown'), v('crit', 'critical')],
    });
    expect($$('.wc-impact').map((s) => s.textContent)).toEqual(['critical', 'minor', 'unknown']);
    expect($('.wc-a11y .wc-muted').textContent).toBe('3 violations (fails web-catalog test)');
    $('.wc-a11y .wc-btn').click();
    expect(lastPost()).toMatchObject({ type: 'rerun' });
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'todo',
      violations: [v('one', 'serious')],
    });
    expect($('.wc-a11y .wc-muted').textContent).toBe('1 violation');
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'todo',
      violations: [],
    });
    expect($('.wc-a11y .wc-muted').textContent).toBe('No violations found.');
    fromPreview({
      type: 'a11yResults',
      id: 'components-button--secondary',
      mode: 'off',
      violations: [],
    });
    expect($('.wc-panel-body').textContent).toContain('checks are off');
  });

  test('Code tab shows and copies the source', async () => {
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: ARGS,
      source: '<Button label="Hi" />',
    });
    tab('Code').click();
    expect($('.wc-code code').textContent).toBe('<Button label="Hi" />');
    $('.wc-copy').click();
    await flush();
    expect(copied).toEqual(['<Button label="Hi" />']);
    expect($('.wc-toast').textContent).toBe('Copied');
    fromPreview({
      type: 'argsUpdated',
      id: 'components-button--secondary',
      args: ARGS,
      source: '',
    });
    expect($('.wc-panel-body').textContent).toBe('No source available.');
    tab('Controls').click();
  });

  test('render time, errors without controls', () => {
    fromPreview({ type: 'storyRendered', id: 'components-button--secondary', ms: 12 });
    expect($('.wc-badge').textContent).toBe('12 ms');
    fromPreview({ type: 'storyError', id: 'components-button--secondary', message: 'kaboom' });
    expect($('.wc-controls')).toBeDefined();
    const prepared = {
      type: 'storyPrepared',
      id: 'components-button--secondary',
      args: ARGS,
      initialArgs: ARGS,
      parameters: { backgrounds: { values: [{ name: 'brand', value: '#123456' }] } },
      storyGlobals: {},
    };
    fromPreview({ ...prepared, argTypes: {} });
    fromPreview({ type: 'storyError', id: 'components-button--secondary', message: 'kaboom' });
    expect($('.wc-panel-body .wc-error').textContent).toBe('kaboom');
    // Globals fixed by the story are shown locked in the toolbar.
    fromPreview({
      ...prepared,
      argTypes: ARG_TYPES,
      storyGlobals: { backgrounds: 'brand', grid: true, theme: 'dark' },
    });
    expect($('select[aria-label="Background"]', 'select').disabled).toBe(true);
    expect($('.wc-swatch-dot').getAttribute('style')).toContain('#123456');
    expect($('.wc-toolbar button[title="Set by this story (globals)"]', 'button').disabled).toBe(
      true,
    );
    expect($('select[aria-label="Theme"]', 'select').disabled).toBe(true);
    fromPreview({ ...prepared, argTypes: ARG_TYPES });
    expect($('select[aria-label="Background"]', 'select').disabled).toBe(false);
    fromPreview({ type: 'docsRendered', id: 'components-button--docs' });
  });

  test('toolbar: zoom, background, grid, outline, viewport, rotate', () => {
    const iframe = $('.wc-iframe');
    tool('Zoom in').click();
    expect(iframe.style.transform).toBe('scale(1.25)');
    tool('Zoom out').click();
    tool('Zoom out').click();
    expect(iframe.style.transform).toBe('scale(0.8)');
    tool('Reset zoom').click();
    expect(iframe.style.transform).toBe('');

    const bg = $('select[aria-label="Background"]', 'select');
    expect([...bg.options].map((o) => o.value)).toEqual(['', 'brand']);
    bg.value = 'brand';
    change(bg);
    expect(lastPost()).toMatchObject({ type: 'setGlobals', globals: { backgrounds: 'brand' } });
    expect($('.wc-swatch-dot').getAttribute('style')).toContain('#123456');
    const bg2 = $('select[aria-label="Background"]', 'select');
    bg2.value = '';
    change(bg2);
    expect(lastPost()).toMatchObject({ type: 'setGlobals', globals: {} });

    tool('Toggle grid').click();
    expect(lastPost()).toMatchObject({ globals: { grid: false } });
    tool('Toggle outlines').click();
    expect(lastPost()).toMatchObject({ globals: { outline: true } });

    const vp = $('select[aria-label="Viewport"]', 'select');
    vp.value = 'mobile1';
    change(vp);
    expect(iframe.style.width).toBe('320px');
    expect($('.wc-canvas').classList.contains('is-fixed')).toBe(true);
    tool('Zoom in').click();
    expect($('.wc-frame-wrap').style.width).toBe('400px');
    tool('Reset zoom').click();
    tool('Rotate viewport').click();
    expect(iframe.style.width).toBe('568px');
    tool('Rotate viewport').click();
    const vp2 = $('select[aria-label="Viewport"]', 'select');
    vp2.value = 'responsive';
    change(vp2);
    expect(iframe.style.width).toBe('100%');
  });

  test('toolbar: reload, open, copy link, theme, panel, sidebar, fullscreen', async () => {
    tool('Remount story').click();
    expect(lastPost()).toMatchObject({ type: 'rerun' });
    tool('Open canvas in new tab').click();
    expect(opened.at(-1)).toStartWith('iframe.html?id=components-button--secondary&viewMode=story');
    expect(opened.at(-1)).toContain('globals=');
    tool('Copy link').click();
    await flush();
    expect(copied.at(-1)).toBe(location.href);

    const { theme } = document.documentElement.dataset;
    tool('Toggle theme').click();
    expect(document.documentElement.dataset['theme']).not.toBe(theme);
    tool('Toggle theme').click();
    expect(document.documentElement.dataset['theme']).toBe(theme);

    const app = $('#app');
    tool('Toggle addons panel [A]').click();
    expect(app.classList.contains('no-panel')).toBe(true);
    tool('Toggle addons panel [A]').click();
    tool('Toggle sidebar [S]').click();
    expect(app.classList.contains('no-sidebar')).toBe(true);
    tool('Toggle sidebar [S]').click();
    tool('Fullscreen [F]').click();
    expect(app.classList.contains('no-sidebar')).toBe(true);
    tool('Fullscreen [F]').click();
    expect(app.classList.contains('no-sidebar')).toBe(false);
  });

  test('sidebar: select, collapse, modifier clicks, search', async () => {
    const primary = $('.wc-leaf[data-id="components-button--primary"]');
    primary.click();
    await flush();
    expect(lastPost()).toMatchObject({ type: 'selectStory', id: 'components-button--primary' });
    expect(decodeURIComponent(location.search)).toBe(
      '?path=/story/components-button--primary&globals={"theme":"dark","outline":true}',
    );

    const before = preview.posted.length;
    $('.wc-leaf[data-id="components-button--secondary"]').dispatchEvent(
      new MouseEvent('click', { metaKey: true, bubbles: true, cancelable: true }),
    );
    expect(preview.posted.length).toBe(before);

    const branch = (label: string): HTMLElement => {
      const found = $$('.wc-branch').find((b) => b.textContent === label);
      if (found === undefined) throw new Error(`no branch ${label}`);
      return found;
    };
    branch('Badge').click();
    expect($$('.wc-leaf').map((a) => a.textContent)).toContain('Success');
    branch('Badge').click();
    expect($$('.wc-leaf').map((a) => a.textContent)).not.toContain('Success');

    const search = $('.wc-search', 'input');
    search.value = 'status';
    change(search, 'input');
    await flush(100);
    expect($$('.wc-leaf').map((a) => a.textContent)).toEqual(['Success']);
    key('Enter', {}, search);
    await flush();
    expect(lastPost()).toMatchObject({ id: 'components-badge--success' });
    search.value = 'zzz';
    change(search, 'input');
    await flush(100);
    expect($('.wc-sidebar-body').textContent).toBe('No stories match your search.');
    key('Enter', {}, search);
    key('Escape', {}, search);
    key('x', {}, search);
    expect(search.value).toBe('');
    expect($$('.wc-branch').map((b) => b.textContent)).toEqual([
      'Components',
      'Button',
      'Badge',
      'Intro',
    ]);
  });

  test('keyboard shortcuts, also forwarded from the preview', () => {
    const selected = (): string | undefined => $('.wc-leaf.is-selected').dataset['id'];
    key('j');
    const afterJ = selected();
    key('k');
    key('ArrowDown', { altKey: true });
    expect(selected()).toBe(afterJ);
    key('ArrowUp', { altKey: true });
    key('/');
    expect(document.activeElement).toBe($('.wc-search'));
    key('q', {}, $('.wc-search'));
    $('.wc-search', 'input').blur();
    key('k', { metaKey: true });
    expect(document.activeElement).toBe($('.wc-search'));
    $('.wc-search', 'input').blur();
    key('x', { ctrlKey: true });
    key('z');
    const app = $('#app');
    key('s');
    expect(app.classList.contains('no-sidebar')).toBe(true);
    fromPreview({ type: 'shortcut', key: 's', shift: false, alt: false, meta: false });
    expect(app.classList.contains('no-sidebar')).toBe(false);
    key('a');
    key('a');
    key('f');
    key('f');
    const div = document.createElement('div');
    div.contentEditable = 'true';
    document.body.append(div);
    key('s', {}, div);
    expect(app.classList.contains('no-sidebar')).toBe(false);
    div.remove();
  });

  test('docs entries switch the canvas to docs mode', () => {
    fromPreview({ type: 'navigate', id: 'intro--welcome' });
    expect(lastPost()).toMatchObject({
      type: 'selectStory',
      id: 'intro--welcome',
      viewMode: 'docs',
    });
    expect($('#app').classList.contains('no-panel')).toBe(true);
    expect(() => tool('Zoom in')).toThrow();
    expect($('.wc-iframe').style.width).toBe('100%');
    tool('Open canvas in new tab').click();
    // The standalone canvas keeps `false` globals; the manager URL drops them.
    expect(decodeURIComponent(opened.at(-1) ?? '')).toBe(
      'iframe.html?id=intro--welcome&viewMode=docs&globals={"theme":"dark","grid":false,"outline":true}',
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

  test('panel resizer', () => {
    const resizer = $('.wc-resizer');
    resizer.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, bubbles: true }));
    expect($('.wc-iframe').style.pointerEvents).toBe('none');
    resizer.dispatchEvent(new PointerEvent('pointermove', { clientY: 100, bubbles: true }));
    expect($('main').style.getPropertyValue('--panel-h')).toMatch(/px$/u);
    resizer.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    expect($('.wc-iframe').style.pointerEvents).toBe('');
    expect(localStorage.getItem('wc:panelH')).toMatch(/px"$/u);
  });

  test('dev server: index errors, MDX reloads, index changes', async () => {
    const socket = sockets[0];
    const send = async (msg: unknown): Promise<void> => {
      socket?.listeners.get('message')?.({ data: JSON.stringify(msg) });
      await flush();
    };
    await send({ type: 'error', errors: ['a.stories.ts: bad', 'b'] });
    expect($('.wc-banner').hidden).toBe(false);
    expect($('.wc-banner pre').textContent).toBe('a.stories.ts: bad\n\nb');
    await send({ type: 'error' });
    await send(['not', 'a', 'message']);
    await send({ type: 'update', files: ['src/Guide.mdx'] });
    expect($('.wc-banner').hidden).toBe(true);
    expect(preview.reloads).toBe(1);
    // The selected story was removed: the first remaining story is selected instead.
    globalThis.fetch = jsonFetch(indexOf(ENTRIES.filter((e) => e.name !== 'Primary')));
    await send({ type: 'update', files: ['x.stories.ts'], indexChanged: true });
    expect(document.title).toContain('Secondary');
    globalThis.fetch = jsonFetch(indexOf([...ENTRIES, entry('New', 'One')]));
    await send({ type: 'update', indexChanged: true });
    expect($$('.wc-branch').map((b) => b.textContent)).toContain('New');
    // Reconnects after the socket closes.
    socket?.listeners.get('close')?.({ data: undefined });
    await flush(1100);
    expect(sockets).toHaveLength(2);
  });

  test('a failing clipboard says so', async () => {
    const { copy } = await import('../src/client/manager/ui');
    await copy('fail', 'nope');
    expect($('.wc-toast').textContent).toBe('Copy failed');
    // The toast hides itself again.
    await flush(1700);
    expect($('.wc-toast').classList.contains('is-visible')).toBe(false);
  });

  test('state: storage failures and backgrounds', async () => {
    const { backgroundsOf, store } = await import('../src/client/manager/state');
    const setItem = spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => store.set('x', 1)).not.toThrow();
    setItem.mockRestore();
    localStorage.setItem('wc:bad', '{not json');
    expect(store.get('bad')).toBeUndefined();
    expect(backgroundsOf({}).map((b) => b.name)).toEqual(['light', 'dark', 'gray']);
  });

  test('dom helpers', async () => {
    const { h, mustFind, valueOf, checkedOf } = await import('../src/client/manager/dom');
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
    expect(checkedOf(new Event('x'))).toBe(false);
  });
});

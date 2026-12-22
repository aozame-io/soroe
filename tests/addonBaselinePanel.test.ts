/** The Baseline panel in the catalog UI (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import type { FeatureResult, Report, Status } from '../packages/addon-baseline/src/shared';
import type {
  ManagerContext,
  visiblePanels as VisiblePanels,
} from '../src/client/manager/registry';
import type { API } from '../src/manager';
import { setupDom } from './dom';

setupDom();

const ID = 'soroe/baseline/panel';
const RESULT = 'soroe/baseline/result';
let parameter: unknown;
let storyId = 'tip--a';
let sent: unknown[][] = [];
const listeners: Record<string, (...args: unknown[]) => void> = {};
const api = {
  getCurrentParameter: () => parameter,
  on: (event: string, fn: (...args: unknown[]) => void) => {
    listeners[event] = fn;
  },
  emit: (...args: unknown[]) => {
    sent.push(args);
  },
  refresh: () => undefined,
} as unknown as API;
const ctx = { storyId: 'tip--a', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
let visiblePanels: typeof VisiblePanels;

beforeAll(async () => {
  ({ visiblePanels } = await import('../src/client/manager/registry'));
  const { loadAddons } = await import('../src/client/manager/storybookApi');
  const { setStateReader } = await import('../src/client/manager/hooks');
  setStateReader(() => ({
    storyId,
    viewMode: 'story',
    path: '/',
    index: {},
    selectedPanel: ID,
  }));
  await import('../packages/addon-baseline/src/manager');
  loadAddons(api);
});

function draw(): HTMLElement {
  const el = visiblePanels(ctx)
    .find((p) => p.id === ID)
    ?.render(ctx, document.body);
  if (!(el instanceof HTMLElement)) throw new Error('no panel');
  return el;
}
const button = (name: string): HTMLButtonElement => {
  const found = [...draw().querySelectorAll('button')].find((b) => b.textContent === name);
  if (found === undefined) throw new Error(`no button ${name}`);
  return found;
};

const feature = (id: string, status: Status, uses: FeatureResult['uses']): FeatureResult => ({
  id,
  name: id.toUpperCase(),
  status,
  since: status === 0 ? '' : '2025-06-01',
  uses,
});
const css = (selector: string, more = {}): FeatureResult['uses'][number] => ({
  kind: 'css',
  key: 'k',
  code: `code of ${selector}`,
  selector,
  ...more,
});
const answer = (more: Partial<Report>): void => {
  const empty = { storyId, target: 'widely', strict: false, outside: [], covered: [], scripts: [] };
  listeners[RESULT]?.(storyId, { ...empty, ...more });
};

test('asks for the story once, and again after it was drawn again', () => {
  expect(draw().textContent).toBe('Checking the story…');
  draw();
  expect(sent).toEqual([['soroe/baseline/check', 'tip--a']]);
  answer({});
  expect(draw().textContent).toContain('Target: widely available');
  expect(draw().textContent).toContain('Everything in the HTML and CSS meets the target.');
  for (const again of [() => listeners['storyRendered']?.(), () => button('Rerun').click()]) {
    sent = [];
    again();
    expect(draw().textContent).toBe('Checking the story…');
    expect(sent).toEqual([['soroe/baseline/check', 'tip--a']]);
    answer({});
  }
  storyId = 'tip--b';
  expect(draw().textContent).toBe('Checking the story…');
  listeners[RESULT]?.(storyId, 'Error: no data');
  expect(draw().textContent).toBe('Could not check the story: Error: no data');
});

test('three lists, with where each use is and what covers it', () => {
  const many = [1, 2, 3, 4, 5, 6, 7].map((n) => css(`.n${String(n)}`));
  answer({
    target: 'newly',
    strict: true,
    outside: [
      feature('a', 0, many),
      feature('b', 1, [css('.b'), css('.b2', { code: 'code of .b' })]),
    ],
    covered: [
      feature('c', 2, [css('.c', { cover: 'supports' }), css('.d', { cover: 'fallback' })]),
    ],
    scripts: [feature('d', 0, [{ kind: 'js', key: 'k', code: 'new D()', file: 'src/d.ts' }])],
  });
  const el = draw();
  expect(el.textContent).toContain('Target: newly available (fails soroe test)');
  expect([...el.querySelectorAll('h3')].map((title) => title.textContent)).toEqual([
    'HTML and CSS below the target (2)',
    'Below the target, but covered (1)',
    'JavaScript in the files this story imports (1)',
  ]);
  const text = (id: string): string =>
    el.querySelector(`[data-feature="${id}"]`)?.textContent ?? '';
  expect(text('a')).toStartWith('LimitedAa');
  expect(text('a')).toEndWith('code of .n5+2');
  expect(text('b')).toContain('since 2025-06-01');
  expect(text('b').split('code of .b')).toHaveLength(2);
  expect(text('c')).toContain('code of .c inside @supports');
  expect(text('c')).toContain('code of .d has a fallback');
  expect(text('d')).toEndWith('new D() src/d.ts');
  // There is nothing on the canvas to show for JavaScript
  expect(el.querySelectorAll('[aria-pressed]')).toHaveLength(3);
  answer({ target: 2024 });
  expect(draw().textContent).toContain('Target: Baseline 2024');
});

test('outlines the elements of one feature at a time', () => {
  answer({ outside: [feature('a', 0, [css('.a'), css('.a')]), feature('b', 0, [css('.b')])] });
  sent = [];
  const id = 'soroe/baseline/feature';
  const toggle = (name: string): void => {
    draw().querySelector<HTMLButtonElement>(`[data-feature="${name}"] button`)?.click();
  };
  const [on, off] = ['storybook/highlight/add', 'storybook/highlight/remove'];
  toggle('a');
  expect(draw().querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
  toggle('b');
  toggle('b');
  expect(sent).toEqual([
    [on, { id, selectors: ['.a'] }],
    [off, id],
    [on, { id, selectors: ['.b'] }],
    [off, id],
  ]);
});

test('says when it is off, in the language of the UI', () => {
  parameter = { test: 'off' };
  expect(draw().textContent).toBe('The Baseline check is off for this story.');
  const root = document.documentElement;
  root.lang = 'ja';
  expect(draw().textContent).toBe('このストーリーでは Baseline の確認がオフです。');
  root.lang = 'zh-CN';
  expect(draw().textContent).toBe('此故事已关闭 Baseline 检查。');
  root.lang = 'en';
});

/** The sidebar's ⋯ menu and its error/warning bar, and the socket that shares events and statuses. */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { API } from '../../../src/client/manager/storybookApi';
import type { Status } from '../../../src/status/statusStore';
import { flush, setupDom } from '../../dom';
import {
  $,
  $$,
  bootManager,
  devMessage,
  devSocketOpened,
  entry,
  key,
  managerConfigScript,
  path,
  sentToDevServer,
} from '../../managerBoot';

setupDom(managerConfigScript({ wsToken: 'secret', serverChannel: true }));

const ENTRIES = [
  entry('Forms/Button', 'Primary', { id: 'forms-button--primary', importPath: './src/b.tsx' }),
  entry('Forms/Button', 'Docs', { id: 'forms-button--docs', type: 'docs' }),
  entry('Forms/Input/Text', 'Basic', { id: 'forms-input-text--basic' }),
  entry('Card', 'Basic', { id: 'card--basic' }),
];
const opened: unknown[] = [];
let api: API;

const status = (storyId: string, value: Status['value'], typeId = 'acme/lint'): Status => ({
  storyId,
  typeId,
  value,
  title: 'Lint',
  description: '',
});
const row = (label: string): HTMLElement => {
  const found = $$('.soroe-sidebar-body .soroe-row').find((n) => n.textContent === label);
  if (found === undefined) throw new Error(`no row ${label}`);
  return found;
};
const menuButton = (label: string): HTMLElement | null =>
  row(label).querySelector<HTMLElement>('.soroe-row-menu-button');
const titles = (): string[] => $$('.soroe-row-menu .soroe-menu-title').map((el) => el.textContent);
const pick = async (title: string): Promise<void> => {
  $$('.soroe-row-menu [role="menuitem"]')
    .find((el) => el.textContent.includes(title))
    ?.click();
  await flush();
};
/** The type ids of all statuses (a store gives everyone's). */
const types = (all: object): string[] => Object.values(all).flatMap((s: object) => Object.keys(s));
const shown = (): string[] =>
  $$('.soroe-sidebar-body .soroe-leaf').map((l) => l.dataset['id'] ?? '');

beforeAll(async () => {
  ({ api } = await bootManager({
    url: '/?path=/story/card--basic',
    entries: ENTRIES,
    fetchOther: (url, init) => {
      if (!url.endsWith('open-in-editor')) return undefined;
      opened.push(typeof init?.body === 'string' ? JSON.parse(init.body) : undefined);
      return Response.json({});
    },
  }));
});

describe('row menu', () => {
  test('a section expands and collapses everything in it', async () => {
    menuButton('Forms')?.click();
    expect(titles()).toEqual(['Expand all']);
    await pick('Expand all');
    expect(shown()).toContain('forms-input-text--basic');
    menuButton('Forms')?.click();
    await pick('Collapse all');
    expect(shown()).not.toContain('forms-input-text--basic');
    menuButton('Forms')?.click();
    await pick('Expand all');
  });

  test('a story opens in the editor and gives its name; a component opens its file', async () => {
    menuButton('Primary')?.click();
    expect(titles()).toEqual(['Open in editor', 'Copy story name']);
    await pick('Copy story name');
    expect(await navigator.clipboard.readText()).toBe('Primary');
    menuButton('Primary')?.click();
    await pick('Open in editor');
    menuButton('Button')?.click();
    expect(titles()).toEqual(['Open in editor']);
    await pick('Open in editor');
    expect(opened).toEqual([{ file: './src/b.tsx' }, { file: './src/b.tsx' }]);
    menuButton('Docs')?.click();
    expect(titles()).toEqual(['Open in editor']);
    expect(menuButton('Docs')?.getAttribute('aria-haspopup')).toBe('menu');
    expect(menuButton('Docs')?.getAttribute('aria-expanded')).toBe('true');
    expect(menuButton('Button')?.getAttribute('aria-expanded')).toBe('false');
    await pick('Open in editor');
    expect($$('.soroe-row-menu')).toEqual([]); // a pick closes it
  });

  test('a click elsewhere and Escape close it', () => {
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect($$('.soroe-row-menu')).toEqual([]);
    const button = menuButton('Primary');
    button?.click();
    expect(button?.getAttribute('aria-expanded')).toBe('true');
    key('Escape');
    expect($$('.soroe-row-menu')).toEqual([]);
    expect(document.activeElement).toBe(button);
    expect(button?.getAttribute('aria-expanded')).toBe('false');
    // A press in the canvas is an event of its own document: here, the window loses the focus
    button?.click();
    expect($$('.soroe-row-menu')).toHaveLength(1);
    globalThis.dispatchEvent(new Event('blur'));
    expect($$('.soroe-row-menu')).toEqual([]);
  });

  test('it takes the arrow keys only while it is open', () => {
    const isTaken = (): boolean => {
      const arrow = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        cancelable: true,
      });
      document.body.dispatchEvent(arrow);
      return arrow.defaultPrevented;
    };
    expect(isTaken()).toBe(false);
    menuButton('Primary')?.click();
    expect(isTaken()).toBe(true);
    key('Escape');
    expect(isTaken()).toBe(false);
  });

  test('the shortcut opens it for the focused row, with an entry to go there', async () => {
    row('Primary').querySelector<HTMLElement>('.soroe-node')?.focus();
    key('U', { code: 'KeyU', ctrlKey: true, shiftKey: true });
    expect(titles()).toEqual(['Go to story', 'Open in editor', 'Copy story name']);
    const items = $$('.soroe-row-menu [role="menuitem"]');
    expect(document.activeElement).toBe(items[0] ?? null);
    key('ArrowUp');
    expect(document.activeElement).toBe(items[2] ?? null);
    key('ArrowDown');
    await pick('Go to story');
    expect(path()).toBe('/story/forms-button--primary');
  });
});

describe('error and warning bar', () => {
  test('filters by errors or warnings, and clears the statuses', async () => {
    const filters = (): string[] => $$('.soroe-test-bar [aria-pressed]').map((el) => el.id);
    expect(filters()).toEqual([]);
    const { experimental_getStatusStore: storeOf } =
      await import('../../../src/client/manager/statusApi');
    storeOf('acme/lint').set([
      status('forms-button--primary', 'status-value:error'),
      status('card--basic', 'status-value:warning'),
    ]);
    storeOf('storybook/review').set([
      status('card--basic', 'status-value:reviewing', 'storybook/review'),
    ]);
    await flush();
    expect(filters()).toEqual(['errors-found-filter', 'warnings-found-filter']);
    expect($('#errors-found-filter').textContent).toBe('1');
    $('#errors-found-filter').click();
    await flush();
    expect($('#errors-found-filter').getAttribute('aria-pressed')).toBe('true');
    expect(shown()).toEqual(['forms-button--primary']);
    $('#warnings-found-filter').click();
    await flush();
    expect(shown().toSorted()).toEqual(['card--basic', 'forms-button--primary']);
    $('#errors-found-filter').click();
    await flush();
    $('#clear-statuses').click();
    await flush();
    expect(filters()).toEqual([]);
    expect(shown()).toContain('forms-button--docs');
    // a review is not a test result
    expect(types(storeOf('acme/lint').getAll())).toEqual(['storybook/review']);
    storeOf('storybook/review').unset();
  });

  test('api.clearStatuses() does the same', async () => {
    const { experimental_getStatusStore: storeOf } =
      await import('../../../src/client/manager/statusApi');
    storeOf('acme/lint').set([status('card--basic', 'status-value:error')]);
    api.clearStatuses();
    expect(types(storeOf('acme/lint').getAll())).toEqual([]);
  });
});

describe('the dev server', () => {
  test('gets the events of addons and the statuses set here', async () => {
    sentToDevServer.length = 0;
    const { experimental_getStatusStore: storeOf } =
      await import('../../../src/client/manager/statusApi');
    const set = status('card--basic', 'status-value:success');
    api.emit('acme/ping', 1);
    storeOf('acme/lint').set([set]);
    const patch = { type: 'statuses', patch: { set: [set], unset: [] } };
    expect(sentToDevServer).toEqual([{ type: 'event', event: 'acme/ping', args: [1] }, patch]);
    // a server that comes back gets everything again
    devSocketOpened();
    expect(sentToDevServer.at(-1)).toEqual(patch);
  });

  test('its events reach addons, and its statuses the store without an echo', async () => {
    sentToDevServer.length = 0;
    const { experimental_getStatusStore: storeOf } =
      await import('../../../src/client/manager/statusApi');
    const got: unknown[] = [];
    api.on('acme/pong', (n) => {
      got.push(n);
    });
    await devMessage({ type: 'event', event: 'acme/pong', args: [2] });
    await devMessage({ type: 'event', event: 'acme/pong' });
    expect(got).toEqual([2, undefined]);
    const patch = { set: [], unset: [['card--basic', 'acme/lint']] };
    await devMessage({ type: 'statuses', patch });
    expect(types(storeOf('acme/lint').getAll())).toEqual([]);
    expect(sentToDevServer).toEqual([]);
  });
});

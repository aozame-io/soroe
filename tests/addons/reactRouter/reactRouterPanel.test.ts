/** The React Router addon, manager side: the "React Router" panel that logs the router events. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { EVENTS, PANEL_ID } from '../../../src/addons/reactRouter/constants';
import type { ManagerContext } from '../../../src/client/manager/registry';
import { STORY_CHANGED } from '../../../src/coreEvents';
import type { API } from '../../../src/manager';
import { setupDom } from '../../dom';

setupDom();

const { dispatchEvent, listen, visiblePanels } =
  await import('../../../src/client/manager/registry');
const { loadAddons } = await import('../../../src/client/manager/storybookApi');

const state = new Map<string, unknown>();
const emitted: string[] = [];
const api = {
  emit: (event: string, ...args: unknown[]) => {
    emitted.push(event);
    dispatchEvent(event, args);
  },
  on: (event: string, fn: (...a: never[]) => void) => listen(event, fn),
  getAddonState: (id: string) => state.get(id),
  setAddonState: (id: string, value: unknown) => {
    state.set(id, value);
    return Promise.resolve(value);
  },
} as unknown as API;

const ctx = (viewMode = 'story') =>
  ({ storyId: 'a--b', viewMode, parameters: {} }) as unknown as ManagerContext;

function panel() {
  const found = visiblePanels(ctx()).find((p) => p.id === PANEL_ID);
  if (found === undefined) throw new Error('no panel');
  return found;
}
const title = (): unknown => {
  const t = panel().title;
  return typeof t === 'function' ? t() : t;
};
const view = (): HTMLElement => panel().render(ctx(), document.createElement('div')) as HTMLElement;

beforeAll(async () => {
  await import('../../../src/addons/reactRouter/manager');
  loadAddons(api);
});

describe('React Router panel', () => {
  test('shows only on stories, empty at first', () => {
    expect(visiblePanels(ctx('docs')).some((p) => p.id === PANEL_ID)).toBe(false);
    expect(title()).toBe('React Router');
    expect(view().textContent).toContain('No router events yet.');
  });

  test('logs the events with their labels and counts them in the title', () => {
    dispatchEvent(EVENTS.STORY_LOADED, [
      { key: 'k1', type: EVENTS.STORY_LOADED, data: { url: '/' } },
    ]);
    dispatchEvent(EVENTS.LOADER_SETTLED, [{ key: 'k2', data: { long: 'x'.repeat(200) } }]);
    dispatchEvent(EVENTS.ACTION_SETTLED, [undefined]);
    expect(title()).toBe('React Router (3)');
    const items = [...view().querySelectorAll('li')];
    expect(items.map((li) => li.querySelector('.soroe-panel-log-name')?.textContent)).toEqual([
      'Story rendered',
      'Loader settled',
      'Action settled',
    ]);
    expect(items[0]?.querySelector('pre')?.textContent).toBe('{\n  "url": "/"\n}');
    expect(items[1]?.querySelector('code')?.textContent).toEndWith('…');
    expect(items[2]?.querySelector('pre')?.textContent).toBe('undefined');
    expect(view().textContent).toContain('3 events');
  });

  test('Clear empties the log and tells the canvas', () => {
    view().querySelector('button')?.click();
    expect(emitted).toContain(EVENTS.CLEAR);
    expect(title()).toBe('React Router');
  });

  test('another story starts a new log', () => {
    dispatchEvent(EVENTS.NAVIGATION, [{ key: 'n', data: {} }]);
    expect(view().querySelector('.soroe-panel-log-name')?.textContent).toBe('Navigate');
    dispatchEvent(STORY_CHANGED, ['c--d']);
    expect(title()).toBe('React Router');
  });
});

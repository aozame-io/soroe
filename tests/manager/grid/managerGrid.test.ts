/** The grid page in the manager: its button, address, choices and the toolbar over it. */
import { beforeAll, describe, expect, test } from 'bun:test';

import { isRecord } from '../../../src/guards';
import { deliver, flush, setupDom } from '../../dom';
import { $, $$, bootManager, type Boot, entry, managerConfigScript, path } from '../../managerBoot';

setupDom(managerConfigScript());

type Seen = { target: Element; isIntersecting: boolean };
let see: (entries: Seen[]) => void = () => undefined;

let boot: Boot;
beforeAll(async () => {
  // happy-dom has no layout: the test says which cells are in view
  Object.assign(globalThis, {
    IntersectionObserver: class {
      constructor(run: (entries: Seen[]) => void) {
        see = run;
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    },
  });
  boot = await bootManager({
    url: '/?path=/grid/',
    entries: [
      entry('Forms/Button', 'Primary'),
      entry('Forms/Button', 'Secondary'),
      entry('Forms/Button', 'Docs', { type: 'docs' }),
      entry('Pages/Home', 'Basic', { tags: ['dev', 'new'] }),
    ],
  });
});

const names = (): (string | null)[] => $$('.soroe-grid-name').map((e) => e.textContent);
const choose = async (title: string): Promise<void> => {
  const label = $$('.soroe-grid-choices label').find((e) => e.textContent === title);
  label?.querySelector('input')?.click();
  await flush();
};
const searchFor = async (words: string): Promise<void> => {
  const input = $('.soroe-grid-search input');
  if (!(input instanceof HTMLInputElement)) throw new Error('no search box');
  input.value = words;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await Bun.sleep(80); // it waits for the next key
  await flush();
};
const tool = (label: string): HTMLButtonElement => {
  const found = $$('.soroe-toolbar button').find((b) =>
    (b.getAttribute('aria-label') ?? '').startsWith(label),
  );
  if (!(found instanceof HTMLButtonElement)) throw new Error(label);
  return found;
};
const isOpen = (): boolean => $('#app').classList.contains('is-over-canvas');

describe('the grid page', () => {
  test('opens from its address, with a cell for each component and the toolbar', () => {
    expect(isOpen()).toBe(true);
    expect($('#app').classList.contains('is-page')).toBe(false);
    expect($('#app').classList.contains('no-panel')).toBe(true);
    expect(names()).toEqual(['Button', 'Home']);
    expect($('.soroe-grid h1').textContent).toBe('All components');
    expect($('.soroe-grid-count').textContent).toBe('2');
  });

  test('says nothing of changes in a catalog that does not know what changed', () => {
    expect($$('.soroe-grid-only, .soroe-grid-change, .soroe-since')).toHaveLength(0);
  });

  test('marks no row of the sidebar, because no story is on screen', async () => {
    // Open the groups down to the stories
    // oxlint-disable-next-line no-restricted-syntax -- 1 段ずつ開く
    for (let level = 0; level < 3; level += 1) {
      $$('nav [role="treeitem"][aria-expanded="false"] > :first-child').forEach((row) => {
        if (row instanceof HTMLElement) row.click();
      });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush();
    }
    expect($$('nav [role="treeitem"]').length).toBeGreaterThan(4);
    expect($$('nav [aria-selected="true"]')).toHaveLength(0);
  });

  test('tools for one story are disabled there, and what a story fixes is not', async () => {
    deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, boot.preview.win);
    deliver(
      {
        type: 'storyPrepared',
        id: 'forms/button--primary',
        args: {},
        initialArgs: {},
        argTypes: {},
        parameters: {},
        storyGlobals: { backgrounds: { value: 'dark' } },
      },
      boot.preview.win,
    );
    await flush();
    expect(tool('Open canvas in new tab').disabled).toBe(true);
    expect(tool('Toggle addons panel').disabled).toBe(true);
    expect(tool('Viewport').disabled).toBe(false);
    expect(tool('Apply a grid to the preview').disabled).toBe(false);
    tool('Remount component').click();
  });

  test('a cell in view is drawn without its interactions, and without the rulers', async () => {
    const { postToGrid } = await import('../../../src/client/manager/canvas/grid');
    const cell = $('.soroe-grid-picture');
    see([{ target: cell, isIntersecting: true }]);
    deliver({ type: 'previewReady', globalTypes: {}, initialGlobals: {} }, boot.preview.win);
    const asked = boot.preview.posted.findLast(
      (msg) => isRecord(msg) && msg['type'] === 'selectStory' && msg['autoplay'] === false,
    );
    expect(asked).toMatchObject({ id: 'forms/button--primary', viewMode: 'story' });
    postToGrid({ type: 'setGlobals', globals: { measureEnabled: true, theme: 'dark' } });
    postToGrid({ type: 'setCurrentStory', id: 'x', viewMode: 'story' } as never);
    expect(boot.preview.posted.at(-1)).toEqual({
      soroe: true,
      type: 'setGlobals',
      globals: { measureEnabled: false, theme: 'dark' },
    });
  });

  test('shows all stories, in the chosen size, and one group', async () => {
    await choose('Stories');
    expect(names()).toEqual(['Primary', 'Secondary', 'Basic']);
    await choose('Large');
    expect($('.soroe-grid').dataset['size']).toBe('l');
    tool('Zoom out').click();
    tool('Zoom out').click();
    tool('Zoom out').click();
    expect($('.soroe-grid').dataset['size']).toBe('s');
    tool('Reset zoom').click();
    expect($('.soroe-grid').dataset['size']).toBe('m');
    const select = $('.soroe-grid-choices select');
    if (!(select instanceof HTMLSelectElement)) throw new Error('no select');
    select.value = 'Pages';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    expect([path(), names()]).toEqual(['/grid/Pages', ['Basic']]);
  });

  test('closes and opens a section, or all of them', async () => {
    const section = (title: string): HTMLElement => {
      const found = $$('.soroe-grid-section h2 button').find((b) =>
        b.textContent.startsWith(title),
      );
      if (found === undefined) throw new Error(title);
      return found;
    };
    const press = async (button: HTMLElement | undefined): Promise<void> => {
      button?.click();
      await flush();
    };
    const all = (title: string) =>
      $$('.soroe-grid-folds button').find((b) => b.textContent === title);
    await choose('Components');
    const select = $('.soroe-grid-choices select');
    if (!(select instanceof HTMLSelectElement)) throw new Error('no select');
    select.value = '';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await flush();
    await press(section('Forms'));
    expect(names()).toEqual(['Home']);
    expect(section('Forms').getAttribute('aria-expanded')).toBe('false');
    expect(section('Forms').textContent).toBe('Forms1');
    await press(all('Collapse all'));
    expect(names()).toEqual([]);
    expect(localStorage.getItem('soroe:gridClosed')).toBe('["Forms","Pages"]');

    // What is found shows, and the sections are as before afterwards
    await searchFor('secondary');
    expect(names()).toEqual(['Button']);
    expect($('.soroe-grid-name').getAttribute('href')).toBe('?path=/story/forms/button--secondary');
    await press(section('Forms'));
    expect(names()).toEqual([]);
    await searchFor('nothing like it');
    expect($('.soroe-grid').textContent).toContain('No stories match your search.');
    await searchFor('');
    expect($$('.soroe-grid-section')).toHaveLength(2);
    expect(names()).toEqual([]);

    await press(all('Expand all'));
    expect(names()).toEqual(['Button', 'Home']);
    await choose('Stories');
  });

  test('lists a preview, the name and the group in a line, and remembers it', async () => {
    await choose('Components');
    await choose('List');
    const rows = (): string[] =>
      $$('.soroe-grid-row').map((row) =>
        [...row.children].map((e) => (e.matches('[data-story]') ? '*' : e.textContent)).join('|'),
      );
    expect(rows()).toEqual(['*|Button|Forms', '*|Home|Pages']);
    expect(localStorage.getItem('soroe:gridView')).toBe('"list"');

    const all = (title: string) =>
      $$('.soroe-grid-folds button').find((b) => b.textContent === title);
    all('Collapse all')?.click();
    await flush();
    expect(rows()).toEqual([]);
    await searchFor('secondary');
    expect(rows()).toEqual(['*|Button|Forms']);
    expect($('.soroe-grid-name').getAttribute('href')).toBe('?path=/story/forms/button--secondary');
    const { liveText } = await import('../../../src/client/manager/ui');
    expect(liveText.textContent).toBe('1 result');
    await searchFor('');
    all('Expand all')?.click();
    await flush();
    await choose('Stories');
    expect(rows()).toEqual([
      '*|Primary|Forms / Button',
      '*|Secondary|Forms / Button',
      '*|Basic|Pages / Home',
    ]);

    await choose('Cards');
    expect($$('.soroe-grid-cell')).toHaveLength(3);
  });

  test('the cards and the list each keep a size, which the zoom changes too', async () => {
    const size = () => $('.soroe-grid').dataset['size'];
    const kept = () => ['gridSize', 'gridListSize'].map((k) => localStorage.getItem(`soroe:${k}`));
    await choose('Large');
    await choose('List');
    expect(size()).toBe('m');
    await choose('Small');
    expect([size(), kept()]).toEqual(['s', ['"l"', '"s"']]);
    tool('Zoom in').click();
    await flush();
    expect([size(), kept()]).toEqual(['m', ['"l"', '"m"']]);
    await choose('Cards');
    expect(size()).toBe('l');
    await choose('Medium');
  });

  test('a cell opens its story; the button and Back show the grid again', async () => {
    const page = $('.soroe-grid').parentElement;
    if (page === null) throw new Error('no page');
    page.scrollTop = 120;
    page.dispatchEvent(new Event('scroll'));
    $$('.soroe-grid-name').at(-1)?.click();
    await flush();
    expect([isOpen(), path()]).toEqual([false, '/story/pages/home--basic']);
    expect($$('.soroe-grid')).toHaveLength(0);
    const open = $$('.soroe-sidebar button').find(
      (b) => b.getAttribute('aria-label')?.includes('grid') === true,
    );
    open?.click();
    await flush();
    expect([isOpen(), path()]).toEqual([true, '/grid/']);
    expect(open?.getAttribute('aria-pressed')).toBe('true');
    expect(page.scrollTop).toBe(120);
  });

  test('the button leads back to the story when the grid is open', async () => {
    const button = $$('.soroe-sidebar button').find(
      (b) => b.getAttribute('aria-label')?.includes('grid') === true,
    );
    button?.click();
    await flush();
    expect([isOpen(), path()]).toEqual([false, '/story/pages/home--basic']);
    expect(button?.getAttribute('aria-pressed')).toBe('false');
    button?.click();
    await flush();
    expect([isOpen(), path()]).toEqual([true, '/grid/']);
  });

  test('leaves the grid also when no story was shown before', async () => {
    const { state } = await import('../../../src/client/manager/state');
    const { backToStory } = await import('../../../src/client/manager/settings/backToStory');
    const { selectedId } = state;
    state.selectedId = undefined;
    backToStory({} as never);
    expect([isOpen(), path()]).toEqual([false, null]);
    state.selectedId = selectedId;
    $$('.soroe-sidebar button')
      .find((b) => b.getAttribute('aria-label')?.includes('grid') === true)
      ?.click();
    await flush();
    expect(isOpen()).toBe(true);
  });

  test('follows the filters of the sidebar', async () => {
    const { state } = await import('../../../src/client/manager/state');
    state.tagFilters = { included: ['new'], excluded: [] };
    const { renderGrid } = await import('../../../src/client/manager/canvas/grid');
    renderGrid({} as never);
    await flush();
    expect(names()).toEqual(['Basic']);
  });
});

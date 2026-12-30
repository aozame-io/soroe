/** Sidebar tag filters (Storybook's filter panel, `tags` in the config, the URL's `tags=`). */
import { beforeAll, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- 型だけ（本体は setupDom の後に import する）
import type * as TagFilter from '../../../src/ui/manager/search/tagFilter';
import { flush, setupDom } from '../../support/dom';
import { $, $$, bootManager, entry, key, managerConfigScript } from '../../support/managerBoot';

setupDom(
  managerConfigScript({
    tags: {
      experimental: { defaultFilterSelection: 'exclude' },
      internal: { hideFromSidebar: true },
      secret: { hideFromFilterPanel: true },
      broken: 'nope',
    },
  }),
);

const ENTRIES = [
  entry('Button', 'Docs', { type: 'docs', tags: ['dev', 'autodocs'] }),
  entry('Button', 'Primary', { tags: ['dev', 'stable'] }),
  entry('Button', 'Clicks', { tags: ['dev', 'play-fn', 'stable'] }),
  entry('Button', 'Beta', { tags: ['dev', 'experimental'] }),
  entry('Button', 'Internal', { tags: ['dev', 'internal'] }),
  entry('Button', 'Hidden', { tags: ['test'] }), // `!dev`
  entry('Button', 'Secret', { tags: ['dev', 'secret'] }),
  entry('Button', 'Works', {
    id: 'button--clicks:works',
    subtype: 'test',
    parent: 'button--clicks',
    parentName: 'Clicks',
    tags: ['dev', 'test-fn'],
  }),
];

const shown = (): string[] =>
  $$('.soroe-sidebar-body .soroe-leaf').map((l) => l.dataset['id'] ?? '');
const button = (): HTMLElement => $('.soroe-filter > .soroe-toolbar-tool');
const tags = (): string | null => new URLSearchParams(location.search).get('tags');
const checkbox = (label: string): HTMLInputElement => {
  const el = document.querySelector<HTMLInputElement>(
    `.soroe-filter-panel input[aria-label="${label}"]`,
  );
  if (el === null) throw new Error(`no checkbox ${label}`);
  return el;
};
const click = (sel: string): void => {
  $(sel).click();
};

// loaded after the DOM exists (the manager state reads its config from the page)
let logic: typeof TagFilter;

beforeAll(async () => {
  logic = await import('../../../src/ui/manager/search/tagFilter');
  await bootManager({ url: '/?path=/story/button--primary', entries: ENTRIES });
});

describe('tag filter logic', () => {
  test('URL form, with $docs / $play / $test for the built-ins', () => {
    expect(logic.parseTagsParam('a;!b;$docs;;!$test')).toEqual({
      included: ['a', '_docs'],
      excluded: ['b', '_test'],
    });
    expect(logic.serializeTagsParam({ included: ['z', '_play'], excluded: ['b'] })).toBe(
      '$play;z;!b',
    );
  });

  test('one match per kind to include, no match to exclude', () => {
    const e = entry('A', 'B', { tags: ['dev', 'x'] });
    expect(logic.matchesTags(e, { included: [], excluded: [] })).toBe(true);
    expect(logic.matchesTags(e, { included: ['x', 'y'], excluded: [] })).toBe(true);
    expect(logic.matchesTags(e, { included: ['x', '_docs'], excluded: [] })).toBe(false);
    expect(logic.matchesTags(e, { included: [], excluded: ['x'] })).toBe(false);
    expect(logic.matchesTags(e, { included: [], excluded: ['_docs', '_play', '_test'] })).toBe(
      true,
    );
  });
});

describe('sidebar', () => {
  test('the config hides tags and sets the default selection', () => {
    expect(shown()).toEqual([
      'button--docs',
      'button--primary',
      'button--clicks',
      'button--secret',
    ]);
    expect(button().getAttribute('aria-label')).toBe('1 active tag filter');
    expect(tags()).toBeNull(); // the default selection is not written
  });

  test('the panel: built-ins and tags with counts, include, exclude, reset', () => {
    button().click();
    const labels = $$('.soroe-filter-label > span').map((s) => s.textContent);
    expect(labels).toEqual([
      'Documentation',
      'Play',
      'Testing',
      'experimental (excluded)',
      'stable',
    ]);
    expect($$('.soroe-filter-count').map((c) => c.textContent)).toEqual(['1', '1', '1', '1', '2']);

    checkbox('tag filter: stable').click();
    expect(shown()).toEqual(['button--primary', 'button--clicks']);
    expect(tags()).toBe('stable;!experimental');
    expect(button().getAttribute('aria-label')).toBe('2 active tag filters');

    $$('.soroe-filter-invert')[0]?.click(); // exclude Documentation
    expect(tags()).toBe('stable;!$docs;!experimental');
    checkbox('built-in filter: exclude Documentation').click(); // unchecking removes it
    checkbox('built-in filter: Play').click();
    expect(shown()).toEqual(['button--clicks']);

    click('#deselect-all');
    expect(tags()).toBe('');
    expect(shown()).toContain('button--beta');
    // every built-in OR'ed, every tag OR'ed, both kinds AND'ed
    click('#select-all');
    expect(shown()).toEqual(['button--clicks']);
    click('#reset-filters');
    expect(tags()).toBeNull();
    expect(($('#reset-filters') as HTMLButtonElement).disabled).toBe(true);

    // excluded → Include puts it back as included
    const experimental = $$('.soroe-filter-item').find((i) =>
      i.textContent.includes('experimental'),
    );
    experimental?.querySelector<HTMLElement>('.soroe-filter-invert')?.click();
    expect(shown()).toEqual(['button--beta']);
    click('#reset-filters');

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect($('.soroe-filter-panel').hidden).toBe(true);
    button().click();
    button().click();
    expect($('.soroe-filter-panel').hidden).toBe(true);
    // A press in the canvas is an event of its own document: here, the window loses the focus
    button().click();
    expect($('.soroe-filter-panel').hidden).toBe(false);
    globalThis.dispatchEvent(new Event('blur'));
    expect($('.soroe-filter-panel').hidden).toBe(true);
  });

  test('the panel takes the focus, and gives it back on Escape or lets it go', () => {
    const panel = $('.soroe-filter-panel');
    button().click();
    expect(panel.contains(document.activeElement)).toBe(true);
    key('Escape', {}, document.activeElement as HTMLElement);
    expect(document.activeElement).toBe(button());
    expect(panel.hidden).toBe(true);
    button().click();
    $('.soroe-search').focus();
    expect(panel.hidden).toBe(true);
    $('.soroe-search').blur();
  });

  test('a tags= URL wins over the default selection (back / forward too)', async () => {
    history.pushState(null, '', '/?path=/story/button--primary&tags=$play');
    globalThis.dispatchEvent(new PopStateEvent('popstate'));
    await flush();
    expect(shown()).toEqual(['button--clicks']);
    expect(button().getAttribute('aria-label')).toBe('1 active tag filter');
  });
});

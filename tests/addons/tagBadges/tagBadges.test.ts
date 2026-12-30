/** The tag badges addon: tag patterns, display rules, the sidebar labels and the toolbar tool. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

import type { API, SidebarItem } from '../../../src/manager';
import type { IndexEntry, StoryIndex } from '../../../src/shared/types';
import {
  badgesFor,
  badgeStyle,
  defaultConfig,
  type Display,
  getTagParts,
  matchTag,
  matchTags,
  shouldDisplay,
  styleText,
  type TagBadgeParameter,
} from '../../../src/ui/addons/tagBadges/shared';
import {
  getConfig,
  setConfig,
  visibleTools,
  type ManagerContext,
} from '../../../src/ui/manager/registry';
import { buildTree } from '../../../src/ui/manager/sidebar/sidebarTree';
import { loadAddons } from '../../../src/ui/manager/storybookApi';
import { drawnSidebar } from '../../support/drawnSidebar';

beforeAll(() => {
  GlobalRegistrator.register({ url: 'http://localhost:6006/' });
});
afterAll(async () => {
  await GlobalRegistrator.unregister();
});

describe('tag patterns', () => {
  test('parts split on the first colon', () => {
    expect(getTagParts('v:1.0:beta')).toEqual({ prefix: 'v', suffix: '1.0:beta' });
    expect(getTagParts('new')).toEqual({ prefix: 'new', suffix: null });
  });

  test('strings match whole tags, prefix / suffix strings whole parts, RegExps as written', () => {
    expect(matchTag('new', 'new')).toBe(true);
    expect(matchTag('news', 'new')).toBe(false);
    expect(matchTag('v:1.0.0', { prefix: 'v' })).toBe(true);
    expect(matchTag('private', { prefix: 'v' })).toBe(false);
    expect(matchTag('v', { prefix: 'v' })).toBe(false);
    expect(matchTag('private', /v/u)).toBe(true);
    expect(matchTag('compliant:a11y', { suffix: '^a11y$' })).toBe(true);
    expect(matchTag('x:y', { prefix: /^x$/u, suffix: /^z$/u })).toBe(false);
    expect(matchTags(['dev', 'beta', 'version:2.0.0'], [{ prefix: 'version' }, 'beta'])).toEqual([
      'beta',
      'version:2.0.0',
    ]);
  });
});

describe('display rules', () => {
  const plain: TagBadgeParameter = { tags: 'x', badge: { text: 'X' } };
  test('defaults: components and groups always, leaves skip inherited, never roots', () => {
    expect(shouldDisplay(plain, 'sidebar', 'component')).toBe('always');
    expect(shouldDisplay(plain, 'sidebar', 'story')).toBe('skip-inherited');
    expect(shouldDisplay(plain, 'sidebar', 'root')).toBe('never');
    expect(shouldDisplay(plain, 'toolbar', 'story')).toBe('always');
    expect(shouldDisplay(plain, 'toolbar', 'component')).toBe('never');
    expect(shouldDisplay(plain, 'mdx', 'component')).toBe('always');
  });

  test('booleans, types and objects; the first matching condition wins', () => {
    const custom = (display: Display): TagBadgeParameter => ({
      ...plain,
      display,
    });
    expect(shouldDisplay(custom({ toolbar: false }), 'toolbar', 'story')).toBe('never');
    expect(shouldDisplay(custom({ sidebar: true }), 'sidebar', 'story')).toBe('always');
    expect(shouldDisplay(custom({ toolbar: 'docs' }), 'toolbar', 'story')).toBe('never');
    expect(
      shouldDisplay(
        custom({ sidebar: [{ type: 'story', skipInherited: false }] }),
        'sidebar',
        'story',
      ),
    ).toBe('always');
  });

  test('default badges: version colours, pre-release short texts, each tag once', () => {
    const entry = {
      id: 'a',
      name: 'A',
      type: 'story',
      tags: ['dev', 'v:0.3.0', 'beta', 'rc', 'new'],
    };
    const shown = badgesFor(defaultConfig, 'toolbar', entry);
    expect(shown.map((s) => [s.tag, s.badge.text, s.badge.shortText])).toEqual([
      ['new', 'New', undefined],
      ['beta', 'Beta', 'β'],
      ['rc', 'Release candidate', 'rc'],
      ['v:0.3.0', '0.3.0', undefined],
    ]);
    expect(shown.at(-1)?.badge.style).toBe('turquoise');
    const stable = badgesFor(defaultConfig, 'toolbar', { ...entry, tags: ['version:1.2.0'] });
    expect(stable[0]?.badge.style).toBe('blue');
    const parent = { id: 'p', name: 'P', type: 'component', tags: ['new', 'beta'] };
    expect(badgesFor(defaultConfig, 'sidebar', entry, parent)[0]?.tag).toBe('rc');
    // A parent that has the tag but does not show it (display: never) does not hide it.
    const hidden = [
      {
        tags: 'new',
        badge: { text: 'N' },
        display: { sidebar: [{ type: 'story' as const, skipInherited: true }] },
      },
    ];
    expect(badgesFor(hidden, 'sidebar', entry, parent)[0]?.tag).toBe('new');
    expect(badgesFor(defaultConfig, 'sidebar', entry, { ...parent, type: 'root' })[0]?.tag).toBe(
      'new',
    );
    const custom = [{ tags: 'new', badge: { text: 'Mine' } }, ...defaultConfig];
    expect(badgesFor(custom, 'toolbar', { ...entry, tags: ['new'] })[0]?.badge.text).toBe('Mine');
    expect(badgesFor(defaultConfig, 'sidebar', { ...entry, type: 'root' })).toEqual([]);
  });

  test('styles: presets, custom objects, borders as rings; tooltips as text', () => {
    expect(badgeStyle('green')).toEqual({
      backgroundColor: 'hsl(130, 100%, 74%)',
      borderColor: 'hsl(130, 100%, 34%)',
      color: 'hsl(130, 100%, 6%)',
    });
    expect(badgeStyle('red')['color']).toBe('hsl(0, 100%, 94%)');
    expect(badgeStyle(undefined)).toEqual({});
    expect(
      styleText({ fontSize: 12, fontWeight: 700, color: 'red', borderColor: '#000', x: undefined }),
    ).toBe('font-size:12px;font-weight:700;color:red;box-shadow:inset 0 0 0 1px #000');
  });
});

const entry = (
  title: string,
  name: string,
  tags: string[],
  extra: Partial<IndexEntry> = {},
): IndexEntry => ({
  id: `${title.toLowerCase().replaceAll('/', '-')}--${name.toLowerCase()}`,
  title,
  name,
  exportName: name,
  importPath: './x.stories.ts',
  type: 'story',
  tags,
  ...extra,
});
const INDEX: StoryIndex = {
  v: 5,
  entries: Object.fromEntries(
    [
      entry('Forms/Button', 'Primary', ['dev', 'new', 'v:1.0.0']),
      entry('Forms/Button', 'Ghost', ['dev', 'new', 'v:1.0.0', 'deprecated']),
      entry('Forms/Input', 'Basic', ['dev', 'beta']),
      entry('Forms/Input', 'Basic test', ['dev', 'beta', 'danger'], {
        id: 'forms-input--basic-test',
        subtype: 'test',
        parent: 'forms-input--basic',
      }),
    ].map((e) => [e.id, e]),
  ),
};

describe('sidebar tree tags', () => {
  test('components and groups get the tags all their children share', () => {
    const [forms] = buildTree(INDEX);
    expect(forms?.tags).toEqual(['dev']);
    const [button, input] = forms?.children ?? [];
    expect(button?.tags).toEqual(['dev', 'new', 'v:1.0.0']);
    expect(button?.parent).toBe('Forms');
    expect(input?.children[0]?.children[0]?.parent).toBe('forms-input--basic');
  });

  test('filters that leave stories out do not change them', () => {
    const entries = Object.values(INDEX.entries).filter((e) => e.id === 'forms-button--ghost');
    const few: StoryIndex = { v: 5, entries: Object.fromEntries(entries.map((e) => [e.id, e])) };
    const button = (tree: ReturnType<typeof buildTree>): string[] | undefined =>
      tree[0]?.children[0]?.tags;
    expect(button(buildTree(few))).toContain('deprecated');
    expect(button(buildTree(few, INDEX))).toEqual(['dev', 'new', 'v:1.0.0']);
  });
});

describe('the addon in the manager', () => {
  let current = 'forms-button--ghost';
  const api = {
    getCurrentStoryData: () => {
      const e = INDEX.entries[current];
      return e === undefined
        ? undefined
        : { ...e, args: {}, initialArgs: {}, argTypes: {}, parameters: {} };
    },
    getData: (id: string) => INDEX.entries[id],
    on: () => () => undefined,
  } as unknown as API;

  beforeAll(async () => {
    setConfig({ sidebar: { showRoots: false } });
    await import('../../../src/ui/addons/tagBadges/manager');
    loadAddons(api);
  });

  const ctx = { storyId: current, viewMode: 'story', parameters: {} } as unknown as ManagerContext;
  const tool = () =>
    visibleTools(ctx, 'start')
      .find((t) => t.id === 'storybook/addon-tag-badges/tool')
      ?.render(ctx) ?? null;

  test('keeps the user sidebar options and adds its labels', () => {
    const { sidebar } = getConfig();
    expect(sidebar?.showRoots).toBe(false);
    expect(typeof sidebar?.renderLabel).toBe('function');
    expect(getConfig()['tagBadges']).toBe(defaultConfig);
  });

  test('sidebar: one badge per entry, children skip the badge of a parent', () => {
    const tree = drawnSidebar({
      tree: buildTree(INDEX),
      options: getConfig().sidebar,
      selectedId: undefined,
      expanded: new Set(['Forms', 'Forms/Button', 'Forms/Input', 'forms-input--basic']),
      matches: null,
      onSelect: () => undefined,
      onToggle: () => undefined,
    });
    const badge = (sel: string): string | null | undefined =>
      tree.querySelector(`${sel} .soroe-tag-badge`)?.textContent;
    const button = [...tree.querySelectorAll('button.is-component')].find((b) =>
      b.textContent.includes('Button'),
    );
    expect(button?.querySelector('.soroe-tag-badge')?.textContent).toBe('New');
    expect(button?.getAttribute('aria-label')).toBe('Button. New');
    // The component shows New and 1.0.0 (it has both), so its stories skip both.
    expect(badge('[data-id="forms-button--primary"]')).toBeUndefined();
    expect(badge('[data-id="forms-button--ghost"]')).toBe('Deprecated');
    expect(badge('[data-id="forms-input--basic"]')).toBeUndefined();
    expect(badge('[data-id="forms-input--basic-test"]')).toBe('Danger');
    expect(tree.querySelector('button.is-group .soroe-tag-badge')).toBeNull();
  });

  test('compact sidebar shows the short text with the full text as title', async () => {
    const { renderLabel } = await import('../../../src/ui/addons/tagBadges/managerHelpers');
    setConfig({ tagBadgesOptions: { compactSidebar: true } });
    const item: SidebarItem = {
      id: 'x',
      name: 'X',
      type: 'component',
      tags: ['deprecated'],
      parent: undefined,
    };
    const el = renderLabel(item);
    expect(el?.querySelector('.soroe-tag-badge')?.textContent).toBe('depr');
    expect(el?.querySelector('.soroe-tag-badge')?.getAttribute('title')).toBe('Deprecated');
    expect(renderLabel({ ...item, tags: [] })).toBeUndefined();
    // legacyTagIntersection: false shows the tags Storybook 11 gives a component
    const own = { ...item, tags: [], storyTags: ['deprecated'] };
    expect(renderLabel(own)).toBeUndefined();
    setConfig({ tagBadgesOptions: { legacyTagIntersection: false } });
    expect(renderLabel(own)?.textContent).toContain('Deprecated');
    setConfig({ tagBadgesOptions: {} });
  });

  test('toolbar: every badge of the current story, nothing without one', () => {
    const el = tool();
    expect(
      el instanceof HTMLElement
        ? [...el.querySelectorAll('.soroe-tag-badge')].map((b) => b.textContent)
        : [],
    ).toEqual(['New', 'Deprecated', '1.0.0']);
    current = 'forms-input--basic-test';
    const ofTest = tool();
    expect(ofTest instanceof HTMLElement ? ofTest.textContent : '').toBe('BetaDanger');
    current = 'missing';
    expect(tool()).toBeNull();
    setConfig({ tagBadges: [{ tags: 'zzz', badge: { text: 'Z', tooltip: 'zed' } }] });
    current = 'forms-button--ghost';
    expect(tool()).toBeNull();
  });

  test('a custom config with tooltips and styles', () => {
    setConfig({
      tagBadges: [
        {
          tags: 'new',
          badge: { text: 'Fresh', style: { color: 'red' }, tooltip: { title: 'T', desc: 'D' } },
        },
      ],
    });
    const el = tool();
    const b = el instanceof HTMLElement ? el.querySelector('.soroe-tag-badge') : null;
    expect(b?.getAttribute('style')).toContain('color:red');
    const box = b?.nextElementSibling;
    expect(b?.getAttribute('popovertarget')).toBe(box?.id ?? '');
    expect(box?.textContent).toBe('TD');
  });
});

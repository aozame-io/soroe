import { describe, expect, test } from 'bun:test';

import {
  dispatchEvent,
  findShortcut,
  listen,
  visiblePanels,
  visibleTools,
  type ManagerContext,
} from '../src/client/manager/registry';
import { matchShortcut, shortcutLabel } from '../src/client/manager/shortcut';
import { STORY_CHANGED } from '../src/coreEvents';
import {
  addons,
  types,
  useAddonState,
  useArgs,
  useChannel,
  useGlobals,
  useParameter,
} from '../src/manager';
import { ctx, fake } from './managerFake';

const key = (
  k: string,
  mods: Partial<Record<'alt' | 'meta' | 'shift', boolean>> = {},
  code?: string,
) => ({
  key: k,
  code,
  alt: false,
  meta: false,
  shift: false,
  ...mods,
});

describe('shortcuts (Storybook key collections)', () => {
  test('modifiers must match exactly; letters ignore case', () => {
    expect(matchShortcut(key('f', { alt: true }), ['alt', 'F'])).toBe(true);
    expect(matchShortcut(key('f'), ['alt', 'F'])).toBe(false);
    expect(matchShortcut(key('m'), ['M'])).toBe(true);
    expect(matchShortcut(key('m', { meta: true }), ['M'])).toBe(false);
    expect(matchShortcut(key('ArrowUp', { alt: true }), ['alt', 'ArrowUp'])).toBe(true);
    expect(matchShortcut(key(' '), ['space'])).toBe(true);
    expect(matchShortcut(key('x'), [])).toBe(false);
  });

  test('Alt+letter on macOS types another character: the physical key still matches', () => {
    expect(matchShortcut(key('ƒ', { alt: true }, 'KeyF'), ['alt', 'F'])).toBe(true);
    expect(matchShortcut(key('¡', { alt: true }, 'Digit1'), ['alt', '1'])).toBe(true);
  });

  test('a symbol ignores the Shift it needs unless the shortcut names it', () => {
    expect(matchShortcut(key('?', { shift: true }), ['?'])).toBe(true);
    expect(matchShortcut(key(',', { shift: true, meta: true }), ['control', 'shift', ','])).toBe(
      true,
    );
  });

  test('labels', () => {
    expect(shortcutLabel(['alt', 'F'])).toBe('alt F');
  });
});

const seen: string[] = [];

function NotesPanel(active: boolean): string {
  const [g, update] = useGlobals();
  const [current, updateArgs] = useArgs();
  const [count, setCount] = useAddonState('acme/notes', 0);
  useChannel({
    'acme/ping': (n: never) => {
      seen.push(`ping ${String(n)}`);
    },
  });
  return `${String(active)} ${String(useParameter('notes'))} ${String(g['theme'])} ${String(current['label'])} ${String(count)} ${typeof update} ${typeof updateArgs} ${typeof setCount}`;
}

describe('addons.register / addons.add (Storybook shape)', () => {
  const { api, globals, args } = fake;
  addons.register('acme/notes', (a) => {
    expect(a).toBe(api);
    addons.add('acme/notes/panel', {
      type: types.PANEL,
      title: 'Notes',
      paramKey: 'notes',
      disabled: (p) => p['notes'] === undefined,
      render: ({ active }) => NotesPanel(active === true),
    });
    addons.add('acme/notes/tool', {
      type: types.TOOL,
      title: 'Notes tool',
      match: ({ viewMode }) => viewMode === 'story',
      render: () => 'tool',
    });
    addons.add('acme/notes/extra', { type: types.TOOLEXTRA, title: 'Extra', render: () => null });
  });

  test('panels follow paramKey, disabled and match', () => {
    const shown = (c: ManagerContext) => visiblePanels(c).map((p) => p.id);
    expect(shown(ctx({ parameters: { notes: 'x' } }))).toContain('acme/notes/panel');
    expect(shown(ctx())).not.toContain('acme/notes/panel');
    expect(shown(ctx({ parameters: { notes: { disable: true } } }))).not.toContain(
      'acme/notes/panel',
    );
    expect(visibleTools(ctx(), 'start').map((t) => t.id)).toContain('acme/notes/tool');
    expect(visibleTools(ctx({ viewMode: 'docs' }), 'start').map((t) => t.id)).not.toContain(
      'acme/notes/tool',
    );
    expect(visibleTools(ctx(), 'end').map((t) => t.id)).toContain('acme/notes/extra');
  });

  test('render gets { active } and the hooks read the current state', () => {
    const panel = visiblePanels(ctx({ parameters: { notes: 'x' } })).find(
      (p) => p.id === 'acme/notes/panel',
    );
    const el = {} as HTMLElement;
    expect(panel?.render(ctx(), el)).toBe('true hello light Hi 0 function function function');
    globals['theme'] = 'dark';
    args['label'] = 'Yo';
    void api.setAddonState('acme/notes', 3);
    expect(panel?.render(ctx(), el)).toBe('true hello dark Yo 3 function function function');
  });

  test('useChannel subscribes once per call site, with the latest handlers', () => {
    const panel = visiblePanels(ctx({ parameters: { notes: 'x' } })).find(
      (p) => p.id === 'acme/notes/panel',
    );
    panel?.render(ctx(), {} as HTMLElement);
    panel?.render(ctx(), {} as HTMLElement);
    api.emit('acme/ping', 1);
    expect(seen).toEqual(['ping 1']);
  });

  test('core events reach listeners by their Storybook names', () => {
    const changed: unknown[] = [];
    const off = listen(STORY_CHANGED, (id: never) => {
      changed.push(id);
    });
    dispatchEvent(STORY_CHANGED, ['a--b']);
    off();
    dispatchEvent(STORY_CHANGED, ['a--c']);
    expect(changed).toEqual(['a--b']);
  });

  test('addons.setConfig merges; getConfig reads it back', () => {
    addons.setConfig({ selectedPanel: 'acme/notes/panel' });
    addons.setConfig({ showToolbar: false });
    expect(addons.getConfig()).toMatchObject({
      selectedPanel: 'acme/notes/panel',
      showToolbar: false,
    });
    addons.setConfig({ showToolbar: true });
  });

  test('registered shortcuts are found by key event', () => {
    expect(findShortcut(key('q', { alt: true, shift: true }))).toBeUndefined();
  });
});

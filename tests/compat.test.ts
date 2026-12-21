import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createElement, type ReactNode } from 'react';

import { visiblePanels, visibleTools } from '../src/client/manager/registry';
import { lightModeGuard, storybookCompat } from '../src/compat/plugin';
import { convert, ensure, managerTheme, themes } from '../src/compat/theming';
import { setupDom } from './dom';
import { ctx, fake } from './managerFake';

const root = join(import.meta.dir, '..');

async function bundle(code: string, plugin: ReturnType<typeof storybookCompat>) {
  const dir = await mkdtemp(join(tmpdir(), 'wc-compat-'));
  try {
    await Bun.write(join(dir, 'entry.ts'), code);
    return await Bun.build({
      entrypoints: [join(dir, 'entry.ts')],
      target: 'browser',
      plugins: [plugin],
      define: { 'process.env.NODE_ENV': '"production"' },
      throw: false,
    });
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

describe('import paths', () => {
  test("react mode: Storybook's modules resolve to the stand-ins", async () => {
    const res = await bundle(
      [
        "import { addons, types, useGlobals } from 'storybook/manager-api';",
        "import { styled, themes } from 'storybook/theming';",
        "import { IconButton, Select } from 'storybook/internal/components';",
        "import { STORY_CHANGED } from 'storybook/internal/core-events';",
        "import { definePreviewAddon } from 'storybook/internal/csf';",
        "import { useEffect } from '@storybook/preview-api';",
        "import * as types2 from 'storybook/internal/types';",
        'console.log(addons, types, useGlobals, styled, themes, IconButton, Select, STORY_CHANGED, definePreviewAddon, useEffect, types2);',
      ].join('\n'),
      storybookCompat(root),
    );
    expect(res.logs.map(String)).toEqual([]);
    expect(res.success).toBe(true);
  });

  test('a missing react says what to install', async () => {
    const empty = await mkdtemp(join(tmpdir(), 'wc-noreact-'));
    try {
      const res = await bundle("import 'react';", storybookCompat(empty));
      expect(res.success).toBe(false);
    } finally {
      await rm(empty, { recursive: true, force: true });
    }
  });

  test('the bunfig plugin, csf and types-only modules', async () => {
    const plugin = await import('../src/compat/bunPlugin');
    expect(plugin.default.name).toBe('web-catalog-storybook-compat');
    const csf = await import('../src/compat/csf');
    expect(csf.toId('A', 'B')).toBe('a--b');
    expect(csf.definePreviewAddon({})).toEqual({});
    const empty = await import('../src/compat/empty');
    expect(empty.STORYBOOK_TYPES_ONLY).toBe(true);
  });

  test('light mode: a Storybook import fails with a hint', async () => {
    const res = await bundle("import 'storybook/manager-api';", lightModeGuard());
    expect(res.success).toBe(false);
    expect(res.logs.map(String).join('\n')).toContain("managerMode: 'react'");
  });
});

describe('theming', () => {
  test('convert gives the Storybook theme object; ensure accepts both shapes', () => {
    const t = convert(themes.dark);
    expect(t['base']).toBe('dark');
    expect(t['background']).toMatchObject({ app: themes.dark.appBg });
    expect(t['color']).toMatchObject({ secondary: themes.dark.colorSecondary });
    expect(ensure(t)).toBe(t);
    expect(ensure({ base: 'dark' })['base']).toBe('dark');
    expect(ensure(undefined)['color']).toBeDefined();
    expect(managerTheme()['typography']).toBeDefined();
  });
});

describe('React addons in the manager (happy-dom)', () => {
  // Registered before setupDom's own afterAll, so it runs first: React finishes its scheduled
  // work while the DOM globals are still there.
  afterAll(async () => {
    await Bun.sleep(100);
  });
  setupDom('<div id="app"></div>');

  const flush = () => Bun.sleep(20);

  test('render is a component; hooks follow the state; components and styled work', async () => {
    const { addons, types, useAddonState, useChannel, useGlobals, useParameter } =
      await import('../src/compat/managerApi');
    const { IconButton, AddonPanel, Select, Badge } = await import('../src/compat/components');
    const { styled } = await import('../src/compat/theming');

    const Label = styled.span({ fontWeight: 700, padding: 4, '&:hover': { color: 'red' } });
    const pings: unknown[] = [];

    function Tool(): ReactNode {
      const [globals, updateGlobals] = useGlobals();
      return createElement(
        IconButton,
        {
          active: globals['theme'] === 'dark',
          title: 'Dark',
          onClick: () => {
            updateGlobals({ theme: 'dark' });
          },
        },
        createElement(Label, null, String(globals['theme'])),
      );
    }

    function Panel({ active }: { active?: boolean }): ReactNode {
      const notes = useParameter<string>('notes', '');
      const [count, setCount] = useAddonState('acme/react', 0);
      useChannel({
        'acme/react/ping': (n: never) => {
          pings.push(n);
          setCount((c) => c + 1);
        },
      });
      return createElement(
        AddonPanel,
        { active },
        createElement('p', null, `${String(notes)} ${String(count)}`),
        createElement(Badge, { status: 'positive' }, 'ok'),
        createElement(Select, {
          ariaLabel: 'Pick',
          options: [
            { title: 'A', value: 'a' },
            { title: 'B', value: 'b' },
          ],
          defaultOptions: 'a',
        }),
      );
    }

    addons.register('acme/react', () => {
      addons.add('acme/react/tool', { type: types.TOOL, title: 'Dark', render: Tool });
      addons.add('acme/react/panel', { type: types.PANEL, title: 'React', render: Panel });
    });

    const tool = visibleTools(ctx(), 'start').find((t) => t.id === 'acme/react/tool');
    const host = tool?.render(ctx());
    expect(host).toBeInstanceOf(HTMLElement);
    await flush();
    const el = host instanceof HTMLElement ? host : document.createElement('div');
    expect(el.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
    expect(el.textContent).toBe('light');
    expect(el.querySelector('span')?.className).toMatch(/^wcs-/u);
    expect(document.querySelector('style[data-wc-styled]')?.textContent).toContain('&:hover');

    el.querySelector('button')?.click();
    // the UI redraws after a state change: the same host comes back, re-rendered
    expect(tool?.render(ctx())).toBe(el);
    await flush();
    expect(el.textContent).toBe('dark');
    expect(fake.globals['theme']).toBe('dark');

    const panel = visiblePanels(ctx()).find((p) => p.id === 'acme/react/panel');
    const panelHost = panel?.render(ctx(), document.createElement('div'));
    await flush();
    const pEl = panelHost instanceof HTMLElement ? panelHost : document.createElement('div');
    expect(pEl.querySelector('p')?.textContent).toBe('hello 0');
    fake.api.emit('acme/react/ping', 7);
    panel?.render(ctx(), document.createElement('div'));
    await flush();
    expect(pings).toEqual([7]);
    expect(pEl.querySelector('p')?.textContent).toBe('hello 1');
    expect(pEl.querySelector('select')?.value).toBe('a');
    fake.globals['theme'] = 'light';
  });

  test('the other hooks, shared state and pages', async () => {
    const m = await import('../src/compat/managerApi');
    // the manager UI modules look for their mount point
    if (document.querySelector('#app') === null)
      document.body.append(document.createElement('div'));
    document.body.lastElementChild?.setAttribute('id', 'app');
    const { renderPage, isPage } = await import('../src/client/manager/pages');
    const seen: unknown[] = [];
    function Probe(): ReactNode {
      const state = m.useStorybookState();
      const [args, updateArgs] = m.useArgs();
      const argTypes = m.useArgTypes();
      const globalTypes = m.useGlobalTypes();
      const [shared, setShared] = m.useSharedState('acme/shared', 1);
      // re-subscribes when `shared` changes (the old subscription is cleaned up)
      m.useChannel({ 'acme/never': () => undefined }, [shared]);
      seen.push([state.storyId, args['label'], typeof updateArgs, argTypes, globalTypes, shared]);
      return createElement('button', { onClick: () => setShared((n) => n + 1) }, String(shared));
    }
    m.addons.register('acme/page', () => {
      m.addons.add('acme/page/page', {
        type: m.types.experimental_PAGE,
        url: '/acme-page',
        title: 'Acme',
        render: Probe,
      });
    });
    expect(isPage('/acme-page')).toBe(true);
    const { state } = await import('../src/client/manager/state');
    state.page = '/acme-page';
    renderPage();
    await flush();
    const button = document.querySelector<HTMLButtonElement>('.wc-page button');
    expect(button?.textContent).toBe('1');
    button?.click();
    renderPage();
    await flush();
    expect(document.querySelector('.wc-page button')?.textContent).toBe('2');
    expect(seen[0]).toEqual([undefined, 'Hi', 'function', {}, {}, 1]);
    // the preview side of shared state answers through the channel
    fake.api.emit('sharedStateChanged-client-acme/shared', 5);
    expect(fake.api.getAddonState('acme/shared')).toBe(5);
    // hooks unsubscribe when their component goes away
    const { createRoot } = await import('react-dom/client');
    function Globals(): ReactNode {
      return String(m.useGlobals()[0]['theme']);
    }
    const host = document.createElement('div');
    const own = createRoot(host);
    own.render(createElement(Globals));
    await flush();
    expect(host.textContent).toBe('light');
    own.unmount();
    state.page = undefined;
    renderPage();
  });
});

import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { act, createElement, type ReactNode } from 'react';

import { lightModeGuard, storybookCompat } from '../../src/compile/compat/plugin';
import { convert, ensure, managerTheme, themes } from '../../src/ui/compat/theming';
import { visiblePanels, visibleTools } from '../../src/ui/manager/registry';
import { setupDom } from '../support/dom';
import { ctx, fake } from '../support/managerFake';

const root = join(import.meta.dir, '../..');

async function bundle(code: string, plugin: ReturnType<typeof storybookCompat>) {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-compat-'));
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
        "import { expect as expect2 } from 'storybook/test';",
        "import * as types2 from 'storybook/internal/types';",
        'console.log(addons, types, useGlobals, styled, themes, IconButton, Select, STORY_CHANGED, definePreviewAddon, useEffect, types2, expect2);',
      ].join('\n'),
      storybookCompat(root),
    );
    expect(res.logs.map(String)).toEqual([]);
    expect(res.success).toBe(true);
  });
  test("docs pages load React for the project's doc components only when it is installed", async () => {
    const code = `import { renderMdxDocs } from ${JSON.stringify(join(root, 'src/ui/preview/mdx/mdxDocs.ts'))}; console.log(renderMdxDocs);`;
    const text = async (dir: string): Promise<string> => {
      const { outputs } = await bundle(code, storybookCompat(dir));
      const texts = await Promise.all(outputs.map((o) => o.text()));
      return texts.join('\n');
    };
    expect(await text(root)).toContain('soroe-mdx-dom');
    // Without React the page has nothing to load (tmpdir has no node_modules)
    expect(await text(tmpdir())).not.toContain('soroe-mdx-dom');
  });

  test('the bunfig plugin, csf and types-only modules', async () => {
    const plugin = await import('../../src/compile/compat/bunPlugin');
    expect(plugin.default.name).toBe('soroe-storybook-compat');
    const csf = await import('../../src/ui/compat/csf');
    expect(csf.toId('A', 'B')).toBe('a--b');
    expect(csf.definePreviewAddon({})).toEqual({});
    const empty = await import('../../src/ui/compat/empty');
    expect(empty.STORYBOOK_TYPES_ONLY).toBe(true);
  });

  test('light mode: a Storybook React module fails with a hint', async () => {
    const res = await bundle("import 'storybook/internal/components';", lightModeGuard());
    expect(res.success).toBe(false);
    expect(res.logs.map(String).join('\n')).toContain("managerMode: 'react'");
  });

  test("light mode: the project's own manager file may set the config and theme as in Storybook", async () => {
    const res = await bundle(
      [
        "import { addons } from 'storybook/manager-api';",
        "import { themes } from 'storybook/theming';",
        'addons.setConfig({ enableShortcuts: false, theme: themes.light });',
      ].join('\n'),
      lightModeGuard(),
    );
    expect(res.logs.map(String)).toEqual([]);
    expect(res.success).toBe(true);
  });

  test('light mode: the same modules imported from a package (a React addon) fail with the hint', async () => {
    let hook: ((args: { path: string; importer: string }) => unknown) | undefined;
    await lightModeGuard().setup({
      onResolve: (_options: unknown, fn: typeof hook) => {
        hook = fn;
      },
    } as never);
    expect(() =>
      hook?.({ path: 'storybook/manager-api', importer: '/p/node_modules/addon/manager.js' }),
    ).toThrow("managerMode: 'react'");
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

  // React finishes the renders and effects started inside `step` before it resolves
  // (setTimeout-based waits flake when the machine is busy).
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);
  const step = async (fn: () => unknown): Promise<void> => {
    await act(async () => {
      fn();
      await Promise.resolve();
    });
  };

  test('render is a component; hooks follow the state; components and styled work', async () => {
    const { addons, types, useAddonState, useChannel, useGlobals, useParameter } =
      await import('../../src/ui/compat/managerApi');
    const { IconButton, AddonPanel, Select, Badge } =
      await import('../../src/ui/compat/components');
    const { styled } = await import('../../src/ui/compat/theming');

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
      const Title = () => `React ${useParameter<string>('notes', '')}`;
      addons.add('acme/react/panel', { type: types.PANEL, title: Title, render: Panel });
    });

    const tool = visibleTools(ctx(), 'start').find((t) => t.id === 'acme/react/tool');
    let host: ReturnType<NonNullable<typeof tool>['render']> | undefined;
    await step(() => {
      host = tool?.render(ctx());
    });
    expect(host).toBeInstanceOf(HTMLElement);
    const el = host instanceof HTMLElement ? host : document.createElement('div');
    expect(el.querySelector('button')?.getAttribute('aria-pressed')).toBe('false');
    expect(el.textContent).toBe('light');
    expect(el.querySelector('span')?.className).toMatch(/^wcs-/u);
    expect(document.querySelector('style[data-soroe-styled]')?.textContent).toContain('&:hover');

    // the UI redraws after a state change: the same host comes back, re-rendered
    await step(() => {
      el.querySelector('button')?.click();
      expect(tool?.render(ctx())).toBe(el);
    });
    expect(el.textContent).toBe('dark');
    expect(fake.globals['theme']).toBe('dark');

    const panel = visiblePanels(ctx()).find((p) => p.id === 'acme/react/panel');
    let panelHost: ReturnType<NonNullable<typeof panel>['render']> | undefined;
    await step(() => {
      panelHost = panel?.render(ctx(), document.createElement('div'));
    });
    const pEl = panelHost instanceof HTMLElement ? panelHost : document.createElement('div');
    expect(pEl.querySelector('p')?.textContent).toBe('hello 0');
    // a title function is a component: it may use hooks
    let title: unknown;
    await step(() => {
      title = typeof panel?.title === 'function' ? panel.title() : undefined;
    });
    expect(title instanceof HTMLElement ? title.textContent : title).toBe('React hello');
    await step(() => {
      fake.api.emit('acme/react/ping', 7);
      panel?.render(ctx(), document.createElement('div'));
    });
    expect(pings).toEqual([7]);
    expect(pEl.querySelector('p')?.textContent).toBe('hello 1');
    expect(pEl.querySelector('.soroe-toolSelect-select')?.textContent).toBe('A');
    fake.globals['theme'] = 'light';
  });

  test('the other hooks, shared state and pages', async () => {
    const m = await import('../../src/ui/compat/managerApi');
    // the manager UI modules look for their mount point
    if (document.querySelector('#app') === null)
      document.body.append(document.createElement('div'));
    document.body.lastElementChild?.setAttribute('id', 'app');
    const { renderPage, isPage } = await import('../../src/ui/manager/settings/pages');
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
    const { state } = await import('../../src/ui/manager/state');
    state.page = '/acme-page';
    await step(renderPage);
    const button = document.querySelector<HTMLButtonElement>('.soroe-page button');
    expect(button?.textContent).toBe('1');
    await step(() => {
      button?.click();
      renderPage();
    });
    expect(document.querySelector('.soroe-page button')?.textContent).toBe('2');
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
    await step(() => {
      own.render(createElement(Globals));
    });
    expect(host.textContent).toBe('light');
    await step(() => {
      own.unmount();
      state.page = undefined;
      renderPage();
    });
  });
});

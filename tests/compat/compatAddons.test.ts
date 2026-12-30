/** What React addons need beyond the common components: emotion's `jsx`, tabs, bars and the icons. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { act, createElement, type ReactElement, type ReactNode } from 'react';

import { storybookCompat } from '../../src/compile/compat/plugin';
import type { Theme } from '../../src/ui/compat/theming';
import { setupDom } from '../support/dom';

test('@storybook/icons is found through storybook when the addon does not depend on it', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-icons-'));
  try {
    const write = (path: string, text: string) => Bun.write(join(dir, path), text);
    // a strict node_modules layout: only `storybook` can see the icons
    const store = 'node_modules/storybook/node_modules/@storybook/icons';
    await write('node_modules/storybook/package.json', '{"name":"storybook"}');
    await write(`${store}/package.json`, '{"name":"@storybook/icons","main":"index.js"}');
    await write(`${store}/index.js`, 'export const ZoomIcon = "zoom-icon";');
    await write('entry.ts', "import { ZoomIcon } from '@storybook/icons'; console.log(ZoomIcon);");
    const build = () =>
      Bun.build({
        entrypoints: [join(dir, 'entry.ts')],
        plugins: [storybookCompat(dir)],
        throw: false,
      });
    const found = await build();
    expect(await found.outputs[0]?.text()).toContain('zoom-icon');
    await rm(join(dir, 'node_modules'), { recursive: true });
    const missing = await build();
    expect(missing.logs.map(String).join('\n')).toContain('@storybook/icons is not installed');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test('a missing react says what to install', async () => {
  const empty = await mkdtemp(join(tmpdir(), 'soroe-noreact-'));
  try {
    await Bun.write(join(empty, 'entry.ts'), "import 'react';");
    const { logs } = await Bun.build({
      entrypoints: [join(empty, 'entry.ts')],
      plugins: [storybookCompat(empty)],
      throw: false,
    });
    expect(logs.map(String).join('\n')).toContain(`react is not installed in ${empty}`);
  } finally {
    await rm(empty, { recursive: true, force: true });
  }
});

describe('storybook/theming/emotion and the box components (happy-dom)', () => {
  afterAll(async () => {
    await Bun.sleep(100);
  });
  setupDom('<div id="app"></div>');
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

  /** The CSS of the class made here that the markup uses. */
  function cssFor(html: string): string | undefined {
    const name = /wcs-[a-z0-9]+/u.exec(html)?.[0] ?? '-';
    const sheet = document.querySelector('style[data-soroe-styled]')?.textContent ?? '';
    return sheet.split(`.${name}{`)[1]?.split('}')[0];
  }

  test("emotion's jsx: the css prop becomes a class, and the parent's styles win", async () => {
    const t = await import('../../src/ui/compat/theming');
    const { renderToStaticMarkup } = await import('react-dom/server');

    // no css prop: plain createElement, with children as given
    expect(renderToStaticMarkup(t.jsx('b', null, 'x', 'y'))).toBe('<b>xy</b>');

    const Box = ({ className }: { className?: string }): ReactNode =>
      t.jsx('p', { css: t.css`color:red;gap:1px`, className }, 'in');
    const plain = renderToStaticMarkup(t.jsx(Box, { className: 'own' }));
    expect(plain).toMatch(/^<p class="wcs-[a-z0-9]+ own">in<\/p>$/u);
    // one class holding both styles, the parent's after the element's own
    const nested = renderToStaticMarkup(t.jsx(Box, { css: { color: 'blue' }, key: 'k' }));
    expect(nested).toMatch(/^<p class="wcs-[a-z0-9]+">in<\/p>$/u);
    expect(cssFor(nested)).toBe('color:red;gap:1px;color:blue;');

    // a css function gets the theme: the docs pages' default, or the nearest provider's
    const themed = t.jsx('i', { css: (theme: Theme) => ({ content: String(theme['base']) }) });
    expect(cssFor(renderToStaticMarkup(themed))).toBe('content:light;');
    const dark = createElement(t.ThemeProvider, { theme: { base: 'dark' } }, themed);
    expect(cssFor(renderToStaticMarkup(dark))).toBe('content:dark;');
    expect(renderToStaticMarkup(t.jsx('i', { css: null }))).toBe('<i></i>');
  });

  test("the boxes addons' doc blocks use: Placeholder, Bar, ActionBar, TabsView", async () => {
    const c = await import('../../src/ui/compat/components');
    const { createRoot } = await import('react-dom/client');
    const host = document.createElement('div');
    const root = createRoot(host);
    const step = (fn: () => void): Promise<void> =>
      act(async () => {
        fn();
        await Promise.resolve();
      });
    const show = (node: ReactElement): Promise<void> => step(() => root.render(node));

    await show(createElement(c.Placeholder, { className: 'own' }, 'Title', 'Why'));
    expect(host.querySelector('.own strong')?.textContent).toBe('Title');
    expect(host.querySelector('.own div')?.textContent).toBe('Why');

    const clicked: string[] = [];
    const actionItems = [
      { title: 'Hide', onClick: () => clicked.push('hide') },
      { title: 'Off', disabled: true, ariaLabel: 'Switched off' },
    ];
    await show(createElement(c.ActionBar, { actionItems }));
    host.querySelector('button')?.click();
    expect(clicked).toEqual(['hide']);
    expect(host.querySelectorAll('button:disabled')).toHaveLength(1);

    const tabs = [
      { id: 'off', title: 'Off', children: 'never', isDisabled: true },
      { id: 'a', title: 'A', children: 'first' },
      { id: 'b', title: () => 'B', children: () => 'second' },
    ];
    const picked: string[] = [];
    const onSelectionChange = (id: string): void => {
      picked.push(id);
    };
    const visible = (): string[] =>
      [...host.querySelectorAll<HTMLElement>('[role=tabpanel]')]
        .filter((el) => !el.hasAttribute('hidden'))
        .map((el) => el.textContent);
    // keeps its own selection, starting at the first enabled tab
    await show(createElement(c.TabsView, { tabs, onSelectionChange, key: 'own' }));
    expect(visible()).toEqual(['first']);
    await step(() => host.querySelectorAll<HTMLElement>('[role=tab]')[2]?.click());
    expect(picked).toEqual(['b']);
    expect(visible()).toEqual(['second']);
    expect(host.querySelector('[aria-selected=true]')?.textContent).toBe('B');
    // the parent decides, and every panel stays mounted
    const panelProps = { renderAllChildren: true, hasScrollbar: false };
    await show(createElement(c.TabsView, { tabs, selected: 'a', panelProps, key: 'controlled' }));
    expect(host.querySelectorAll('[role=tabpanel]')).toHaveLength(3);
    expect(visible()).toEqual(['first']);
    await show(createElement(c.TabsView, { tabs: [], key: 'empty' }));
    expect(host.textContent).toBe('Nothing found');
    await step(() => root.unmount());
  });
});

import { afterAll, describe, expect, test } from 'bun:test';

import { createElement } from 'react';

import { pick, setupDom, waitFor } from '../support/dom';

describe('storybook/internal/components and storybook/theming stand-ins (happy-dom)', () => {
  // Registered before setupDom's own afterAll, so it runs first: React finishes its scheduled
  // work while the DOM globals are still there.
  afterAll(async () => {
    await Bun.sleep(100);
  });
  setupDom('<div id="app"></div>');

  test('every component renders', async () => {
    const c = await import('../../src/ui/compat/components');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const html = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(c.Button, { variant: 'solid', ariaLabel: false, tooltip: 'Tip' }, 'Solid'),
        createElement(c.ToggleButton, { active: true, ariaLabel: 'Toggle' }, 'T'),
        createElement(c.AddonPanel, { active: false }, 'hidden'),
        createElement(c.Placeholder, null, 'Nothing'),
        createElement(c.Separator),
        createElement(c.Spaced, null, 'S'),
        createElement(c.Bar, null, 'B'),
        createElement(c.ScrollArea, null, 'Scroll'),
        createElement(c.Link, { href: '#x' }, 'Link'),
        createElement(c.TooltipLinkList, {
          links: [
            { id: 'a', title: 'A', href: '#a' },
            { id: 'b', title: 'B', active: true },
          ],
        }),
        createElement(c.TabButton, { active: true }, 'Tab'),
        createElement(c.H1, null, 'h1'),
        createElement(c.H2, null, 'h2'),
        createElement(c.H3, null, 'h3'),
        createElement(c.P, null, 'p'),
        createElement(c.Code, null, 'code'),
        createElement(c.Badge, null, 'plain'),
      ),
    );
    expect(html).toContain('class="soroe-button-btn"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain('hidden');
    expect(html).toContain('<a href="#a" role="menuitem" class="soroe-menu-item">A</a>');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('class="soroe-tabs-tab soroe-tabs-is-active"');

    const { createRoot } = await import('react-dom/client');
    const host = document.createElement('div');
    document.body.append(host);
    const reactRoot = createRoot(host);
    const picked: string[] = [];
    reactRoot.render(
      createElement(
        'div',
        null,
        createElement(
          c.WithTooltip,
          {
            tooltip: ({ onHide }: { onHide: () => void }) =>
              createElement('button', { className: 'hide', onClick: onHide }, 'close'),
          },
          'Open',
        ),
        createElement(c.Select, {
          ariaLabel: 'Pick',
          options: [
            { title: 'A', value: 'a' },
            { title: 'B', value: 'b' },
          ],
          onSelect: (v: string) => {
            picked.push(v);
          },
          onChange: (v: string) => {
            picked.push(`change ${v}`);
          },
        }),
      ),
    );
    // React draws when it has time for it
    await waitFor(() => host.querySelector('details') !== null);
    const details = host.querySelector('details');
    if (details !== null) {
      details.open = true;
      details.dispatchEvent(new Event('toggle'));
    }
    await waitFor(() => host.querySelector('.hide') !== null);
    host.querySelector<HTMLButtonElement>('.hide')?.click();
    await waitFor(() => host.querySelector('.hide') === null);
    const select = host.querySelector<HTMLElement>('.soroe-toolSelect-select');
    if (select === null) throw new Error('no select');
    pick(select, 'b');
    await waitFor(() => select.textContent === 'B');
    expect(select.getAttribute('aria-label')).toBe('Pick: B');
    expect(picked).toEqual(['b', 'change b']);
    reactRoot.unmount();
    host.remove();
  });

  test('styled, css, keyframes, Global, ThemeProvider and withTheme', async () => {
    const t = await import('../../src/ui/compat/theming');
    const { serialize } = await import('../../src/ui/compat/cssText');
    const spin = t.keyframes`from { rotate: 0deg } to { rotate: 360deg }`;
    expect(spin).toMatch(/^wck-/u);
    const shared = t.css({ margin: 0, zIndex: 2, lineHeight: 1.5 });
    expect(shared.styles).toBe('margin:0;z-index:2;line-height:1.5;');
    expect(String(shared)).toBe(shared.styles);
    expect(
      serialize(
        [
          shared,
          { '@media (width > 1px)': { color: 'blue' }, '.x': { padding: 2 } },
          (p: Record<string, unknown>) => (p['on'] === true ? 'gap:1px;' : null),
          { color: (p: Record<string, unknown>) => (p['on'] === true ? 'red' : 'black') },
          { border: false, opacity: [1] },
          true,
        ],
        { on: true },
      ),
    ).toBe(
      'margin:0;z-index:2;line-height:1.5;@media (width > 1px){color:blue;}& .x{padding:2px;}gap:1px;color:red;opacity:1;',
    );

    const Box = t.styled('section')`
      color: ${(p: Record<string, unknown>) => {
        const { theme } = p;
        return typeof theme === 'object' && theme !== null && 'tone' in theme
          ? String(theme.tone)
          : 'gray';
      }};
      animation: ${spin} 1s;
    `;
    const Wrapped = t.styled(Box)({ padding: 1 });
    const Shown = t.withTheme((p: { theme?: unknown }) =>
      createElement('i', null, JSON.stringify(p.theme)),
    );
    const { createRoot } = await import('react-dom/client');
    const host = document.createElement('div');
    document.body.append(host);
    const reactRoot = createRoot(host);
    reactRoot.render(
      createElement(
        t.ThemeProvider,
        { theme: { tone: 'teal' } },
        createElement(
          t.ThemeProvider,
          { theme: (outer: Record<string, unknown>) => ({ ...outer, extra: 1 }) },
          createElement(t.Global, { styles: t.css`body { margin: 0 }` }),
          createElement(Box, { id: 'box', $hidden: true, custom: 'dropped', 'data-x': '1' }, 'box'),
          createElement(Wrapped, { as: 'article', className: 'mine' }, 'wrapped'),
          createElement(Shown),
        ),
      ),
    );
    await waitFor(() => host.querySelector('#box') !== null);
    const box = host.querySelector('#box');
    expect(box?.tagName).toBe('SECTION');
    expect(box?.getAttribute('custom')).toBeNull();
    expect(box instanceof HTMLElement ? box.dataset['x'] : undefined).toBe('1');
    expect(host.querySelector('article')?.className).toContain('mine');
    expect(host.querySelector('i')?.textContent).toBe('{"tone":"teal","extra":1}');
    expect([...document.querySelectorAll('style')].map((s) => s.textContent).join('')).toContain(
      'body { margin: 0 }',
    );
    const rules = document.querySelector('style[data-soroe-styled]')?.textContent ?? '';
    expect(rules).toContain('color: teal');
    expect(rules).toContain(`animation: ${spin} 1s`);
    reactRoot.unmount();
    host.remove();
  });
});

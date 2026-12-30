/** Renderers (vanilla, React, hono/jsx), docs page parts and the play helpers, in happy-dom. */
import { beforeAll, describe, expect, mock, test } from 'bun:test';

import type { RendererModule, StoryContext } from '../../src/shared/types';
import {
  defaultRender as vanillaDefaultRender,
  render as vanillaRender,
  unmount as vanillaUnmount,
} from '../../src/story/renderers/vanilla';
import { find, type } from '../../src/story/testing/testing';
import { argsTable, markdownish, rendered } from '../../src/ui/preview/docsParts';
import { flush, setupDom } from '../support/dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

describe('docs parts', () => {
  test('argsTable: types, defaults, required marks and hidden rows', () => {
    const table = argsTable(
      {
        a: { type: { name: 'string', required: true }, description: 'A' },
        b: { options: ['x', 'y'] },
        c: { type: 'number', table: { defaultValue: { summary: '42' } } },
        d: { table: { type: { summary: 'Custom' } } },
        e: { table: { disable: true } },
        f: {},
        g: {},
      },
      { a: 'hi', f: () => 1 },
    );
    const cells = [...table.querySelectorAll('tbody tr')].map((tr) => tr.textContent);
    // The default column is the component's default: an arg of the story is not shown there (Storybook)
    expect(cells).toEqual(['a*Astring-', 'b"x" | "y"-', 'cnumber42', 'dCustom-', 'f-', 'g-']);
    expect(argsTable({ x: { table: { disable: true } } }, {}).childElementCount).toBe(0);
  });

  test('markdownish only knows code, bold and https links', () => {
    const html = markdownish(
      'A `b` **c** [d](https://e.example) [f](javascript:alert(1))\n\nP2',
    ).innerHTML;
    expect(html).toBe(
      '<p>A <code>b</code> <strong>c</strong> <a href="https://e.example" target="_blank" rel="noopener">d</a> [f](javascript:alert(1))</p><p>P2</p>',
    );
    expect(rendered('<em>x</em>').innerHTML).toBe('<em>x</em>');
  });
});

describe('vanilla renderer', () => {
  test('strings, nodes, mount functions with cleanup, and nothing', async () => {
    const el = document.createElement('div');
    await vanillaRender(() => '<b>hi</b>', el, ctx(el));
    expect(el.innerHTML).toBe('<b>hi</b>');
    await vanillaRender(() => document.createElement('i'), el, ctx(el));
    expect(el.innerHTML).toBe('<i></i>');
    let cleaned = 0;
    await vanillaRender(
      () => (target: HTMLElement) => {
        target.textContent = 'mounted';
        return () => {
          cleaned += 1;
        };
      },
      el,
      ctx(el),
    );
    expect(el.textContent).toBe('mounted');
    await vanillaRender(() => null, el, ctx(el));
    expect(cleaned).toBe(1);
    expect(el.innerHTML).toBe('');
    await expect(vanillaRender(() => 42, el, ctx(el))).rejects.toThrow('unsupported story result');
    vanillaUnmount(el);
  });

  test('defaultRender: functions and custom element tags with props', () => {
    expect(
      vanillaDefaultRender((a: Record<string, unknown>) => `x${String(a['n'])}`, { n: 1 }),
    ).toBe('x1');
    expect(() => vanillaDefaultRender(42, {})).toThrow('must be a function or a custom element');
    let clicked = 0;
    const el = vanillaDefaultRender('my-el', {
      onClick: () => {
        clicked += 1;
      },
      disabled: true,
      label: 'L',
      n: 2,
      data: { a: 1 },
      gone: undefined,
    }) as HTMLElement;
    el.click();
    expect(clicked).toBe(1);
    expect(el.outerHTML).toBe('<my-el disabled="" label="L" n="2"></my-el>');
    expect(Reflect.get(el, 'data')).toEqual({ a: 1 });
  });
});

describe('react renderer', () => {
  let react: RendererModule;
  beforeAll(async () => {
    react = await import('../../src/story/renderers/react');
  });

  test('mounts, keeps state across re-renders, remounts after an error', async () => {
    const { createElement } = await import('react');
    const el = document.createElement('div');
    document.body.append(el);
    await react.render(() => createElement('b', null, 'one'), el, ctx(el));
    expect(el.innerHTML).toBe('<b>one</b>');
    await react.render(() => 'two', el, ctx(el));
    expect(el.textContent).toBe('two');
    const quiet = mock(() => undefined);
    const original = console.error;
    console.error = quiet;
    try {
      await expect(react.render(() => ({ not: 'a node' }), el, ctx(el))).rejects.toThrow(
        'unrenderable value',
      );
      await flush();
      await react.render(() => 'three', el, ctx(el));
      expect(el.textContent).toBe('three');
    } finally {
      console.error = original;
    }
    react.unmount(el);
    expect(el.innerHTML).toBe('');
    el.remove();
  });

  test('strictMode renders stories inside <StrictMode>, which renders twice in development', async () => {
    const { createElement } = await import('react');
    const renders = async (): Promise<number> => {
      let count = 0;
      const Counted = (): string => {
        count += 1;
        return 'x';
      };
      const el = document.createElement('div');
      await react.render(() => createElement(Counted), el, ctx(el));
      expect(el.textContent).toBe('x');
      react.unmount(el);
      return count;
    };
    expect(await renders()).toBe(1);
    react.configure?.({ strictMode: true });
    try {
      expect(await renders()).toBe(2);
    } finally {
      react.configure?.({});
    }
    expect(await renders()).toBe(1);
  });

  test('source snippets name memo / forwardRef components and elements', async () => {
    const { forwardRef, memo, createElement } = await import('react');
    function Inner(): null {
      return null;
    }
    const snippet = react.sourceSnippet;
    expect(snippet?.(memo(Inner), {}, 'x')).toBe('<Inner />');
    expect(snippet?.(forwardRef(Inner), {}, 'x')).toBe('<Inner />');
    expect(snippet?.('div', { icon: createElement(Inner) }, 'x')).toBe('<div icon={<Inner />} />');
    expect(snippet?.('div', { a: 1, b: 2, c: 3, children: createElement('i') }, 'x')).toBe(
      '<div\n  a={1}\n  b={2}\n  c={3}\n>\n  {children}\n</div>',
    );
    expect(snippet?.(42, {}, 'x')).toBeUndefined();
    expect(snippet?.({ displayName: '' }, {}, 'x')).toBeUndefined();
  });

  test('source snippets keep the name of the source where a build shortened the function', async () => {
    // ビルドしたカタログでは関数名が 1 文字になる。docgen が書いた名前（ソースの名前）を出す
    const { registerDocgen } = await import('../../src/shared/docgen/registry');
    const d = (): null => null;
    const meta = { component: d };
    registerDocgen({ default: meta }, [
      [{ Button: d }, 'Button', { displayName: 'Button', description: '', props: {} }, true],
    ]);
    expect(react.sourceSnippet?.(d, { label: 'Save' }, 'x')).toBe('<Button label="Save" />');
    const preact = await import('../../src/story/renderers/preact');
    expect(preact.sourceSnippet(d, {})).toBe('<Button />');
    const hono = await import('../../src/story/renderers/hono');
    expect(hono.sourceSnippet(d, {})).toBe('<Button />');
    // 自分で付けた displayName が先
    const named = Object.assign((): null => null, { displayName: 'Fancy' });
    registerDocgen({}, [
      [{ Plain: named }, 'Plain', { displayName: 'Plain', description: '', props: {} }],
    ]);
    expect(react.sourceSnippet?.(named, {}, 'x')).toBe('<Fancy />');
  });
});

describe('hono renderer', () => {
  test('mounts with hono/jsx/dom and reports errors', async () => {
    const hono = await import('../../src/story/renderers/hono');
    const { createElement } = await import('hono/jsx/dom');
    const el = document.createElement('div');
    document.body.append(el);
    await hono.render(() => createElement('b', {}, 'hono'), el, ctx(el));
    expect(el.innerHTML).toBe('<b>hono</b>');
    await expect(hono.render(() => ({ bad: 1 }), el, ctx(el))).rejects.toThrow(
      'unrenderable value',
    );
    await flush();
    hono.unmount(el);
    el.remove();

    const Card = (p: { title: string }): unknown => p.title;
    expect(hono.defaultRender(Card, { title: 't' })).toBeDefined();
    expect(() => hono.defaultRender(1, {})).toThrow('must be a component function');
    expect(
      hono.sourceSnippet(Card, { title: 't', on: true, n: 1, onClick: () => 1, gone: undefined }),
    ).toBe('<Card title="t" on n={1} onClick={() => {}} />');
    expect(hono.sourceSnippet('div', { icon: createElement('i', {}), children: 'x' })).toBe(
      '<div icon={<... />}>x</div>',
    );
    expect(hono.sourceSnippet('div', { children: createElement('i', {}) })).toBe(
      '<div>{children}</div>',
    );
    expect(hono.sourceSnippet(() => null, {})).toBeUndefined();
  });
});

describe('play helpers (DOM)', () => {
  test('find checks the element class', () => {
    document.body.innerHTML = '<p id="p">x</p><input id="i">';
    expect(find(document, '#p').textContent).toBe('x');
    expect(() => find(document, '#nope')).toThrow('No element matches "#nope"');
    expect(() => find(document, '#p', HTMLInputElement)).toThrow(
      'is a <p>, not a HTMLInputElement',
    );
  });

  test('type() fires input per character and change at the end', async () => {
    const input = find(document, '#i', HTMLInputElement);
    const seen: string[] = [];
    input.addEventListener('input', () => {
      seen.push(input.value);
    });
    input.addEventListener('change', () => {
      seen.push('change');
    });
    await type(input, 'ab');
    expect(seen).toEqual(['a', 'ab', 'change']);
    const area = document.createElement('textarea');
    await type(area, 'z', { delay: 1 });
    expect(area.value).toBe('z');
    document.body.innerHTML = '';
  });
});

/** The Preact, Vue, Lit and Svelte renderers, in happy-dom. */
import { beforeAll, describe, expect, mock, spyOn, test } from 'bun:test';
import { join } from 'node:path';

import type { RenderResult, StoryContext } from '../src/types';
import { flush, setupDom } from './dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

function canvas(): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
}

/** Renderers report errors themselves; keep the frameworks' own console noise out of the output. */
function quietly<T>(fn: () => Promise<T>): Promise<T> {
  const error = spyOn(console, 'error').mockImplementation(() => undefined);
  const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
  return fn().finally(() => {
    error.mockRestore();
    warn.mockRestore();
  });
}

describe('preact renderer', () => {
  test('mounts, keeps state across re-renders, remounts after an error', async () => {
    const preact = await import('../src/renderers/preact');
    const { h } = await import('preact');
    const { useState } = await import('preact/hooks');
    let bump: (() => void) | undefined;
    function Counter({ label }: { label: string }): RenderResult {
      const [n, setN] = useState(0);
      bump = () => {
        setN(n + 1);
      };
      return h('b', null, `${label} ${String(n)}`);
    }
    const el = canvas();
    await preact.render(() => h(Counter, { label: 'a' }), el, ctx(el));
    expect(el.textContent).toBe('a 0');
    bump?.();
    await flush();
    await preact.render(() => h(Counter, { label: 'b' }), el, ctx(el));
    // Same tree, new props: the state survives.
    expect(el.textContent).toBe('b 1');
    await quietly(async () => {
      await expect(preact.render(() => ({ not: 'a node' }), el, ctx(el))).rejects.toThrow(
        'unrenderable value',
      );
    });
    await preact.render(() => 'plain text', el, ctx(el));
    expect(el.textContent).toBe('plain text');
    preact.unmount(el);
    expect(el.innerHTML).toBe('');
    // Unmounting something that was never mounted is a no-op.
    preact.unmount(canvas());
  });

  test('default render and source snippets', async () => {
    const preact = await import('../src/renderers/preact');
    const { h } = await import('preact');
    const Button = (p: { label?: string }): RenderResult => p.label;
    expect(preact.defaultRender(Button, { label: 'x' })).toMatchObject({ type: Button });
    expect(preact.defaultRender('i', {})).toMatchObject({ type: 'i' });
    expect(() => preact.defaultRender(1, {})).toThrow('must be a component function');
    expect(
      preact.sourceSnippet(Button, {
        label: 'Go',
        on: true,
        n: 1,
        onClick: () => 1,
        gone: undefined,
        icon: h(Button, {}),
        el: h('i', null),
      }),
    ).toBe('<Button label="Go" on n={1} onClick={() => {}} icon={<Button />} el={<i />} />');
    const anonymous = h(() => null, null);
    expect(preact.sourceSnippet('div', { icon: anonymous, children: 'hi' })).toBe(
      '<div icon={<... />}>hi</div>',
    );
    expect(preact.sourceSnippet('div', { children: h('i', null) })).toBe('<div>{children}</div>');
    expect(preact.sourceSnippet({ displayName: 'Named' }, {})).toBe('<Named />');
    expect(preact.sourceSnippet({ displayName: '' }, {})).toBeUndefined();
    expect(preact.sourceSnippet(42, {})).toBeUndefined();
  });
});

describe('vue renderer', () => {
  test('patches the same component in place, remounts a new one, reports errors', async () => {
    const vue = await import('../src/renderers/vue');
    const { defineComponent, h, ref } = await import('vue');
    const count = ref(0);
    const Counter = defineComponent({
      props: { label: { type: String, default: '' } },
      setup: (props) => () => h('b', null, `${props.label} ${String(count.value)}`),
    });
    const el = canvas();
    await vue.render(() => h(Counter, { label: 'a' }), el, ctx(el));
    expect(el.textContent).toBe('a 0');
    count.value = 1;
    await vue.render(() => h(Counter, { label: 'b' }), el, ctx(el));
    expect(el.textContent).toBe('b 1');
    // Storybook's Vue shape: a component object with a render function.
    await vue.render(() => ({ render: () => h('i', null, 'object') }), el, ctx(el));
    expect(el.textContent).toBe('object');
    await vue.render(() => '<u>html</u>', el, ctx(el));
    expect(el.innerHTML).toContain('<u>html</u>');
    await vue.render(() => null, el, ctx(el));
    expect(el.textContent).toBe('');
    await expect(vue.render(() => 42, el, ctx(el))).rejects.toThrow('unrenderable value');
    const Broken = defineComponent({
      setup: () => () => {
        throw new Error('vue broke');
      },
    });
    await quietly(async () => {
      await expect(vue.render(() => h(Broken), el, ctx(el))).rejects.toThrow('vue broke');
      const Thrower = defineComponent({
        setup: () => () => {
          // Vue passes on whatever was thrown
          throw 'text' as unknown as Error;
        },
      });
      await expect(vue.render(() => h(Thrower), el, ctx(el))).rejects.toThrow('text');
    });
    await vue.render(() => h('p', null, 'again'), el, ctx(el));
    expect(el.textContent).toBe('again');
    vue.unmount(el);
    vue.unmount(canvas());
  });

  test('default render (slot args) and source snippets', async () => {
    const vue = await import('../src/renderers/vue');
    const { h, isVNode } = await import('vue');
    const Button = { name: 'AppButton', props: ['label'], render: () => null };
    expect(isVNode(vue.defaultRender(Button, { label: 'x' }))).toBe(true);
    const withSlot = vue.defaultRender('button', { default: 'Click', type: 'button' });
    expect(withSlot).toMatchObject({ type: 'button', props: { type: 'button' } });
    expect(isVNode(vue.defaultRender(Button, { default: h('i') }))).toBe(true);
    expect(isVNode(vue.defaultRender(Button, { default: { not: 'a node' } }))).toBe(true);
    expect(() => vue.defaultRender(1, {})).toThrow('must be a Vue component');

    expect(
      vue.sourceSnippet(Button, {
        label: 'Go',
        on: true,
        off: false,
        n: 2,
        onClick: () => 1,
        handler: () => 1,
        gone: undefined,
        default: 'Slot',
      }),
    ).toBe(
      `<AppButton label="Go" on :n='2' @click="() => {}" :handler="() => {}">Slot</AppButton>`,
    );
    expect(vue.sourceSnippet('div', {})).toBe('<div />');
    expect(vue.sourceSnippet({ __name: 'Script' }, {})).toBe('<Script />');
    expect(vue.sourceSnippet({ __file: '/src/Card.vue' }, {})).toBe('<Card />');
    expect(vue.sourceSnippet({ __file: 42 }, {})).toBeUndefined();
    expect(vue.sourceSnippet(42, {})).toBeUndefined();
  });
});

describe('lit renderer', () => {
  beforeAll(async () => {
    const { LitElement, html } = await import('lit');
    class CountTag extends LitElement {
      static override properties = { label: { type: String }, on: { type: Boolean } };
      label = '';
      on = false;
      override render(): unknown {
        return html`<span>${this.label}</span>`;
      }
    }
    customElements.define('count-tag', CountTag);
  });

  test('renders templates, spreads args, keeps elements across renders', async () => {
    const lit = await import('../src/renderers/lit');
    const { html } = await import('lit');
    const el = canvas();
    const clicks: Event[] = [];
    const onClick = (e: Event): void => {
      clicks.push(e);
    };
    await lit.render(
      () => lit.defaultRender('count-tag', { label: 'a', on: true, onClick }),
      el,
      ctx(el),
    );
    const tag = el.querySelector('count-tag');
    expect(tag?.hasAttribute('on')).toBe(true);
    expect(Reflect.get(tag ?? {}, 'label')).toBe('a');
    tag?.dispatchEvent(new Event('click'));
    expect(clicks).toHaveLength(1);
    // The element changes a property itself; an unrelated arg change leaves it alone.
    Reflect.set(tag ?? {}, 'label', 'typed');
    await lit.render(
      () => lit.defaultRender('count-tag', { label: 'a', on: false, onClick }),
      el,
      ctx(el),
    );
    expect(el.querySelector('count-tag')).toBe(tag);
    expect(Reflect.get(tag ?? {}, 'label')).toBe('typed');
    expect(tag?.hasAttribute('on')).toBe(false);
    // Something else replaced the canvas content: Lit starts over in a new box.
    el.replaceChildren();
    await lit.render(() => html`<p>fresh</p>`, el, ctx(el));
    expect(el.textContent).toBe('fresh');
    lit.unmount(el);
    expect(el.innerHTML).toBe('');
    lit.unmount(el);
  });

  test('spreadArgs only binds to an element', async () => {
    const { spreadArgs } = await import('../src/renderers/lit');
    const { html, render } = await import('lit');
    const el = canvas();
    expect(() => {
      render(html`<p>${spreadArgs({})}</p>`, el);
    }).toThrow('spreadArgs only works on an element');
  });

  test('default render checks the tag; source snippets', async () => {
    const lit = await import('../src/renderers/lit');
    expect(() => lit.defaultRender('Nope', {})).toThrow('custom element tag name');
    expect(() => lit.defaultRender(() => null, {})).toThrow('custom element tag name');
    expect(
      lit.sourceSnippet('count-tag', {
        label: 'say "hi"',
        on: true,
        off: false,
        tags: ['a'],
        onChange: () => 1,
        helper: () => 1,
        gone: undefined,
      }),
    ).toBe(
      'html`<count-tag label="say &quot;hi&quot;" ?on=${true} .tags=${["a"]} @change=${() => {}}></count-tag>`',
    );
    expect(lit.sourceSnippet('count-tag', {})).toBe('html`<count-tag></count-tag>`');
    expect(lit.sourceSnippet(42, {})).toBeUndefined();
  });
});

describe('svelte renderer', () => {
  beforeAll(async () => {
    // `import 'svelte'` picks Svelte's server build outside a browser; components need the client one.
    // Bun's test runner has no per-file export conditions, so point the bare specifiers at it.
    const svelteDir = join(import.meta.dir, '../node_modules/svelte/src');
    const client = await import(join(svelteDir, 'index-client.js'));
    const reactivity = await import(join(svelteDir, 'reactivity/index-client.js'));
    await mock.module('svelte', () => client);
    await mock.module('svelte/reactivity', () => reactivity);
    // Compiled components import `svelte/internal/init-operations`, whose server build does nothing.
    await import(join(svelteDir, 'internal/init-operations.js'));
    const { setupSvelte } = await import('../src/plugins/svelte');
    Bun.plugin({ name: 'svelte (tests)', setup: setupSvelte });
  });

  test('mounts a component, updates props in place, remounts a new component', async () => {
    const svelte = await import('../src/renderers/svelte');
    const { default: Rating } = (await import('../examples/svelte/src/Rating.svelte')) as {
      default: () => unknown;
    };
    const el = canvas();
    const rated: number[] = [];
    await svelte.render(
      () => svelte.defaultRender(Rating, { label: 'Stars', max: 3, onrate: (n: number) => rated.push(n) }),
      el,
      ctx(el),
    );
    expect(el.querySelectorAll('button')).toHaveLength(3);
    el.querySelectorAll('button')[1]?.click();
    await flush();
    expect(rated).toEqual([2]);
    expect(el.querySelector('output')?.textContent).toBe('2 / 3');
    // New args: same component instance, the picked value survives.
    await svelte.render(() => ({ Component: Rating, props: { label: 'Stars', max: 4 } }), el, ctx(el));
    expect(el.querySelectorAll('button')).toHaveLength(4);
    expect(el.querySelector('output')?.textContent).toBe('2 / 4');
    // Another component remounts; a hand-written one sees the props through the reactive map.
    const seen: unknown[] = [];
    const Plain = (anchor: Node, props: Record<string, unknown>): void => {
      seen.push('label' in props, Object.keys(props), Object.getOwnPropertyDescriptor(props, 'x'));
      anchor.parentNode?.insertBefore(document.createTextNode(String(props['label'])), anchor);
    };
    await svelte.render(() => ({ Component: Plain, props: { label: 'plain' } }), el, ctx(el));
    expect(el.textContent).toBe('plain');
    expect(seen).toEqual([true, ['label'], undefined]);
    await svelte.render(() => Plain, el, ctx(el));
    await svelte.render(() => ({ Component: Rating, props: 'nope' }), el, ctx(el));
    expect(el.querySelector('output')?.textContent).toBe('0 / 5');
    await expect(svelte.render(() => ({ nope: 1 }), el, ctx(el))).rejects.toThrow(
      'must return { Component, props }',
    );
    svelte.unmount(el);
    expect(el.innerHTML).toBe('');
  });

  test('default render and source snippets', async () => {
    const svelte = await import('../src/renderers/svelte');
    expect(() => svelte.defaultRender('div', {})).toThrow('must be a Svelte component');
    function $$Button(): void {
      // a compiled component's name
    }
    expect(
      svelte.sourceSnippet($$Button, {
        label: 'Go',
        on: true,
        off: false,
        n: 1,
        onclick: () => 1,
        gone: undefined,
      }),
    ).toBe('<Button label="Go" on n={1} onclick={() => {}} />');
    expect(svelte.sourceSnippet(Object.defineProperty(() => null, 'name', { value: '' }), {})).toBeUndefined();
    expect(svelte.sourceSnippet('div', {})).toBeUndefined();
  });
});

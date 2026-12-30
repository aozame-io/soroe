/** The Preact and Vue renderers, in happy-dom (Lit and Svelte: litSvelteRenderers.test.ts). */
import { describe, expect, spyOn, test } from 'bun:test';

import type { ComponentChildren } from 'preact';

import type { StoryContext } from '../../src/shared/types';
import { flush, setupDom } from '../support/dom';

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
    const preact = await import('../../src/story/renderers/preact');
    const { h } = await import('preact');
    const { useState } = await import('preact/hooks');
    function Counter({ label }: { label: string }): ComponentChildren {
      const [n, setN] = useState(0);
      return h(
        'button',
        {
          onClick: () => {
            setN(n + 1);
          },
        },
        `${label} ${String(n)}`,
      );
    }
    const el = canvas();
    await preact.render(() => h(Counter, { label: 'a' }), el, ctx(el));
    expect(el.textContent).toBe('a 0');
    el.querySelector('button')?.click();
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
    const preact = await import('../../src/story/renderers/preact');
    const { h } = await import('preact');
    const Button = (p: { label?: string }): ComponentChildren => p.label;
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
        icon: h(Button, { label: 'i' }),
        el: h('i', null),
      }),
    ).toBe('<Button label="Go" on n={1} onClick={() => {}} icon={<Button />} el={<i />} />');
    // Elements deep in an arg: Preact ties them to the arg once they are drawn
    const items = [{ title: 'One', icon: h(Button, null) }];
    const el = canvas();
    const List = (p: { items: { icon: ComponentChildren }[] }) => p.items.map(({ icon }) => icon);
    await preact.render(() => h(List, { items }), el, ctx(el));
    expect(() => JSON.stringify(items)).toThrow();
    expect(preact.sourceSnippet('div', { items })).toBe(
      '<div items={[{"title":"One","icon":<Button />}]} />',
    );
    preact.unmount(el);
    const circle: { self?: unknown } = {};
    circle.self = circle;
    expect(preact.sourceSnippet('div', { circle })).toBe('<div circle={...} />');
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
  test('setup(): every story app gets the plugins before it is mounted', async () => {
    const vue = await import('../../src/story/renderers/vue');
    const { h, inject } = await import('vue');
    const seen: unknown[] = [];
    const install: Parameters<typeof vue.setup>[0] = async (app, context) => {
      await Promise.resolve();
      app.provide('greeting', 'hi');
      seen.push(context?.id);
    };
    vue.setup(install);
    try {
      const el = canvas();
      const Reader = { setup: () => () => h('p', null, String(inject('greeting'))) };
      await vue.render(() => h(Reader), el, ctx(el));
      expect(el.innerHTML).toBe('<p>hi</p>');
      expect(seen).toEqual([ctx(el).id]);
      // The same app is kept on the next render: nothing is installed twice
      await vue.render(() => h(Reader), el, ctx(el));
      expect(seen).toHaveLength(1);
      vue.unmount(el);
    } finally {
      Reflect.deleteProperty(globalThis, 'PLUGINS_SETUP_FUNCTIONS');
    }
  });

  test('defaultRender: args that are not props fill the slots of their names', async () => {
    const vue = await import('../../src/story/renderers/vue');
    const { defineComponent, h } = await import('vue');
    const Panel = defineComponent({
      props: ['title', 'is-open'],
      setup:
        (props, { slots }) =>
        () =>
          h('section', null, [
            h('h2', null, String(props.title)),
            h('div', null, slots['default']?.()),
            h('footer', null, slots['footer']?.({ n: 2 })),
            h('aside', null, slots['side']?.()),
          ]),
    });
    const el = canvas();
    const show = async (args: Record<string, unknown>): Promise<string> => {
      await vue.render(() => vue.defaultRender(Panel, args), el, ctx(el));
      return el.innerHTML;
    };
    // `footer` is text for the slot and, as in Storybook, still an attribute; functions get the scope
    expect(
      await show({ title: 'T', default: 'body', footer: 'foot', onClick: () => undefined }),
    ).toBe(
      '<section footer="foot"><h2>T</h2><div>body</div><footer>foot</footer><aside></aside></section>',
    );
    expect(
      await show({
        title: 'T',
        footer: (scope: { n: number }) => `n=${scope.n}`,
        side: h('b', null, 's'),
      }),
    ).toBe('<section><h2>T</h2><div></div><footer>n=2</footer><aside><b>s</b></aside></section>');
    // Declared props (also in kebab case) are never slots; `null` leaves the slot empty
    expect(await show({ title: 'T', isOpen: true, default: { a: 1 }, footer: null })).toBe(
      '<section><h2>T</h2><div>{"a":1}</div><footer></footer><aside></aside></section>',
    );
    vue.unmount(el);
  });

  test('patches the same component in place, remounts a new one, reports errors', async () => {
    const vue = await import('../../src/story/renderers/vue');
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

  test('decorators: `<story />` in a decorator component renders the inner story', async () => {
    const vue = await import('../../src/story/renderers/vue');
    const { h, resolveComponent } = await import('vue');
    const el = canvas();
    const inner = () => ({ render: () => h('b', null, 'inner') });
    // What `template: '<div class="wrap"><story /></div>'` compiles to
    const wrapper = { render: () => h('div', { class: 'wrap' }, [h(resolveComponent('story'))]) };
    await vue.render(() => vue.decorated(wrapper, inner), el, ctx(el));
    expect(el.querySelector('.wrap > b')?.textContent).toBe('inner');
    const own = { components: { Other: inner() }, render: () => h(resolveComponent('story')) };
    await vue.render(() => vue.decorated(own, inner), el, ctx(el));
    expect(el.querySelector('b')?.textContent).toBe('inner');
    // VNodes and non-objects pass through untouched
    const node = h('i');
    expect(vue.decorated(node, inner)).toBe(node);
    expect(vue.decorated('<p>', inner)).toBe('<p>');
    vue.unmount(el);
  });

  test('default render (slot args) and source snippets', async () => {
    const vue = await import('../../src/story/renderers/vue');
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

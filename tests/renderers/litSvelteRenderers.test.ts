/** The Lit and Svelte renderers, in happy-dom. */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { Args, StoryContext } from '../../src/shared/types';
import { flush, setupDom } from '../support/dom';
import { useSvelteClient } from '../support/svelteClient';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

function canvas(): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
}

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
    const lit = await import('../../src/story/renderers/lit');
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

  test("Storybook's keys set attributes, events, slots, styles, parts and states", async () => {
    const lit = await import('../../src/story/renderers/lit');
    const el = canvas();
    const seen: string[] = [];
    const show = async (args: Args): Promise<Element> => {
      await lit.render(() => lit.defaultRender('count-tag', args), el, ctx(el));
      const tag = el.querySelector('count-tag');
      if (tag === null) throw new Error('not rendered');
      return tag;
    };
    const tag = await show({
      '--gap': '4px',
      'default-slot': 'Hello <b>you</b>',
      'header-slot': ' Title <i>x</i>',
      'title-attr': 'tip',
      'hidden-attr': true,
      'data-attr': { a: 1 },
      'pick-event': () => seen.push('pick'),
      'focus-method': 'ignored',
      'base-part': 'color: red',
      'busy-state': 'opacity: 0.5',
      'empty-part': '',
    });
    expect((tag as HTMLElement).style.getPropertyValue('--gap')).toBe('4px');
    expect(tag.innerHTML).toBe(
      'Hello <b>you</b><span slot="header"> Title </span><i slot="header">x</i>',
    );
    expect(tag.getAttribute('title')).toBe('tip');
    expect(tag.hasAttribute('hidden')).toBe(true);
    expect(Reflect.get(tag, 'data')).toEqual({ a: 1 });
    tag.dispatchEvent(new Event('pick'));
    expect(seen).toEqual(['pick']);
    const css = el.querySelector('style')?.textContent ?? '';
    expect(css).toContain(':scope > style + count-tag::part(base) { color: red }');
    expect(css).toContain(':scope > style + count-tag:state(busy) { opacity: 0.5 }');
    expect(css).not.toContain('empty');
    // the same element takes new values, and gives up what is unset
    const next = await show({
      '--gap': '',
      'default-slot': 'Bye',
      'header-slot': undefined,
      'title-attr': undefined,
      'hidden-attr': false,
      'base-part': 'color: blue',
    });
    expect(next).toBe(tag);
    expect((tag as HTMLElement).style.getPropertyValue('--gap')).toBe('');
    expect(tag.innerHTML).toBe('Bye');
    expect(tag.hasAttribute('title')).toBe(false);
    expect(tag.hasAttribute('hidden')).toBe(false);
    lit.unmount(el);
  });

  test('an attribute the class observes is set as one, not as a property', async () => {
    const lit = await import('../../src/story/renderers/lit');
    class PlainTag extends HTMLElement {
      static observedAttributes = ['max-count'];
    }
    customElements.define('plain-tag', PlainTag);
    const el = canvas();
    await lit.render(() => lit.defaultRender('plain-tag', { 'max-count': 3 }), el, ctx(el));
    expect(el.querySelector('plain-tag')?.getAttribute('max-count')).toBe('3');
    expect(lit.sourceSnippet('plain-tag', { 'max-count': 3, other: null })).toBe(
      'html`<plain-tag max-count="3"></plain-tag>`',
    );
    lit.unmount(el);
  });

  test('spreadArgs only binds to an element', async () => {
    const { spreadArgs } = await import('../../src/story/renderers/lit');
    const { html, render } = await import('lit');
    const el = canvas();
    expect(() => {
      render(html`<p>${spreadArgs({})}</p>`, el);
    }).toThrow('spreadArgs only works on an element');
  });

  test('default render checks the tag; source snippets', async () => {
    const lit = await import('../../src/story/renderers/lit');
    expect(() => lit.defaultRender('Nope', {})).toThrow('custom element tag name');
    expect(() => lit.defaultRender('nope', {})).toThrow('custom element tag name');
    expect(() => lit.defaultRender('a--b.c_d-!', {})).toThrow('custom element tag name');
    expect(() => lit.defaultRender('a.b_c--d-', {})).not.toThrow();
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
      // oxlint-disable-next-line no-template-curly-in-string -- Lit のテンプレートの見本（文字列そのもの）
      'html`<count-tag\n  label="say &quot;hi&quot;"\n  on\n  .off=${false}\n  .tags=${["a"]}\n  .helper=${() => {}}\n  @change=${() => {}}\n></count-tag>`',
    );
    expect(lit.sourceSnippet('count-tag', {})).toBe('html`<count-tag></count-tag>`');
    expect(lit.sourceSnippet(42, {})).toBeUndefined();
  });
});

describe('svelte renderer', () => {
  beforeAll(useSvelteClient);

  test('mounts a component, updates props in place, remounts a new component', async () => {
    const svelte = await import('../../src/story/renderers/svelte');
    const { default: Rating } =
      (await import('../../examples/svelte/src/Rating.svelte')) as unknown as {
        default: () => unknown;
      };
    const el = canvas();
    const rated: number[] = [];
    await svelte.render(
      () =>
        svelte.defaultRender(Rating, {
          label: 'Stars',
          max: 3,
          onrate: (n: number) => rated.push(n),
        }),
      el,
      ctx(el),
    );
    expect(el.querySelectorAll('button')).toHaveLength(3);
    el.querySelectorAll('button')[1]?.click();
    await flush();
    expect(rated).toEqual([2]);
    expect(el.querySelector('output')?.textContent).toBe('2 / 3');
    // New args: same component instance, the picked value survives.
    await svelte.render(
      () => ({ Component: Rating, props: { label: 'Stars', max: 4 } }),
      el,
      ctx(el),
    );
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

  test("a decorator's wrapper component gets the story as `children`, as in Storybook", async () => {
    const svelte = await import('../../src/story/renderers/svelte');
    const { default: Wrap } = (await import('../fixtures/svelte/Wrap.svelte')) as unknown as {
      default: () => unknown;
    };
    const { default: Rating } =
      (await import('../../examples/svelte/src/Rating.svelte')) as unknown as {
        default: () => unknown;
      };
    const el = canvas();
    const story = () => ({ Component: Rating, props: { label: 'Inner', max: 2 } });
    await svelte.render(
      () => svelte.decorated({ Component: Wrap, props: { theme: 'dark' } }, story),
      el,
      ctx(el),
    );
    expect(el.querySelectorAll('.wrap[data-theme="dark"] button')).toHaveLength(2);
    // A bare component works too; re-rendering swaps the inner story.
    await svelte.render(() => svelte.decorated(Wrap, story), el, ctx(el));
    expect(el.querySelector<HTMLElement>('.wrap')?.dataset['theme']).toBe('light');
    expect(el.querySelectorAll('.wrap button')).toHaveLength(2);
    svelte.unmount(el);
    expect(el.innerHTML).toBe('');
  });

  test('default render and source snippets', async () => {
    const svelte = await import('../../src/story/renderers/svelte');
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
    expect(
      svelte.sourceSnippet(
        Object.defineProperty(() => null, 'name', { value: '' }),
        {},
      ),
    ).toBeUndefined();
    expect(svelte.sourceSnippet('div', {})).toBeUndefined();
  });
});

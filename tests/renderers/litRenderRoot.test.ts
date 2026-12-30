/** Where the Lit renderer puts what a story returns: Storybook's three cases. */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { StoryContext } from '../../src/shared/types';
import { setupDom } from '../support/dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

function canvas(): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
}

describe('lit renderer: the root of a story', () => {
  beforeAll(async () => {
    const { LitElement, html } = await import('lit');
    class RootTag extends LitElement {
      static override properties = { label: { type: String } };
      label = '';
      override render(): unknown {
        return html`<span>${this.label}</span>`;
      }
    }
    customElements.define('root-tag', RootTag);
  });

  test('a template goes into <div id="root-inner">; a string is HTML; a node is the only child', async () => {
    const lit = await import('../../src/story/renderers/lit');
    const { html } = await import('lit');
    const el = canvas();
    await lit.render(() => html`<p>one</p>`, el, ctx(el));
    expect(el.children).toHaveLength(1);
    expect(el.firstElementChild?.id).toBe('root-inner');
    expect(el.firstElementChild?.getAttribute('style')).toBeNull();
    expect(el.querySelector('#root-inner > p')?.textContent).toBe('one');
    // A string is markup, not text, and has no box around it.
    await lit.render(() => '<root-tag label="s"></root-tag><i>two</i>', el, ctx(el));
    expect(el.querySelector('#root-inner')).toBeNull();
    expect(el.firstElementChild?.localName).toBe('root-tag');
    expect(el.querySelector('root-tag')?.shadowRoot?.textContent).toBe('s');
    expect(el.querySelector('i')?.textContent).toBe('two');
    // A node is put in as it is, and stays the same node on the next render.
    const node = document.createElement('section');
    await lit.render(() => node, el, ctx(el));
    expect([...el.childNodes]).toEqual([node]);
    node.dataset['kept'] = 'yes';
    await lit.render(() => node, el, ctx(el));
    expect(el.firstChild).toBe(node);
    // Back to a template: a new box.
    await lit.render(() => html`<p>three</p>`, el, ctx(el));
    expect(el.innerHTML).toContain('<div id="root-inner">');
    expect(el.textContent).toBe('three');
    // Other things Lit can draw still go into the box.
    await lit.render(() => [html`<b>a</b>`, html`<b>b</b>`], el, ctx(el));
    expect(el.querySelectorAll('#root-inner > b')).toHaveLength(2);
    lit.unmount(el);
    expect(el.innerHTML).toBe('');
  });

  test('the default render has no box, and keeps its element across args and kinds', async () => {
    const lit = await import('../../src/story/renderers/lit');
    const { html } = await import('lit');
    const el = canvas();
    await lit.render(() => lit.defaultRender('root-tag', { label: 'a' }), el, ctx(el));
    expect(el.children).toHaveLength(1);
    const tag = el.firstElementChild;
    expect(tag?.localName).toBe('root-tag');
    await lit.render(() => lit.defaultRender('root-tag', { label: 'b' }), el, ctx(el));
    expect(el.firstElementChild).toBe(tag);
    expect(Reflect.get(tag ?? {}, 'label')).toBe('b');
    // a part's style rule comes before the element, as in Storybook
    await lit.render(
      () => lit.defaultRender('root-tag', { 'base-part': 'color: red' }),
      el,
      ctx(el),
    );
    expect([...el.children].map((c) => c.localName)).toEqual(['style', 'root-tag']);
    expect(el.lastElementChild).toBe(tag);
    // a decorator's template takes the box, and going back starts a new element
    await lit.render(() => html`<p>${'x'}</p>`, el, ctx(el));
    expect(el.innerHTML).toContain('<div id="root-inner">');
    expect(el.querySelector('root-tag')).toBeNull();
    await lit.render(() => lit.defaultRender('root-tag', { label: 'c' }), el, ctx(el));
    expect(el.querySelector('#root-inner')).toBeNull();
    expect(el.firstElementChild?.localName).toBe('root-tag');
    // something else emptied the canvas
    el.replaceChildren();
    await lit.render(() => lit.defaultRender('root-tag', { label: 'd' }), el, ctx(el));
    expect(el.children).toHaveLength(1);
    expect(Reflect.get(el.firstElementChild ?? {}, 'label')).toBe('d');
    lit.unmount(el);
    expect(el.children).toHaveLength(0);
    expect(el.textContent).toBe('');
  });
});

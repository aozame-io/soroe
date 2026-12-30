/**
 * Vue and Svelte: new args reach the component that is mounted, also under a decorator and with a
 * `render` that returns a component. What the reader did inside the story (a count, a picked
 * rating) stays, as in Storybook.
 */
import { beforeAll, describe, expect, test } from 'bun:test';

import type { Args, Decorator, StoryContext, StoryFn } from '../../src/shared/types';
import { decorateStory } from '../../src/story/run/compose';
import { flush, setupDom } from '../support/dom';
import { useSvelteClient } from '../support/svelteClient';

setupDom();

function canvas(): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
}

/** A context as the preview makes one for each render: a new object, the same place. */
const context = (
  el: HTMLElement,
  args: Args,
  globals: Record<string, unknown> = {},
): StoryContext => ({ id: 'counter--basic', canvasElement: el, args, globals }) as StoryContext;

describe('vue', () => {
  const setup = async () => {
    const vue = await import('vue');
    const renderer = await import('../../src/story/renderers/vue');
    const { defineComponent, h, ref, resolveComponent } = vue;
    const Counter = defineComponent({
      props: { label: { type: String, default: '' } },
      setup(props) {
        const count = ref(0);
        const add = (): void => {
          count.value += 1;
        };
        return () => h('button', { onClick: add }, `${props.label} ${String(count.value)}`);
      },
    });
    const draw = async (
      story: (ctx: StoryContext) => unknown,
      ctx: StoryContext,
    ): Promise<void> => {
      await renderer.render(() => story(ctx), ctx.canvasElement, ctx);
    };
    return { renderer, Counter, h, resolveComponent, draw };
  };
  const click = async (el: HTMLElement): Promise<void> => {
    el.querySelector('button')?.click();
    await flush();
  };

  test('a decorator that wraps the story keeps the count when an arg changes', async () => {
    const { renderer, Counter, h, resolveComponent, draw } = await setup();
    const el = canvas();
    const base: StoryFn = (args) => h(Counter, args);
    const wrap: Decorator = (_story, ctx) => ({
      render: () =>
        h('section', { class: String(ctx.globals['theme'] ?? 'light') }, [
          h(resolveComponent('story')),
        ]),
    });
    const story = decorateStory(base, [wrap], { decorated: renderer.decorated });
    await draw(story, context(el, { label: 'Add' }));
    await click(el);
    expect(el.textContent).toBe('Add 1');
    await draw(story, context(el, { label: 'More' }));
    expect(el.textContent).toBe('More 1');
    expect(el.querySelector('section')?.className).toBe('light');
    // Globals are reactive too: the decorator that is mounted reads the new one
    await draw(story, context(el, { label: 'More' }, { theme: 'dark' }));
    expect(el.querySelector('section')?.className).toBe('dark');
    expect(el.textContent).toBe('More 1');
    renderer.unmount(el);
    // Mounted again, it starts anew
    await draw(story, context(el, { label: 'Again' }));
    expect(el.textContent).toBe('Again 0');
    renderer.unmount(el);
  });

  test('a render that returns a component keeps it, and its args are reactive', async () => {
    const { renderer, Counter, h, draw } = await setup();
    const el = canvas();
    const base: StoryFn = (args) => ({
      setup: () => () => h(Counter, { label: String(args['label']) }),
    });
    const story = decorateStory(base, []);
    await draw(story, context(el, { label: 'Add' }));
    await click(el);
    expect(el.textContent).toBe('Add 1');
    await draw(story, context(el, { label: 'More' }));
    expect(el.textContent).toBe('More 1');
    // Another story in the same place is another component
    const other = decorateStory(() => ({ setup: () => () => h('p', 'other') }), []);
    await draw(other, { ...context(el, {}), id: 'counter--other' });
    expect(el.textContent).toBe('other');
    renderer.unmount(el);
  });

  test('the same story in two places keeps a count for each', async () => {
    const { renderer, Counter, h, resolveComponent, draw } = await setup();
    const [one, two] = [canvas(), canvas()];
    const wrap: Decorator = () => ({ render: () => h('div', [h(resolveComponent('story'))]) });
    const story = decorateStory((args) => h(Counter, args), [wrap], {
      decorated: renderer.decorated,
    });
    await draw(story, context(one, { label: 'One' }));
    await draw(story, context(two, { label: 'Two' }));
    await click(one);
    await draw(story, context(one, { label: 'One' }));
    await draw(story, context(two, { label: 'Two' }));
    expect([one.textContent, two.textContent]).toEqual(['One 1', 'Two 0']);
    renderer.unmount(one);
    renderer.unmount(two);
  });
});

describe('svelte', () => {
  beforeAll(useSvelteClient);

  test('a decorator that wraps the story keeps the picked rating when an arg changes', async () => {
    const svelte = await import('../../src/story/renderers/svelte');
    const { default: Wrap } = (await import('../fixtures/svelte/Wrap.svelte')) as unknown as {
      default: () => unknown;
    };
    const { default: Rating } =
      (await import('../../examples/svelte/src/Rating.svelte')) as unknown as {
        default: () => unknown;
      };
    const el = canvas();
    const wrap: Decorator = (_story, ctx) => ({
      Component: Wrap,
      props: { theme: String(ctx.globals['theme'] ?? 'light') },
    });
    const story = decorateStory((args) => ({ Component: Rating, props: args }), [wrap], {
      decorated: svelte.decorated,
    });
    const draw = async (ctx: StoryContext): Promise<void> => {
      await svelte.render(() => story(ctx), el, ctx);
    };
    await draw(context(el, { label: 'Stars', max: 3 }));
    el.querySelectorAll('button')[1]?.click();
    await flush();
    expect(el.querySelector('output')?.textContent).toBe('2 / 3');
    await draw(context(el, { label: 'Stars', max: 4 }));
    expect(el.querySelectorAll('button')).toHaveLength(4);
    expect(el.querySelector('output')?.textContent).toBe('2 / 4');
    // The wrapper gets its new props as well
    await draw(context(el, { label: 'Stars', max: 4 }, { theme: 'dark' }));
    expect(el.querySelector<HTMLElement>('.wrap')?.dataset['theme']).toBe('dark');
    expect(el.querySelector('output')?.textContent).toBe('2 / 4');
    svelte.unmount(el);
    await draw(context(el, { label: 'Stars', max: 4 }));
    expect(el.querySelector('output')?.textContent).toBe('0 / 4');
    svelte.unmount(el);
  });
});

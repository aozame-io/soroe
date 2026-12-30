/** The Angular renderer in happy-dom: a story becomes an application, and new args reach it. */
import { afterEach, describe, expect, spyOn, test } from 'bun:test';

import type { Args, StoryContext } from '../../src/shared/types';
import { flush, setupDom } from '../support/dom';
import {
  ButtonComponent,
  LegacyComponent,
  LegacyModule,
  NoSelectorComponent,
  ShoutPipe,
  SignalComponent,
  component,
} from './classes';

setupDom();

const angular = await import('../../src/story/renderers/angular');
const { ENVIRONMENT_INITIALIZER } = await import('@angular/core');

const mounted: HTMLElement[] = [];

function canvas(): HTMLElement {
  const el = document.createElement('div');
  document.body.append(el);
  mounted.push(el);
  return el;
}

afterEach(() => {
  mounted.splice(0).forEach((el) => {
    angular.unmount(el);
    el.remove();
  });
});

const ctx = (el: HTMLElement, component_: unknown, id = 'example-button--primary'): StoryContext =>
  ({ canvasElement: el, component: component_, id }) as StoryContext;

/** Renders what a story function returned, as the preview does: the result gets its template first. */
async function show(el: HTMLElement, result: unknown, context: StoryContext): Promise<void> {
  await angular.render(() => angular.rendered(result, context), el, context);
  await flush();
}

describe('angular renderer', () => {
  test('renders the component with the args as inputs, and sends new args without starting over', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    await show(el, angular.defaultRender(ButtonComponent, { label: 'Save' }), context);
    const host = el.querySelector('example-button--primary');
    expect(host?.querySelector('button')?.textContent).toBe('Save');
    await show(el, { props: { label: 'Saved' } }, context);
    expect(el.querySelector('button')?.textContent).toBe('Saved');
    // the same application: its element is the one from before
    expect(el.querySelector('example-button--primary')).toBe(host);
  });

  test('a story is up once what follows the start in microtasks is done, such as the first route', async () => {
    let routed = false;
    const navigate = async (left: number): Promise<void> => {
      await Promise.resolve();
      if (left > 0) await navigate(left - 1);
      else routed = true;
    };
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    const start = { provide: ENVIRONMENT_INITIALIZER, multi: true, useValue: () => navigate(200) };
    const story = { props: { label: 'Go' }, applicationConfig: { providers: [start] } };
    await angular.render(() => angular.rendered(story, context), el, context);
    expect(routed).toBe(true);
  });

  test('outputs call the arg of their name', async () => {
    const el = canvas();
    const heard: unknown[] = [];
    const pressed = (value: unknown): void => {
      heard.push(value);
    };
    await show(el, { props: { label: 'Go', pressed } }, ctx(el, ButtonComponent));
    el.querySelector('button')?.click();
    expect(heard).toEqual(['Go']);
  });

  test('signal inputs, models and outputs', async () => {
    const el = canvas();
    const heard: unknown[] = [];
    const picked = (value: unknown): void => {
      heard.push(value);
    };
    await show(el, { props: { text: 'Signals', count: 4, picked } }, ctx(el, SignalComponent));
    expect(el.querySelector('i')?.textContent).toBe('Signals');
    el.querySelector('i')?.click();
    expect(heard).toEqual([4]);
  });

  test('a template of the story, with props that are not inputs', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    const story = (title: string): unknown => ({
      template: '<h2>{{ title }}</h2><app-button [label]="label"></app-button>',
      props: { title, label: 'In' },
    });
    await show(el, story('First'), context);
    expect(el.querySelector('h2')?.textContent).toBe('First');
    expect(el.querySelector('button')?.textContent).toBe('In');
    await show(el, story('Second'), context);
    expect(el.querySelector('h2')?.textContent).toBe('Second');
  });

  test('a new template starts the story anew', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    await show(el, { template: '<p>one</p>' }, context);
    const first = el.firstElementChild;
    await show(el, { template: '<p>two</p>' }, context);
    expect(el.textContent).toBe('two');
    expect(el.firstElementChild).not.toBe(first);
  });

  test('props that are no inputs are set on the component itself', async () => {
    const Plain = component(
      { selector: 'app-plain', template: '<em>{{ note }}</em>' },
      class Plain {
        note = 'own';
      },
    );
    const el = canvas();
    const context = ctx(el, Plain);
    await show(el, { props: { note: 'given' } }, context);
    expect(el.querySelector('em')?.textContent).toBe('given');
    await show(el, { props: { note: 'again' } }, context);
    expect(el.querySelector('em')?.textContent).toBe('again');
  });

  test('a component without a selector', async () => {
    const el = canvas();
    await show(el, { props: {} }, ctx(el, NoSelectorComponent));
    expect(el.textContent).toContain('No selector: x');
  });

  test('moduleMetadata: a component declared by the story, with a pipe; styles', async () => {
    const el = canvas();
    const story = {
      props: { text: 'quiet' },
      moduleMetadata: { declarations: [ShoutPipe] },
      styles: ['app-legacy { color: red }'],
    };
    await show(el, story, ctx(el, LegacyComponent));
    expect(el.querySelector('app-legacy')?.textContent).toBe('QUIET');
    const el2 = canvas();
    await show(
      el2,
      { props: { text: 'mod' }, moduleMetadata: { imports: [LegacyModule] } },
      ctx(el2, LegacyComponent, 'a--b'),
    );
    expect(el2.querySelector('app-legacy')?.textContent).toBe('MOD');
  });

  test('new module metadata starts the story anew; applicationConfig provides', async () => {
    const Asks = component(
      { selector: 'app-asks', template: '{{ greeting }}' },
      class Asks {
        greeting = '';
      },
      { inputs: ['greeting'] },
    );
    const el = canvas();
    const context = ctx(el, Asks);
    const story = (value: string): unknown => ({
      props: { greeting: value },
      applicationConfig: { providers: [{ provide: 'word', useValue: value }] },
    });
    await show(el, story('hello'), context);
    const first = el.firstElementChild;
    await show(el, story('bye'), context);
    expect(el.textContent).toBe('bye');
    expect(el.firstElementChild).not.toBe(first);
  });

  test('the same story twice on a page', async () => {
    const one = canvas();
    const two = canvas();
    await show(one, { props: { label: 'One' } }, ctx(one, ButtonComponent, 'twice--story'));
    await show(two, { props: { label: 'Two' } }, ctx(two, ButtonComponent, 'twice--story'));
    expect(one.querySelector('button')?.textContent).toBe('One');
    expect(two.querySelector('button')?.textContent).toBe('Two');
    const marks = two.firstElementChild?.getAttributeNames() ?? [];
    expect(marks.some((name) => /^twice--story-\d+$/u.test(name))).toBe(true);
  });

  test('an id that cannot be a tag name gets one made from it', async () => {
    const el = canvas();
    await show(el, { props: {} }, ctx(el, ButtonComponent, '1_odd.id'));
    expect(el.firstElementChild?.localName).toBe('sb-1oddid-component');
  });

  test('a story that fails to start can be rendered again', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    // Angular also writes the error to the console
    const quiet = spyOn(console, 'error').mockImplementation(() => undefined);
    // a standalone component may not be declared: Angular refuses the story's module
    const broken = { template: '<p>x</p>', moduleMetadata: { declarations: [SignalComponent] } };
    const shown = angular.render(() => angular.rendered(broken, context), el, context);
    await expect(shown).rejects.toThrow('marked as standalone');
    await flush();
    await show(
      el,
      { ...broken, moduleMetadata: { declarations: [SignalComponent] } },
      context,
    ).catch(() => undefined);
    quiet.mockRestore();
    await show(el, { template: '<p>fine</p>' }, context);
    expect(el.textContent).toBe('fine');
  });

  test('what was removed from the page behind our back is put back', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    await show(el, { props: { label: 'A' } }, context);
    el.replaceChildren();
    await show(el, { props: { label: 'B' } }, context);
    expect(el.querySelector('button')?.textContent).toBe('B');
  });

  test('unmount empties the element; a second unmount does nothing', async () => {
    const el = canvas();
    await show(el, { props: { label: 'A' } }, ctx(el, ButtonComponent));
    angular.unmount(el);
    expect(el.childElementCount).toBe(0);
    angular.unmount(el);
  });

  test('an unmount while the story starts leaves nothing behind', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    const started = angular.render(() => angular.rendered({ props: {} }, context), el, context);
    angular.unmount(el);
    await started;
    await flush();
    expect(el.querySelector('button')).toBeNull();
  });

  test('a story must return an object', async () => {
    const el = canvas();
    const context = ctx(el, ButtonComponent);
    await expect(angular.render(() => 'text', el, context)).rejects.toThrow(
      'a story must return an object',
    );
  });
});

describe('what the renderer tells the preview', () => {
  test('the default render passes the args as props; updates reload the page', () => {
    const args: Args = { a: 1 };
    expect(angular.defaultRender(ButtonComponent, args)).toEqual({ props: args });
    expect(angular.reloadOnUpdate).toBe(true);
  });

  test('rendered: only a story without a template gets one, and only once', () => {
    const context = ctx(document.body, ButtonComponent);
    expect(angular.rendered({ props: { label: 'a' } }, context)).toEqual({
      props: { label: 'a' },
      template: '<app-button [label]="label"></app-button>',
      userDefinedTemplate: false,
    });
    const own = { template: '<b></b>' };
    expect(angular.rendered(own, context)).toEqual({ ...own, userDefinedTemplate: true });
    const marked = { template: '<i></i>', userDefinedTemplate: false };
    expect(angular.rendered(marked, context)).toBe(marked);
    expect(angular.rendered('text', context)).toBe('text');
    const bare = { props: {} };
    expect(angular.rendered(bare, ctx(document.body, undefined))).toBe(bare);
  });

  test('the source snippet writes the args out', () => {
    expect(angular.sourceSnippet(ButtonComponent, { label: 'Hi' })).toBe(
      `<app-button [label]="'Hi'"></app-button>`,
    );
    expect(angular.sourceSnippet(undefined, {})).toBeUndefined();
  });
});

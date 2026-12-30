/**
 * Puts a story on the page as an Angular application of its own, and keeps it there while only
 * its props change. Follows `@storybook/angular`'s AbstractRenderer: a new template or new module
 * metadata bootstraps anew, new props alone are sent to the running application.
 */
// oxlint-disable-next-line import/no-unassigned-import -- 読み込むと JIT コンパイラーが Angular に登録される
import '@angular/compiler';
import {
  provideZonelessChangeDetection,
  ɵresetCompiledComponents as resetCompiledComponents,
  type ApplicationRef,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import { isRecord } from '../../shared/guards';
import { moduleParts } from './moduleParts';
import { computesTemplateFromComponent, type Props } from './template';
import type { NgModuleMetadata, StoryFnAngularReturnType } from './types';
import { createStore, createWrapper, sendProps, STORY_PROPS, type PropsStore } from './wrapper';

type Mounted = {
  store: PropsStore;
  app: ApplicationRef | undefined;
  template: string | undefined;
  snapshot: string;
  tag: string;
  /** Renders of one element run one after another. */
  busy: Promise<void>;
  gone: boolean;
};

const roots = new WeakMap<HTMLElement, Mounted>();
/** How many live stories use each tag (the same story is on a docs page more than once). */
const tags = new Map<string, number>();
let serial = 0;

/** What tells two module metadata apart: classes by name, values as they are, to a depth that ends cycles. */
function snapshot(value: unknown, depth = 0): string {
  if (typeof value === 'function') return `ƒ${value.name}`;
  if (typeof value !== 'object' || value === null) return String(value);
  if (depth > 8) return '…';
  if (Array.isArray(value)) return `[${value.map((v) => snapshot(v, depth + 1)).join(',')}]`;
  return `{${Object.entries(value)
    .map(([k, v]) => `${k}:${snapshot(v, depth + 1)}`)
    .join(',')}}`;
}

/** The story's element: its id, or a name made from it when the id can't be a tag name. */
function storyTag(id: string): string {
  const invalid = /[^A-Za-z0-9-]/gu;
  return invalid.test(id) || !/^[a-z]/iu.test(id)
    ? `sb-${id.replaceAll(invalid, '')}-component`
    : id;
}

function destroy(app: ApplicationRef | undefined): void {
  if (app === undefined || app.destroyed) return;
  try {
    // The views first, while the injector they may read on teardown is still there
    const views = [...app.components];
    views.forEach((view) => {
      view.destroy();
    });
  } finally {
    app.destroy();
  }
}

/** The element an application's root component sits on. */
function hostOf(app: ApplicationRef): Node | null {
  const host: unknown = app.components[0]?.location.nativeElement;
  return host instanceof Node ? host : null;
}

/** `promise`, done either way. */
async function settled(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch {
    // whoever awaits the promise itself hears of it
  }
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * One application is bootstrapped at a time, and Angular's record of compiled components is
 * cleared after each: the same component is compiled into more than one story's module.
 */
function queued<T>(run: () => Promise<T>): Promise<T> {
  const before = queue;
  const result = (async (): Promise<T> => {
    await before;
    try {
      return await run();
    } finally {
      resetCompiledComponents();
    }
  })();
  queue = settled(result);
  return result;
}

/** Without zone.js on the page, change detection has to be the zoneless one (the default from Angular 21). */
function zoneless(): unknown[] {
  if (Reflect.get(globalThis, 'Zone') !== undefined) return [];
  return [provideZonelessChangeDetection()];
}

function storyResult(value: unknown): StoryFnAngularReturnType {
  if (!isRecord(value))
    throw new TypeError(
      'angular renderer: a story must return an object ({ props, template?, moduleMetadata? })',
    );
  return value;
}

/** The innermost story's result with the template it gets when it has none (decorators wrap it). */
export function withTemplate(result: unknown, component: unknown): unknown {
  if (!isRecord(result) || 'userDefinedTemplate' in result) return result;
  const given = result['template'];
  const userDefinedTemplate = given !== null && given !== undefined;
  if (userDefinedTemplate || component === undefined || component === null) {
    return userDefinedTemplate ? { ...result, userDefinedTemplate } : result;
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- props は利用者が返した入れ物
  const template = computesTemplateFromComponent(component, (result['props'] ?? {}) as Props);
  return { ...result, template, userDefinedTemplate };
}

/**
 * A turn of the event loop, on which no fake timers act. The router shows its first page in the
 * microtasks after the start: `play` finds that page, as it does in Storybook.
 */
async function tick(): Promise<void> {
  const { port1, port2 } = new MessageChannel();
  const { promise, resolve } = Promise.withResolvers<undefined>();
  port1.addEventListener('message', () => resolve(undefined), { once: true });
  port1.start();
  port2.postMessage(null);
  await promise;
  port1.close();
}

async function bootstrap(
  el: HTMLElement,
  state: Mounted,
  story: StoryFnAngularReturnType,
  component: unknown,
  metadata: NgModuleMetadata,
): Promise<void> {
  destroy(state.app);
  state.app = undefined;
  const others = (tags.get(state.tag) ?? 1) - 1;
  const host = document.createElement(state.tag);
  // The same story twice on a page: an attribute tells this one's element apart
  const mark = others === 0 ? undefined : `${state.tag}-${String((serial += 1))}`;
  if (mark !== undefined) host.toggleAttribute(mark, true);
  el.replaceChildren(host);
  const parts = moduleParts(metadata, component);
  const wrapper = createWrapper({
    selector: mark === undefined ? state.tag : `${state.tag}[${mark}]`,
    template: story.template,
    storyComponent: component,
    styles: story.styles,
    moduleMetadata: metadata,
    parts,
  });
  const providers = [
    ...zoneless(),
    { provide: STORY_PROPS, useValue: state.store },
    ...parts.applicationProviders,
    ...(story.applicationConfig?.providers ?? []),
  ];
  const app = await queued(() =>
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- providers は利用者のものをそのまま渡す
    bootstrapApplication(wrapper, { ...story.applicationConfig, providers: providers as never }),
  );
  if (state.gone) {
    destroy(app);
    return;
  }
  state.app = app;
  await tick();
}

/** Renders `result` (what the decorated story returned) into `el`. */
export async function mount(
  el: HTMLElement,
  result: unknown,
  component: unknown,
  id: string,
): Promise<void> {
  const story = storyResult(withTemplate(result, component));
  const props = story.props ?? {};
  const metadata = { ...story.moduleMetadata };
  const snap = snapshot([metadata, story.applicationConfig, story.styles]);
  const known = roots.get(el);
  const changed =
    known === undefined ||
    (known.app !== undefined && !el.contains(hostOf(known.app))) ||
    (story.template !== undefined && story.template !== known.template) ||
    snap !== known.snapshot;
  if (known !== undefined && !changed) {
    await known.busy;
    sendProps(known.store, props);
    return;
  }
  const state: Mounted = known ?? {
    store: createStore(props),
    app: undefined,
    template: undefined,
    snapshot: '',
    tag: storyTag(id),
    busy: Promise.resolve(),
    gone: false,
  };
  if (known === undefined) {
    roots.set(el, state);
    tags.set(state.tag, (tags.get(state.tag) ?? 0) + 1);
  }
  state.template = story.template;
  state.snapshot = snap;
  // The new application starts from these props; the old one's listeners went with it
  state.store = createStore(props);
  const before = state.busy;
  const run = (async (): Promise<void> => {
    await before;
    try {
      if (!state.gone) await bootstrap(el, state, story, component, metadata);
    } catch (error) {
      // a story that failed to start is started anew by the next render
      state.snapshot = '';
      throw error;
    }
  })();
  state.busy = settled(run);
  await run;
}

export function unmount(el: HTMLElement): void {
  const state = roots.get(el);
  if (state === undefined) return;
  roots.delete(el);
  state.gone = true;
  const left = (tags.get(state.tag) ?? 1) - 1;
  if (left <= 0) tags.delete(state.tag);
  else tags.set(state.tag, left);
  destroy(state.app);
  state.app = undefined;
  el.replaceChildren();
}

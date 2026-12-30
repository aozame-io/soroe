/**
 * What the Next.js adapter tests share: happy-dom, a fake manager window (to see Actions), and
 * rendering a story the way the preview does (restore spies, run the framework's loader, then
 * its decorator and renderer).
 */
import { beforeAll } from 'bun:test';

import type { ReactNode } from 'react';

import { decorators, loaders } from '../../src/compile/frameworks/nextjs/preview';
import { render } from '../../src/compile/frameworks/nextjs/renderer';
import type { HookContext, StoryContext } from '../../src/shared/types';
import { restoreAllMocks } from '../../src/story/testing/spy';
import { fakeWindow, flush, setupDom } from './dom';

setupDom('', {
  navigation: { disableMainFrameNavigation: true, disableChildPageNavigation: true },
});

const parent = fakeWindow();

beforeAll(() => {
  Object.defineProperty(globalThis, 'parent', { configurable: true, value: parent.win });
});

/** Names of the calls shown in the Actions panel so far. */
export const actions = (): string[] =>
  (parent.posted as Record<string, unknown>[])
    .filter((m) => m['type'] === 'action')
    .map((m) => String(m['name']));

/** What the preview does before a story: restore the spies, then run the framework's loader. */
export function enter(
  nextjs: Record<string, unknown>,
  globals: Record<string, unknown> = {},
): void {
  restoreAllMocks();
  const context = { globals, parameters: { nextjs } } as unknown as HookContext;
  loaders.forEach((loader) => {
    loader(context);
  });
}

/** Runs the loader, then renders `node` through the framework's decorator and renderer. */
export async function show(
  node: () => ReactNode,
  nextjs: Record<string, unknown> = {},
): Promise<HTMLElement> {
  enter(nextjs);
  const el = document.createElement('div');
  document.body.append(el);
  const context = {
    canvasElement: el,
    id: 'story--a',
    parameters: { nextjs },
  } as unknown as StoryContext;
  const [decorator] = decorators;
  await render(() => decorator?.(() => node(), context), el, context);
  await flush();
  return el;
}

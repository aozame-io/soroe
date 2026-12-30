/** The RTL addon: the toolbar button and the story's `dir` (same global as storybook-addon-rtl). */
import { beforeAll, expect, test } from 'bun:test';

import type { API } from '../../src/manager';
import type { StoryContext } from '../../src/shared/types';
import { definePreview } from '../../src/story/run/csfFactories';
import addonRtl from '../../src/ui/addons/rtl/index';
import preview from '../../src/ui/addons/rtl/preview';
import { visibleTools, type ManagerContext } from '../../src/ui/manager/registry';
import { loadAddons } from '../../src/ui/manager/storybookApi';
import { INITIAL_VIEWPORTS, MINIMAL_VIEWPORTS } from '../../src/viewport';
import { setupDom } from '../support/dom';

setupDom();

let globals: Record<string, unknown> = { addonRtl: 'ltr' };
let storyGlobals: Record<string, unknown> = {};
const api = {
  getGlobals: () => ({ ...globals, ...storyGlobals }),
  getStoryGlobals: () => storyGlobals,
  getUserGlobals: () => globals,
  updateGlobals: (g: Record<string, unknown>) => {
    globals = { ...globals, ...g };
  },
} as unknown as API;

beforeAll(async () => {
  await import('../../src/ui/addons/rtl/manager');
  loadAddons(api);
});

const ctx = { storyId: 'a--b', viewMode: 'story', parameters: {} } as unknown as ManagerContext;
function button(): HTMLButtonElement {
  const tool = visibleTools(ctx, 'start').find((t) => t.id === 'storybook/rtl/rtl-tool');
  const el: unknown = tool?.render(ctx);
  if (!(el instanceof HTMLButtonElement)) throw new Error('no button');
  return el;
}

test('the button switches globals.addonRtl back and forth', () => {
  expect(button().title).toBe('Switch direction to right-to-left');
  button().click();
  expect(globals['addonRtl']).toBe('rtl');
  expect(button().title).toBe('Switch direction to left-to-right');
  button().click();
  expect(globals['addonRtl']).toBe('ltr');
});

test('a story that sets the global fixes the direction', () => {
  storyGlobals = { addonRtl: 'rtl' };
  expect(button().disabled).toBe(true);
  storyGlobals = {};
  expect(button().disabled).toBe(false);
});

test('the decorator sets dir on the story root only', () => {
  const canvasElement = document.createElement('div');
  const run = (g: Record<string, unknown>): unknown =>
    Reflect.apply(preview.decorators?.[0] ?? (() => undefined), undefined, [
      () => 'story',
      { canvasElement, globals: g } as unknown as StoryContext,
    ]);
  expect(run({ addonRtl: 'rtl' })).toBe('story');
  expect(canvasElement.dir).toBe('rtl');
  run({});
  expect(canvasElement.dir).toBe('ltr');
  expect(document.documentElement.dir).toBe('');
});

test('registers in a CSF Next preview', () => {
  expect(definePreview({ addons: [addonRtl()] }).composed.initialGlobals).toEqual({
    addonRtl: 'ltr',
  });
});

test('viewport lists have the ids and sizes of storybook/viewport', () => {
  expect(INITIAL_VIEWPORTS.iphone14pro).toEqual({
    name: 'iPhone 14 Pro',
    styles: { width: '393px', height: '852px' },
    type: 'mobile',
    device: 'iphone',
  });
  expect(Object.keys(INITIAL_VIEWPORTS)).toHaveLength(28);
  expect(Object.keys(MINIMAL_VIEWPORTS)).toEqual(['mobile1', 'mobile2', 'tablet', 'desktop']);
});

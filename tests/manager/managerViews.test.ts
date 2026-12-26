/** Parts of the manager's screens drawn alone, in the states that the screens rarely get into. */
import { afterEach, beforeAll, beforeEach, describe, expect, test } from 'bun:test';

import type { PlayStep } from '../../src/client/channel';
import type { App } from '../../src/client/manager/app';
import type { PanelSpec } from '../../src/client/manager/registry';
import type { ReviewView } from '../../src/client/manager/review/reviewPage';
import type { state as State } from '../../src/client/manager/state';
import { setupDom } from '../dom';
import { entry, managerConfigScript } from '../managerBoot';
import { all, clear, draw, named, one } from '../stage';

setupDom(managerConfigScript());

const isDisabled = (name: string): boolean => named(name).hasAttribute('disabled');

const calls: unknown[] = [];
const app = {
  post: (msg: unknown) => calls.push(msg),
  setGlobals: (globals: unknown) => calls.push(globals),
  context: () => ({}),
  renderPanel: () => calls.push('renderPanel'),
  renderToolbar: () => calls.push('renderToolbar'),
} as unknown as App;

let state: typeof State;

beforeAll(async () => {
  ({ state } = await import('../../src/client/manager/state'));
});
beforeEach(() => {
  calls.length = 0;
});
afterEach(() => {
  clear();
  state.globals = {};
  state.storyGlobals = {};
  state.parameters = {};
  state.play = undefined;
});

test('the review bar tells the place in the review, and stops at its ends', async () => {
  const { ReviewBar } = await import('../../src/client/manager/review/reviewBar');
  const at = (index: number, known = true): void => {
    draw(ReviewBar, {
      storyId: 'a--one',
      entry: known ? entry('Forms/A', 'One') : undefined,
      index,
      count: 4,
      onOpen: (i: number) => calls.push(i),
      onBack: () => calls.push('back'),
      onExit: () => calls.push('exit'),
    });
  };
  at(0);
  expect(one('.soroe-review-bar-title').textContent).toBe('A / One');
  expect(named('Review progress').textContent).toBe('1 of 4');
  expect(one('.soroe-review-progress-fill').style.width).toBe('25%');
  expect([isDisabled('Previous story'), isDisabled('Next story')]).toEqual([true, false]);
  at(1);
  expect([isDisabled('Previous story'), isDisabled('Next story')]).toEqual([false, false]);
  named('Previous story').click();
  named('Next story').click();
  expect(calls).toEqual([0, 2]);
  at(3, false);
  expect(one('.soroe-review-bar-title').textContent).toBe('a--one');
  expect([isDisabled('Previous story'), isDisabled('Next story')]).toEqual([false, true]);
});

test('a review of one story, which the index no longer has, and of an unknown time', async () => {
  const { ReviewPage } = await import('../../src/client/manager/review/reviewPage');
  const collections = [{ title: 'A', rationale: 'r', storyIds: ['gone--one'] }];
  const view = {
    review: { title: 'T', description: 'd', collections },
    pending: false,
    index: { v: 5, entries: {} },
    open: (slot: number) => calls.push(slot),
  } as unknown as ReviewView;
  draw(ReviewPage, { view });
  expect(one('.soroe-review-meta').textContent).toBe('Showing 1 story for quick review');
  expect(one('.soroe-review-footer').textContent).toStartWith('This review shows the 1 story most');
  named('Review story gone--one').click();
  expect(calls).toEqual([0]);
});

test('the changes button says what it shows, in every combination', async () => {
  const { ChangesButton } = await import('../../src/client/manager/review/changesButton');
  const label = (active: boolean, added: boolean, modified: boolean): string => {
    draw(ChangesButton, {
      active,
      added,
      modified,
      onShow: () => calls.push('show'),
      onClear: () => calls.push('clear'),
    });
    const [toggle, stop] = all('button');
    toggle?.click();
    expect(calls.pop()).toBe(active ? 'clear' : 'show');
    expect(toggle?.getAttribute('aria-pressed')).toBe(String(active));
    expect(stop === undefined).toBe(!active);
    return toggle?.textContent ?? '';
  };
  expect(label(false, true, true)).toBe('Show new and modified stories');
  expect(label(true, true, true)).toBe('Showing new and modified stories');
  expect(label(false, true, false)).toBe('Show new stories');
  expect(label(true, true, false)).toBe('Showing new stories');
  expect(label(false, false, true)).toBe('Show modified stories');
  expect(label(true, false, true)).toBe('Showing modified stories');
});

describe('the Interactions panel', () => {
  const BUTTONS = ['Go to start', 'Go back', 'Go forward', 'Go to end'];
  const steps: PlayStep[] = [
    { label: 'step', status: 'passed', ms: 3 },
    { label: 'click', status: 'passed', depth: 1 },
    { label: 'later', status: 'pending', depth: 1 },
  ];
  const show = async (status: 'running' | 'paused' | 'passed' | 'failed'): Promise<string> => {
    const { InteractionsPanel } = await import('../../src/client/manager/panels/panelViews');
    state.play = { status, steps, error: status === 'failed' ? 'boom' : undefined };
    draw(InteractionsPanel, { app });
    return BUTTONS.map((name) => (isDisabled(name) ? '-' : 'x')).join('');
  };

  test('goes back once it stops, and forward only while it is paused', async () => {
    expect(await show('running')).toBe('----');
    expect(await show('paused')).toBe('xxxx');
    expect(await show('passed')).toBe('xx--');
    expect(await show('failed')).toBe('xx--');
  });

  test('steps are indented by their depth, and can be jumped to unless it runs', async () => {
    await show('running');
    expect(all('li').map((li) => li.style.paddingLeft)).toEqual(
      [0, 16, 16].map((px) => `calc(var(--soroe-space-l) + ${String(px)}px)`),
    );
    all('li')[1]?.click();
    expect(calls).toEqual([]);
    await show('failed');
    all('li')[1]?.click();
    expect(calls).toEqual([{ type: 'playControl', action: 'goto', index: 1 }]);
    // an error that no step has is told below them
    expect(one('.soroe-play > :last-child').textContent).toBe('boom');
  });

  test('a story that waits has a button to run it; the choice is kept', async () => {
    const { store } = await import('../../src/client/manager/store');
    const toggle = (): HTMLInputElement => one('input[role="switch"]') as HTMLInputElement;
    const words = (): string[] => all('button').map((b) => b.textContent);
    await show('paused');
    expect(toggle().checked).toBe(true);
    // stopped by the debugger, not by the setting
    expect(words()).toContain('Rerun');
    toggle().click();
    expect([state.autoplay, store.get('autoplay')]).toEqual([false, false]);
    expect(calls).toEqual(['renderPanel', 'renderToolbar']);

    calls.length = 0;
    await show('paused');
    expect(words()).not.toContain('Rerun');
    all('button')
      .find((b) => b.textContent === 'Run')
      ?.click();
    expect(calls).toEqual([{ type: 'playControl', action: 'end' }]);

    // turned on again, the story on screen does not have to wait any longer
    calls.length = 0;
    toggle().click();
    expect(state.autoplay).toBe(true);
    expect(calls[0]).toEqual({ type: 'playControl', action: 'end' });
  });
});

describe('the tools', () => {
  test('a story that sets the globals locks its tools and says so', async () => {
    const tools = await import('../../src/client/manager/toolbar/essentialTools');
    state.storyGlobals = {
      backgrounds: { value: 'dark', grid: true },
      viewport: { value: 'mobile1' },
      vision: 'blurred',
      outline: true,
    };
    [tools.BackgroundTools, tools.ViewportTools, tools.OutlineTool].forEach((Tools) => {
      draw(Tools, { app });
      const buttons = all('button');
      expect(buttons.length).toBeGreaterThan(0);
      expect(buttons.map((b) => b.title)).toEqual(buttons.map(() => 'Set by this story (globals)'));
      expect(buttons.every((b) => b.hasAttribute('disabled'))).toBe(true);
    });
    draw(tools.VisionTool, { app });
    expect(one('button').title).toBe('Vision filter set by story globals');
  });

  test('`disable` in the parameters takes them away', async () => {
    const { BackgroundTools, ViewportTools } =
      await import('../../src/client/manager/toolbar/essentialTools');
    [BackgroundTools, ViewportTools].forEach((Tools) => {
      state.parameters = {};
      draw(Tools, { app });
      expect(all('button').length).toBeGreaterThan(0);
      state.parameters = { backgrounds: { disable: true }, viewport: { disable: true } };
      draw(Tools, { app });
      expect(all('button')).toEqual([]);
    });
  });

  test('the grid keeps the color, another size keeps the rotation, and a reset ends it', async () => {
    const { BackgroundTools, ViewportTools } =
      await import('../../src/client/manager/toolbar/essentialTools');
    state.globals = {
      backgrounds: { value: 'dark', grid: false },
      viewport: { value: 'mobile1', isRotated: true },
    };
    draw(BackgroundTools, { app });
    named('Apply a grid to the preview').click();
    draw(ViewportTools, { app });
    ['tablet', ''].forEach((value) => {
      one('[data-tool="Viewport"]').click();
      document.querySelector<HTMLElement>(`[role="option"][data-value="${value}"]`)?.click();
    });
    expect(calls).toEqual([
      { backgrounds: { value: 'dark', grid: true } },
      { viewport: { value: 'tablet', isRotated: true } },
      { viewport: { value: undefined, isRotated: false } },
    ]);
  });
});

test('a panel tab: a title that is a function, its count and its status', async () => {
  const { PanelTabs } = await import('../../src/client/manager/panels/panelTabs');
  const { store } = await import('../../src/client/manager/state');
  const none = (): undefined => undefined;
  const panels: PanelSpec[] = [
    { id: 'one', title: () => 'First', badge: () => 2, render: none },
    { id: 'two', title: 'Second', badge: () => 0, status: () => 'failed', render: none },
    { id: 'three', title: 'Third', badge: () => '', render: none },
  ];
  draw(PanelTabs, { app, panels, active: panels[0] });
  const tabs = all('[role="tab"]');
  expect(tabs.map((el) => el.textContent)).toEqual(['First2', 'Second', 'Third']);
  expect(tabs.map((el) => el.querySelectorAll('.soroe-badge-dot').length)).toEqual([0, 1, 0]);
  tabs[1]?.click();
  expect([state.panelTab, store.get('panelTab')]).toEqual(['two', 'two']);
  expect(calls).toEqual(['renderPanel']);
});

test('the controls change the args at once, and reset one or all of them', async () => {
  const { ControlsPanel } = await import('../../src/client/manager/panels/controlsPanel');
  state.args = { label: 'new', size: 2 };
  state.initialArgs = { label: 'old', size: 1 };
  state.argTypes = Object.fromEntries(
    ['label', 'size'].map((name) => [name, { name, control: { type: 'text' } }]),
  );
  draw(ControlsPanel, { app });
  const field = one('textarea, input') as HTMLTextAreaElement;
  field.value = 'typed';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  expect(state.args).toEqual({ label: 'typed', size: 2 });
  expect(calls).toEqual([{ type: 'updateArgs', args: { label: 'typed' } }]);
  calls.length = 0;
  all('button[title^="Reset"], button[aria-label^="Reset"]').forEach((el) => {
    el.click();
  });
  expect(calls).toContainEqual({ type: 'resetArgs' });
  expect(calls).toContainEqual({ type: 'resetArgs', keys: ['label'] });
  state.argTypes = {};
});

import { describe, expect, test } from 'bun:test';

import type { PlayStatus, PlayStep, ToManager } from '../../src/shared/channel/channel';
import type { PlayFunction, StoryContext } from '../../src/shared/types';
import { DEVICE_VIEWPORTS } from '../../src/shared/viewport/devices';
import {
  backgroundColor,
  backgroundGlobal,
  backgroundOptions,
  DEFAULT_BACKGROUNDS,
  gridSettings,
  MINIMAL_VIEWPORTS,
  viewportOptions,
  viewportSize,
} from '../../src/shared/viewport/options';
import { interaction } from '../../src/story/testing/instrument';
import { expect as sbExpect } from '../../src/test';
import { matchShortcut, shortcutLabel } from '../../src/ui/manager/settings/shortcuts';
import { runPlay } from '../../src/ui/preview/play/run';
import { createPlaySession } from '../../src/ui/preview/play/session';

describe('backgrounds (Storybook 9 shape)', () => {
  const parameters = {
    backgrounds: {
      options: { dark: { name: 'Dark', value: '#111' }, bad: { name: 1 } },
      grid: { cellSize: 8 },
    },
  };

  test('options come from parameters, with Storybook defaults as fallback', () => {
    expect(Object.keys(backgroundOptions(parameters))).toEqual(['dark']);
    expect(backgroundOptions({})).toBe(DEFAULT_BACKGROUNDS);
  });

  test('globals accept { value, grid } and a plain string', () => {
    expect(backgroundGlobal({ backgrounds: { value: 'dark', grid: true } })).toEqual({
      value: 'dark',
      grid: true,
    });
    expect(backgroundGlobal({ backgrounds: 'dark' })).toEqual({ value: 'dark', grid: false });
    expect(backgroundGlobal({})).toEqual({ grid: false });
  });

  test('color from the global, then parameters.backgrounds.default; disable wins', () => {
    expect(backgroundColor({ backgrounds: { value: 'dark' } }, parameters)).toBe('#111');
    expect(backgroundColor({}, { backgrounds: { default: 'light' } })).toBe('#F8F8F8');
    expect(backgroundColor({}, parameters)).toBeUndefined();
    expect(
      backgroundColor(
        { backgrounds: 'dark' },
        { backgrounds: { ...parameters.backgrounds, disable: true } },
      ),
    ).toBeUndefined();
  });

  test('grid settings fall back to Storybook defaults', () => {
    expect(gridSettings(parameters).cellSize).toBe(8);
    expect(gridSettings({})).toEqual({
      cellSize: 20,
      cellAmount: 5,
      opacity: 0.5,
      offsetX: 16,
      offsetY: 16,
    });
    const grid = { cellSize: -1, cellAmount: 0, opacity: 0, offsetX: 4, offsetY: Number.NaN };
    expect(gridSettings({ backgrounds: { grid }, layout: 'padded' })).toEqual({
      cellSize: 20,
      cellAmount: 5,
      opacity: 0,
      offsetX: 4,
      offsetY: 16,
    });
  });

  test('the grid starts where the story does', () => {
    expect(gridSettings({ layout: 'fullscreen' }).offsetX).toBe(0);
    expect(gridSettings({ layout: 'centered' }).offsetY).toBe(0);
    expect(gridSettings({ layout: 'fullscreen' }, true).offsetX).toBe(20);
  });
});

describe('viewport (Storybook 9 shape)', () => {
  test("defaults to Storybook's minimal viewports, then real devices", () => {
    const options = Object.entries(viewportOptions({}));
    expect(options.slice(0, 4)).toEqual(Object.entries(MINIMAL_VIEWPORTS));
    expect(Object.fromEntries(options.slice(4))).toEqual(DEVICE_VIEWPORTS);
    expect(viewportSize({ viewport: { value: 'mobile1' } }, {})).toEqual({ w: 320, h: 568 });
  });

  test('rotation, free sizes and reset', () => {
    expect(viewportSize({ viewport: { value: 'mobile1', isRotated: true } }, {})).toEqual({
      w: 568,
      h: 320,
    });
    expect(viewportSize({ viewport: '500-300' }, {})).toEqual({ w: 500, h: 300 });
    expect(viewportSize({ viewport: '5-300' }, {})).toEqual({ w: 40, h: 300 });
    expect(viewportSize({ viewport: { value: 'responsive' } }, {})).toBeUndefined();
    expect(viewportSize({}, {})).toBeUndefined();
    expect(viewportSize({ viewport: '50%-100%' }, {})).toBeUndefined();
  });

  test('parameters.viewport options and disable', () => {
    const parameters = {
      viewport: {
        options: { kiosk: { name: 'Kiosk', styles: { width: '1080px', height: '1920px' } } },
      },
    };
    expect(viewportSize({ viewport: { value: 'kiosk' } }, parameters)).toEqual({
      w: 1080,
      h: 1920,
    });
    expect(viewportSize({ viewport: 'kiosk' }, { viewport: { disable: true } })).toBeUndefined();
  });
});

describe('shortcuts', () => {
  const combo = (
    key: string,
    code: string,
    mods: { alt?: boolean; shift?: boolean; meta?: boolean } = {},
  ) => ({
    key,
    code,
    alt: mods.alt ?? false,
    shift: mods.shift ?? false,
    meta: mods.meta ?? false,
  });

  test('Storybook defaults, read from the physical key (macOS Alt+S is "ß")', () => {
    expect(matchShortcut(combo('ß', 'KeyS', { alt: true }))).toBe('toggleNav');
    expect(matchShortcut(combo('a', 'KeyA', { alt: true }))).toBe('togglePanel');
    expect(matchShortcut(combo('k', 'KeyK', { meta: true }))).toBe('search');
    expect(matchShortcut(combo('ArrowUp', 'ArrowUp', { alt: true }))).toBe('prevComponent');
    expect(matchShortcut(combo('ArrowDown', 'ArrowDown', { meta: true, shift: true }))).toBe(
      'expandAll',
    );
    expect(matchShortcut(combo('Ï', 'KeyI', { alt: true, shift: true }))).toBe('openInIsolation');
    expect(matchShortcut(combo('2', 'Digit2'))).toBe('focusIframe');
  });

  test('plain letters are not shortcuts (no j / k / s)', () => {
    expect(matchShortcut(combo('s', 'KeyS'))).toBeUndefined();
    expect(matchShortcut(combo('j', 'KeyJ'))).toBeUndefined();
    expect(matchShortcut(combo('/', 'Slash'))).toBeUndefined();
  });

  test('labels', () => {
    expect(shortcutLabel('toggleNav', true)).toBe('⌥ S');
    expect(shortcutLabel('search', false)).toBe('Ctrl K');
    expect(shortcutLabel('collapseAll', true)).toBe('⌘ ⇧ ↑');
  });
});

type Report = { status: PlayStatus; steps: PlayStep[] };

async function until(check: () => boolean): Promise<void> {
  // oxlint-disable-next-line no-restricted-syntax -- 状態が変わるまで順番に待つ
  for (let i = 0; i < 200 && !check(); i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(1);
  }
}

describe('interactions debugger', () => {
  const context = {} as unknown as StoryContext;
  const play: PlayFunction = async ({ step }) => {
    await step('first', async () => {
      await sbExpect(1).toBe(1);
    });
    await step('second', async () => {
      await sbExpect(2).toBe(2);
    });
  };

  test('lists steps and nested helpers with depth', async () => {
    const reports: Report[] = [];
    await runPlay(play, context, (status, steps) => {
      reports.push({ status, steps });
    }).done;
    const last = reports.at(-1);
    expect(last?.status).toBe('passed');
    expect(last?.steps.map((s) => [s.label, s.depth])).toEqual([
      ['first', 0],
      ['expect(1).toBe(1)', 1],
      ['second', 0],
      ['expect(2).toBe(2)', 1],
    ]);
  });

  test('pauses, steps forward and runs to the end', async () => {
    const reports: Report[] = [];
    const expected = [
      { label: 'first', status: 'passed' as const },
      { label: 'x', status: 'passed' as const },
    ];
    const run = runPlay(
      play,
      context,
      (status, steps) => {
        reports.push({ status, steps });
      },
      {
        pauseAt: 1,
        expected,
      },
    );
    await until(() => reports.at(-1)?.status === 'paused');
    expect(run.position).toBe(1);
    expect(reports.at(-1)?.steps.map((s) => s.status)).toEqual(['running', 'pending']);
    run.next();
    await until(() => reports.at(-1)?.status === 'paused' && run.position === 2);
    expect(run.position).toBe(2);
    run.end();
    await run.done;
    expect(reports.at(-1)?.status).toBe('passed');
  });

  test('pauses before a synchronous expect too (it then returns a promise, as in Storybook)', async () => {
    const reports: Report[] = [];
    const order: string[] = [];
    const syncPlay: PlayFunction = async () => {
      await sbExpect(1).toBe(1);
      order.push('after first');
      await sbExpect(2).toBe(2);
      order.push('after second');
    };
    const run = runPlay(
      syncPlay,
      context,
      (status, steps) => {
        reports.push({ status, steps });
      },
      {
        pauseAt: 1,
      },
    );
    await until(() => reports.at(-1)?.status === 'paused');
    // the first matcher ran synchronously; the play function now waits before the second one
    expect(order).toEqual(['after first']);
    expect(run.position).toBe(1);
    run.next();
    await run.done;
    expect(order).toEqual(['after first', 'after second']);
    expect(reports.at(-1)?.steps.map((s) => [s.label, s.status])).toEqual([
      ['expect(1).toBe(1)', 'passed'],
      ['expect(2).toBe(2)', 'passed'],
    ]);
  });

  test('a matcher inside a helper that retries (waitFor) is not a pause point', async () => {
    const reports: Report[] = [];
    let calls = 0;
    const retryPlay: PlayFunction = async () => {
      const check = (): boolean => {
        calls += 1;
        // oxlint-disable-next-line typescript/no-floating-promises -- 止まらない所なので同期で終わる（止まると Promise が返り 1 回目で通ってしまう）
        sbExpect(calls).toBeGreaterThan(1);
        return true;
      };
      await interaction('retried()', () => Promise.resolve().then(check).catch(check));
    };
    const run = runPlay(
      retryPlay,
      context,
      (status, steps) => {
        reports.push({ status, steps });
      },
      {
        pauseAt: 1,
      },
    );
    await until(() => reports.at(-1)?.status === 'paused');
    run.end();
    await run.done;
    expect(reports.at(-1)?.status).toBe('passed');
    expect(calls).toBe(2);
  });

  test('session: back / start / goto replay to an earlier point, cancel stays silent', async () => {
    const session = createPlaySession();
    const reports: Report[] = [];
    const report = (msg: ToManager) => {
      if (msg.type === 'playStatus') reports.push({ status: msg.status, steps: msg.steps });
    };
    expect(session.control('back')).toBeUndefined();
    await session.start('s', play, context, report);
    expect(session.control('back')).toEqual({ pauseAt: 3 });
    expect(session.control('start')).toEqual({ pauseAt: 0 });
    expect(session.control('goto', 2)).toEqual({ pauseAt: 2 });

    const paused = session.start('s', play, context, report, 0);
    await until(() => reports.at(-1)?.status === 'paused');
    // While paused, the previous run's steps are shown as pending.
    expect(reports.at(-1)?.steps).toHaveLength(4);
    const count = reports.length;
    session.cancel();
    await paused;
    expect(reports).toHaveLength(count);
  });
});

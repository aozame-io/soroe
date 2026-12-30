/** What a play function's run tells the Interactions panel about each interaction, and where the debugger stops (happy-dom). */
import { describe, expect, spyOn, test } from 'bun:test';

import type { PlayStep } from '../../src/shared/channel/channel';
import type { StoryContext } from '../../src/shared/types';
import { instantInteraction, interaction } from '../../src/story/testing/instrument';
import { runPlay } from '../../src/ui/preview/play/run';
import { flush, setupDom } from '../support/dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

describe('the interactions of a play function', () => {
  test('every interaction says how it ended, how deep it is and how long it took', async () => {
    const seen: PlayStep[][] = [];
    // The clock is the test's own, so that the times are exact on any machine
    let clock = 1000;
    const read = spyOn(performance, 'now').mockImplementation(() => clock);
    await runPlay(
      async ({ step }) => {
        await step('outer', async () => {
          await interaction('wait', async () => {
            await Bun.sleep(1);
            clock += 30;
          });
          await instantInteraction('look', () => 1);
        });
        await step('bad', async () => {
          await instantInteraction('look again', () => {
            throw new Error('\u001B[31mred\u001B[39m');
          });
        });
      },
      ctx(document.body),
      (_status, steps) => {
        seen.push(steps);
      },
    ).done.finally(() => read.mockRestore());
    // Each one is first shown as running
    expect(seen.map((steps) => steps.at(-1)?.status).slice(0, 3)).toEqual([
      undefined,
      'running',
      'running',
    ]);
    const last = seen.at(-1) ?? [];
    expect(last.map((s) => [s.label, s.status, s.depth, s.error])).toEqual([
      ['outer', 'passed', 0, undefined],
      ['wait', 'passed', 1, undefined],
      ['look', 'passed', 1, undefined],
      ['bad', 'failed', 0, 'red'],
      ['look again', 'failed', 1, 'red'],
    ]);
    expect(last.map((s) => s.ms)).toEqual([30, 30, 0, 0, 0]);
  });

  test('the debugger stops before a check of its own or in a step, not before one inside a running interaction', async () => {
    const got: unknown[] = [];
    const statuses: string[] = [];
    const waits = (value: unknown): unknown => (value instanceof Promise ? 'waits' : value);
    const run = runPlay(
      async ({ step }) => {
        await interaction('wait for', async () => {
          // What `waitFor` calls again and again must answer at once
          got.push(waits(instantInteraction('inside', () => 5)));
        });
        const second = instantInteraction('own', () => 6);
        got.push(waits(second));
        const own = await second;
        got.push(own);
        await step('step', async () => {
          const third = instantInteraction('in step', () => 7);
          got.push(waits(third));
          const inStep = await third;
          got.push(inStep);
        });
      },
      ctx(document.body),
      (status, steps) => {
        statuses.push(`${status}:${String(steps.length)}`);
      },
      { pauseAt: 1 },
    );
    await flush();
    expect(got).toEqual([5, 'waits']);
    expect(statuses.at(-1)).toBe('paused:2');
    run.next();
    await flush();
    // Before the step itself, then before the check in it
    expect(got).toEqual([5, 'waits', 6]);
    expect(statuses.at(-1)).toBe('paused:3');
    run.next();
    await flush();
    expect(got).toEqual([5, 'waits', 6, 'waits']);
    expect(statuses.at(-1)).toBe('paused:4');
    run.end();
    await run.done;
    expect(got).toEqual([5, 'waits', 6, 'waits', 7]);
    expect(statuses.at(-1)).toBe('passed:5');
  });

  test('a run that was cancelled starts no further interaction', async () => {
    const statuses: string[] = [];
    let ran = false;
    const cancel: { now?: () => void } = {};
    const run = runPlay(
      async ({ step }) => {
        // The step that is running when the run is cancelled is given up at once
        try {
          await step('one', () => {
            cancel.now?.();
          });
        } catch (error) {
          statuses.push(`thrown:${error instanceof Error ? error.name : ''}`);
        }
        try {
          await instantInteraction('two', () => {
            ran = true;
          });
        } catch (error) {
          statuses.push(`thrown:${error instanceof Error ? error.name : ''}`);
        }
      },
      ctx(document.body),
      (status, steps) => {
        statuses.push(`${status}:${String(steps.length)}`);
      },
    );
    cancel.now = run.cancel;
    await run.done;
    expect(ran).toBe(false);
    expect(statuses).toEqual([
      'running:0',
      'running:1',
      'thrown:PlayCancelledError',
      'thrown:PlayCancelledError',
    ]);
  });
});

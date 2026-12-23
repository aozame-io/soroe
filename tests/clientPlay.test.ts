/** The play function runner and the Interactions debugger session (pause, step, rewind), in happy-dom. */
import { describe, expect, test } from 'bun:test';

import type { PlayStep } from '../src/client/channel';
import { createPlaySession, runPlay } from '../src/client/preview/play';
import { instantInteraction, interaction } from '../src/instrument';
import type { PlayFunction, StoryContext } from '../src/types';
import { flush, setupDom } from './dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;

describe('play', () => {
  test('a failing step is marked and the error reported', async () => {
    const reports: [string, number, string | undefined][] = [];
    await runPlay(
      async ({ step }) => {
        await step('ok', () => undefined);
        await step('bad', () => {
          throw new Error('nope');
        });
      },
      ctx(document.body),
      (status, steps, error) => {
        reports.push([status, steps.length, error]);
      },
    ).done;
    expect(reports.at(-1)).toEqual(['failed', 2, 'nope']);
    await runPlay(
      () => Promise.reject(new Error('\u001B[31mplain\u001B[39m')),
      ctx(document.body),
      (status, _steps, error) => {
        reports.push([status, 0, error]);
      },
    ).done;
    expect(reports.at(-1)).toEqual(['failed', 0, 'plain']);
    await runPlay(
      () => {
        // A play function may throw anything.
        throw 'text' as unknown as Error;
      },
      ctx(document.body),
      (status, _steps, error) => {
        reports.push([status, 0, error]);
      },
    ).done;
    expect(reports.at(-1)).toEqual(['failed', 0, 'text']);
  });

  test('every interaction says how it ended, how deep it is and how long it took', async () => {
    const seen: PlayStep[][] = [];
    await runPlay(
      async ({ step }) => {
        await step('outer', async () => {
          await interaction('wait', () => Bun.sleep(30));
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
    ).done;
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
    const ms = Object.fromEntries(last.map((s) => [s.label, s.ms ?? -1]));
    expect(ms['wait']).toBeGreaterThanOrEqual(25);
    expect(ms['wait']).toBeLessThan(1000);
    expect(ms['outer']).toBeGreaterThanOrEqual(ms['wait'] ?? 0);
    expect(ms['look']).toBeGreaterThanOrEqual(0);
    expect(ms['look']).toBeLessThan(25);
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
        await step('one', () => {
          cancel.now?.();
        });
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
    expect(statuses).toEqual(['running:0', 'running:1', 'thrown:PlayCancelledError']);
  });

  const threeSteps: PlayFunction = async ({ step }) => {
    await step('one', () => undefined);
    await step('two', async () => {
      await step('nested', () => undefined);
    });
    await step('three', () => undefined);
  };

  test('pauses before an interaction, steps forward and runs to the end', async () => {
    const statuses: string[] = [];
    const run = runPlay(
      threeSteps,
      ctx(document.body),
      (status, steps) => {
        statuses.push(`${status}:${String(steps.length)}`);
      },
      {
        pauseAt: 1,
        expected: [
          { label: 'x', status: 'passed' },
          { label: 'y', status: 'passed', depth: 1 },
          { label: 'z', status: 'passed' },
        ],
      },
    );
    await flush();
    // Paused after "one": the rest of the previous run is shown as pending.
    expect(statuses.at(-1)).toBe('paused:3');
    expect(run.position).toBe(1);
    run.next();
    await flush();
    expect(run.position).toBe(2);
    run.end();
    await run.done;
    expect(statuses.at(-1)).toBe('passed:4');
  });

  test('a cancelled run reports nothing more', async () => {
    const statuses: string[] = [];
    const run = runPlay(
      threeSteps,
      ctx(document.body),
      (status) => {
        statuses.push(status);
      },
      {
        pauseAt: 0,
      },
    );
    await flush();
    run.cancel();
    await run.done;
    expect(statuses).toEqual(['running', 'paused']);
  });

  test('a session remembers the last run and maps debugger actions', async () => {
    const session = createPlaySession();
    expect(session.control('next')).toBeUndefined();
    const posts: unknown[] = [];
    await session.start('s', threeSteps, ctx(document.body), (m) => {
      posts.push(m);
    });
    expect(posts.at(-1)).toMatchObject({ type: 'playStatus', id: 's', status: 'passed' });
    const paused = session.start(
      's',
      threeSteps,
      ctx(document.body),
      (m) => {
        posts.push(m);
      },
      2,
    );
    await flush();
    expect(posts.at(-1)).toMatchObject({ status: 'paused' });
    expect(session.control('next')).toBeUndefined();
    await flush();
    expect(session.control('back')).toEqual({ pauseAt: 2 });
    await paused;
    const again = session.start(
      's',
      threeSteps,
      ctx(document.body),
      (m) => {
        posts.push(m);
      },
      1,
    );
    await flush();
    expect(session.control('goto', -3)).toEqual({ pauseAt: 0 });
    await again;
    const failing = session.start(
      'f',
      () => Promise.reject(new Error('boom')),
      ctx(document.body),
      (m) => {
        posts.push(m);
      },
    );
    await failing;
    expect(posts.at(-1)).toMatchObject({ status: 'failed', error: 'boom' });
    const last = session.start(
      's',
      threeSteps,
      ctx(document.body),
      (m) => {
        posts.push(m);
      },
      0,
    );
    await flush();
    expect(session.control('start')).toEqual({ pauseAt: 0 });
    await last;
    const ended = session.start(
      's',
      threeSteps,
      ctx(document.body),
      (m) => {
        posts.push(m);
      },
      0,
    );
    await flush();
    session.control('end');
    await ended;
    expect(posts.at(-1)).toMatchObject({ status: 'passed' });
    session.cancel();
  });
});

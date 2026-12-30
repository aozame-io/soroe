/** The play function runner and the Interactions debugger session (pause, step, rewind), in happy-dom. */
import { describe, expect, test } from 'bun:test';

import type { PlayFunction, StoryContext } from '../../src/shared/types';
import { interaction } from '../../src/story/testing/instrument';
import { forwardShortcuts } from '../../src/ui/preview/dom';
import { playRunning } from '../../src/ui/preview/play/going';
import { runPlay } from '../../src/ui/preview/play/run';
import { createPlaySession } from '../../src/ui/preview/play/session';
import { flush, setupDom } from '../support/dom';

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

  const wait = (ms: number) =>
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    });

  test('keys that a play function presses are not shortcuts', async () => {
    const keys: string[] = [];
    forwardShortcuts((msg) => {
      if (msg.type === 'shortcut') keys.push(msg.key);
    });
    const press = (key: string): void => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    };
    await runPlay(
      async () => {
        press('m');
        await interaction('press a key', async () => {
          await wait(1);
          press('f');
        });
      },
      ctx(document.body),
      () => undefined,
    ).done;
    press('s');
    expect(keys).toEqual(['s']);
  });

  test('a cancelled run ends at once, also in the middle of an interaction', async () => {
    const log: string[] = [];
    const slow: PlayFunction = async () => {
      await interaction('type slowly', async () => {
        await wait(150);
        log.push('typed');
      });
      log.push('went on');
    };
    const session = createPlaySession();
    const first = session.start('a--one', slow, ctx(document.body), () => undefined);
    await wait(10);
    expect(playRunning()).toBe(true);
    const t0 = performance.now();
    session.cancel();
    await first;
    expect(performance.now() - t0).toBeLessThan(100);
    // The interaction itself cannot be stopped: the next render waits for it, so that it does not
    // go on in the story drawn anew
    expect(playRunning()).toBe(true);
    await session.settled();
    expect(log).toEqual(['typed']);
    expect(playRunning()).toBe(false);
  });

  test('an interaction that does not end holds the next render back only for a moment', async () => {
    const session = createPlaySession();
    const stuck: PlayFunction = () => interaction('wait for ever', () => wait(3000));
    void session.start('a--one', stuck, ctx(document.body), () => undefined);
    await wait(10);
    const t0 = performance.now();
    session.cancel();
    await session.settled();
    expect(performance.now() - t0).toBeLessThan(1000);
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

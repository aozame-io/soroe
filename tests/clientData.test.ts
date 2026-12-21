/** Data handling of the client in happy-dom: serialization, the channel, loading, actions, play. */
import { describe, expect, mock, test } from 'bun:test';

import { listenToManager, send } from '../src/client/channel';
import { createActions } from '../src/client/preview/actions';
import { mustFind } from '../src/client/preview/dom';
import { createLoader, fetchIndex } from '../src/client/preview/loader';
import { createPlaySession, runPlay } from '../src/client/preview/play';
import { parseJsonParam, sourceFor } from '../src/client/preview/previewAnnotations';
import { serializable, serializeArgTypes } from '../src/client/serialize';
import { prepareStory } from '../src/compose';
import {
  defaultRender as vanillaDefaultRender,
  render as vanillaRender,
  sourceSnippet as vanillaSnippet,
  unmount as vanillaUnmount,
} from '../src/renderers/vanilla';
import type { IndexEntry, RendererModule, StoryContext } from '../src/types';
import { flush, jsonFetch, ORIGIN, setupDom } from './dom';

setupDom();

const ctx = (el: HTMLElement): StoryContext => ({ canvasElement: el }) as StoryContext;
const vanilla = {
  render: vanillaRender,
  unmount: vanillaUnmount,
  defaultRender: vanillaDefaultRender,
  sourceSnippet: vanillaSnippet,
} satisfies RendererModule;

describe('serialize', () => {
  test('primitives, functions, symbols, dates, cycles and depth', () => {
    const cyclic: Record<string, unknown> = { a: 1 };
    cyclic['self'] = cyclic;
    const list: unknown[] = [];
    list.push(list);
    const deep = { a: { b: { c: { d: { e: { f: { g: { h: 1 } } } } } } } };
    const date = new Date(0);
    expect(serializable(10n)).toBe('10n');
    expect(serializable(function named() {})).toEqual({ __fn: 'named' });
    expect(serializable(() => undefined)).toEqual({ __fn: 'anonymous' });
    expect(serializable(Symbol('s'))).toBe('Symbol(s)');
    expect(serializable(date)).toBe(date);
    expect(serializable(null)).toBeNull();
    expect(serializable(cyclic)).toEqual({ a: 1, self: '[Circular]' });
    expect(serializable(list)).toEqual(['[Circular]']);
    expect(JSON.stringify(serializable(deep))).toContain('[…]');
    expect(serializable(new Map([[1, 2]]))).toEqual({});
    expect(
      serializable({ $$typeof: Symbol.for('react.element'), type: function Btn() {} }),
    ).toEqual({ __element: 'Btn' });
    expect(serializable({ $$typeof: 1, type: 'div' })).toEqual({ __element: 'div' });
    expect(serializable({ $$typeof: 1, type: () => null })).toEqual({ __element: 'type' });
    expect(serializable({ $$typeof: 1, type: 3 })).toEqual({ __element: 'Element' });
  });

  test('DOM nodes and events (also React synthetic events)', () => {
    const input = document.createElement('input');
    input.id = 'name';
    input.value = 'v';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = true;
    const area = document.createElement('textarea');
    area.value = 'long';
    const ev = (target: EventTarget, e: Event): Event => {
      target.addEventListener(e.type, () => undefined);
      target.dispatchEvent(e);
      return e;
    };
    expect(serializable(document.createElement('div'))).toBe('<div>');
    expect(serializable(ev(input, new Event('input')))).toEqual({
      __event: 'input',
      target: 'input#name',
      value: 'v',
    });
    expect(serializable(ev(box, new Event('change')))).toMatchObject({ value: true });
    expect(serializable(ev(area, new Event('change')))).toMatchObject({ value: 'long' });
    expect(
      serializable({ nativeEvent: ev(input, new KeyboardEvent('keydown', { key: 'Enter' })) }),
    ).toMatchObject({ __event: 'keydown', key: 'Enter' });
    expect(serializable(new CustomEvent('pick', { detail: { id: 1 } }))).toEqual({
      __event: 'pick',
      detail: { id: 1 },
    });
  });

  test('arg types keep everything but `mapping`, and serialize `options`', () => {
    expect(
      serializeArgTypes({
        size: { options: ['s', () => 1], mapping: { s: 1 } },
        label: { control: 'text' },
      }),
    ).toEqual({ size: { options: ['s', { __fn: 'anonymous' }] }, label: { control: 'text' } });
  });
});

describe('channel', () => {
  test('send() tags messages and targets our own origin', () => {
    const post = mock((_msg: unknown, _origin: string) => undefined);
    send({ postMessage: post } as unknown as Window, { type: 'rerun' });
    expect(post).toHaveBeenCalledWith({ 'web-catalog': true, type: 'rerun' }, ORIGIN);
  });

  test('listeners can be removed', () => {
    const seen: unknown[] = [];
    const stop = listenToManager((msg) => {
      seen.push(msg.type);
    });
    const deliver = (): void => {
      globalThis.dispatchEvent(
        new MessageEvent('message', {
          data: { 'web-catalog': true, type: 'rerun' },
          origin: ORIGIN,
        }),
      );
    };
    deliver();
    stop();
    deliver();
    expect(seen).toEqual(['rerun']);
  });
});

describe('preview loader', () => {
  test('fetchIndex validates the payload', async () => {
    globalThis.fetch = jsonFetch({ v: 1, entries: { a: { id: 'a' } } });
    await expect(fetchIndex()).rejects.toThrow('not a valid story index');
    globalThis.fetch = jsonFetch({ v: 1, entries: {} });
    expect(await fetchIndex('index.json')).toEqual({ v: 1, entries: {} });
  });

  test('createLoader caches modules, explains unknown paths and takes hot updates', async () => {
    let n = 0;
    const { load, replace } = createLoader({
      './a.ts': async () => {
        n += 1;
        return { n };
      },
    });
    expect(await load('./a.ts')).toEqual({ n: 1 });
    expect(await load('./a.ts')).toEqual({ n: 1 });
    await expect(load('./b.ts')).rejects.toThrow('No importer for ./b.ts');
    replace('./a.ts', { n: 99 });
    expect(await load('./a.ts')).toEqual({ n: 99 });
  });

  test('mustFind explains a broken iframe.html', () => {
    expect(() => mustFind('#nope')).toThrow('#nope is missing from iframe.html');
  });
});

describe('preview annotations', () => {
  const prepared = (parameters: Record<string, unknown> = {}) =>
    prepareStory('Primary', {}, { title: 'X', component: 'my-el', parameters }, {}, 'X', {});

  test('sourceFor: explicit code, custom render source, generated snippet', () => {
    const entry = { source: '{ render: () => "x" }' } as IndexEntry;
    const code = { docs: { source: { code: 'custom' } } };
    expect(sourceFor(prepared(code), entry, {}, vanilla)).toBe('custom');
    expect(sourceFor(prepared(), entry, {}, vanilla)).toBe('{ render: () => "x" }');
    expect(sourceFor(prepared(), { source: '{ args: {} }' } as IndexEntry, { a: 1 }, vanilla)).toBe(
      '<my-el a="1"></my-el>',
    );
    expect(
      sourceFor(prepared(), undefined, {}, { render: vanilla.render, unmount: vanilla.unmount }),
    ).toBeUndefined();
  });

  test('parseJsonParam', () => {
    expect(parseJsonParam(null)).toBeUndefined();
    expect(parseJsonParam('')).toBeUndefined();
    expect(parseJsonParam('{')).toBeUndefined();
    expect(parseJsonParam('[1]')).toBeUndefined();
    expect(parseJsonParam('{"a":1}')).toEqual({ a: 1 });
  });
});

describe('actions', () => {
  test('wraps function args and `action` arg types, keeping wrappers stable', () => {
    const reported: unknown[] = [];
    const actions = createActions((id, name, args) => {
      reported.push([id, name, args]);
    });
    const onClick = (n: number): number => n * 2;
    const prepared = prepareStory(
      'A',
      {},
      { title: 'T', argTypes: { onClick: {}, onHover: { action: 'hovered' }, label: {} } },
      {},
      'T',
      {},
    );
    const args = actions.withActions(prepared, { onClick, label: 'x' });
    const again = actions.withActions(prepared, { onClick, label: 'x' });
    expect(again['onClick']).toBe(args['onClick']);
    expect((args['onClick'] as (n: number) => number)(2)).toBe(4);
    expect((args['onHover'] as () => unknown)()).toBeUndefined();
    expect(args['label']).toBe('x');
    expect(reported).toEqual([
      [prepared.id, 'onClick', [2]],
      [prepared.id, 'hovered', []],
    ]);
    actions.reset();
    expect(actions.withActions(prepared, { onClick })['onClick']).not.toBe(args['onClick']);
  });
});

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
      () => Promise.reject(new Error('plain')),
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

  const threeSteps = async ({ step }: StoryContext): Promise<void> => {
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
      { pauseAt: 1, expected: [{ label: 'x', status: 'passed' }, { label: 'y', status: 'passed', depth: 1 }, { label: 'z', status: 'passed' }] },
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
    const run = runPlay(threeSteps, ctx(document.body), (status) => statuses.push(status), {
      pauseAt: 0,
    });
    await flush();
    run.cancel();
    await run.done;
    expect(statuses).toEqual(['running', 'paused']);
  });

  test('a session remembers the last run and maps debugger actions', async () => {
    const session = createPlaySession();
    expect(session.control('next')).toBeUndefined();
    const posts: unknown[] = [];
    await session.start('s', threeSteps, ctx(document.body), (m) => posts.push(m));
    expect(posts.at(-1)).toMatchObject({ type: 'playStatus', id: 's', status: 'passed' });
    const paused = session.start('s', threeSteps, ctx(document.body), (m) => posts.push(m), 2);
    await flush();
    expect(posts.at(-1)).toMatchObject({ status: 'paused' });
    expect(session.control('next')).toBeUndefined();
    await flush();
    expect(session.control('back')).toBe(2);
    await paused;
    const again = session.start('s', threeSteps, ctx(document.body), (m) => posts.push(m), 1);
    await flush();
    expect(session.control('goto', -3)).toBe(0);
    await again;
    const failing = session.start(
      'f',
      () => Promise.reject(new Error('boom')),
      ctx(document.body),
      (m) => posts.push(m),
    );
    await failing;
    expect(posts.at(-1)).toMatchObject({ status: 'failed', error: 'boom' });
    const last = session.start('s', threeSteps, ctx(document.body), (m) => posts.push(m), 0);
    await flush();
    expect(session.control('start')).toBe(0);
    await last;
    const ended = session.start('s', threeSteps, ctx(document.body), (m) => posts.push(m), 0);
    await flush();
    session.control('end');
    await ended;
    expect(posts.at(-1)).toMatchObject({ status: 'passed' });
    session.cancel();
  });
});

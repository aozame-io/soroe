/** Data handling of the client in happy-dom: serialization, the channel, loading, actions, play. */
import { describe, expect, mock, spyOn, test } from 'bun:test';

import { listenToManager, send } from '../../src/shared/channel/channel';
import { serializable, serializeArgTypes } from '../../src/shared/channel/serialize';
import type { IndexEntry, RendererModule, StoryIndex } from '../../src/shared/types';
import {
  defaultRender as vanillaDefaultRender,
  render as vanillaRender,
  sourceSnippet as vanillaSnippet,
  unmount as vanillaUnmount,
} from '../../src/story/renderers/vanilla';
import { prepareStory } from '../../src/story/run/compose';
import { fn } from '../../src/story/testing/spy';
import { createActions } from '../../src/ui/preview/actions';
import { mustFind } from '../../src/ui/preview/dom';
import { createLoader, embeddedIndex, fetchIndex, shareIndex } from '../../src/ui/preview/loader';
import { sourceFor } from '../../src/ui/preview/source';
import { jsonFetch, ORIGIN, setupDom } from '../support/dom';

setupDom();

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
    // The same object reached twice is not a cycle.
    const shared = { x: 1 };
    expect(serializable({ a: shared, b: [shared, shared] })).toEqual({
      a: { x: 1 },
      b: [{ x: 1 }, { x: 1 }],
    });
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
    expect(post).toHaveBeenCalledWith({ soroe: true, type: 'rerun' }, ORIGIN);
  });

  test('listeners can be removed', () => {
    const seen: unknown[] = [];
    const stop = listenToManager((msg) => {
      seen.push(msg.type);
    });
    const deliver = (): void => {
      globalThis.dispatchEvent(
        new MessageEvent('message', {
          data: { soroe: true, type: 'rerun' },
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
    globalThis.fetch = jsonFetch({ v: 4, entries: {} });
    await expect(fetchIndex()).rejects.toThrow('not a valid story index');
    globalThis.fetch = jsonFetch({ v: 5, entries: [] });
    await expect(fetchIndex()).rejects.toThrow('not a valid story index');
    globalThis.fetch = jsonFetch({ v: 5, entries: {} });
    expect(await fetchIndex('index.json')).toEqual({ v: 5, entries: {} });
  });

  test('an entry that is not valid is left out and named, and the others stay', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const good = {
      id: 'a--b',
      title: 'A',
      name: 'B',
      exportName: 'B',
      importPath: './A.stories.ts',
      type: 'story',
      tags: ['dev'],
      html: '<p>Long</p>',
    };
    globalThis.fetch = jsonFetch({ v: 5, entries: { 'a--b': good, broken: { id: 'broken' } } });
    expect(await fetchIndex()).toEqual({ v: 5, entries: { 'a--b': good } } as StoryIndex);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('"broken"');
    warn.mockRestore();
  });

  test("a preview reads the index of the manager around it, unless it is another catalog's", async () => {
    const requests: string[] = [];
    const answer = (entries: Record<string, IndexEntry>): void => {
      const reply = jsonFetch({ v: 5, entries });
      globalThis.fetch = Object.assign(
        async (...args: Parameters<typeof fetch>) => {
          requests.push('index');
          return reply(...args);
        },
        { preconnect: fetch.preconnect },
      );
    };
    // happy-dom's window is its own parent, as the manager's is to a preview of the same page
    answer({});
    const shared = await shareIndex();
    const own = await embeddedIndex();
    expect(own).toEqual(shared);
    expect(own).not.toBe(shared);
    expect(requests).toHaveLength(1);

    const key = Symbol.for('soroe.index');
    Reflect.set(globalThis, key, { url: 'https://other.test/index.json', index: shareIndex() });
    await embeddedIndex();
    expect(requests).toHaveLength(3);

    // the manager could not load it: asked for again
    globalThis.fetch = jsonFetch({ v: 5 });
    await expect(shareIndex()).rejects.toThrow('not a valid story index');
    answer({});
    expect(await embeddedIndex()).toEqual({ v: 5, entries: {} });
    Reflect.deleteProperty(globalThis, key);
    await embeddedIndex();
    expect(requests).toHaveLength(5);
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
  const story = (parameters: Record<string, unknown> = {}) =>
    prepareStory('Primary', {}, { title: 'X', component: 'my-el', parameters }, {}, 'X', {});

  test('sourceFor: explicit code, custom render source, generated snippet', async () => {
    const entry = { source: '{ render: () => "x" }' } as IndexEntry;
    const code = { docs: { source: { code: 'custom' } } };
    const shown = async (...a: Parameters<typeof sourceFor>) => {
      const info = await sourceFor(...a);
      return info?.code;
    };
    expect(await shown(story(code), entry, {}, vanilla)).toBe('custom');
    expect(await shown(story(), entry, {}, vanilla)).toBe('{ render: () => "x" }');
    const args = { source: '{ args: {} }' } as IndexEntry;
    expect(await shown(story(), args, { a: 1 }, vanilla)).toBe('<my-el a="1"></my-el>');
    const bare = { render: vanilla.render, unmount: vanilla.unmount };
    expect(await sourceFor(story(), undefined, {}, bare)).toBeUndefined();
  });

  test('wraps function args and `action` arg types, keeping wrappers stable', () => {
    const reported: unknown[] = [];
    const actions = createActions((id, name, { args }) => {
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

  test('a spy from fn() stays a spy: its calls are logged and it still records them', () => {
    const reported: unknown[] = [];
    const actions = createActions((_id, name, { args }) => {
      reported.push([name, args]);
    });
    const spy = fn((n: number) => n + 1);
    const prepared = prepareStory('A', {}, { title: 'T', argTypes: { onChange: {} } }, {}, 'T', {});
    const wrapped = actions.withActions(prepared, { onChange: spy })['onChange'] as (
      n: number,
    ) => number;
    expect(wrapped(1)).toBe(2);
    expect(spy.mock.calls).toEqual([[1]]);
    expect(reported).toEqual([['onChange', [1]]]);
  });
});

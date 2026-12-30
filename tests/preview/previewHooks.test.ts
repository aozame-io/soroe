import { describe, expect, test } from 'bun:test';

import { RESET_STORY_ARGS, UPDATE_GLOBALS, UPDATE_STORY_ARGS } from '../../src/coreEvents';
import {
  addons,
  useArgs,
  useCallback,
  useChannel,
  useEffect,
  useGlobals,
  useMemo,
  useParameter,
  useReducer,
  useRef,
  useState,
  useStoryContext,
} from '../../src/previewApi';
import type { Decorator, StoryContext } from '../../src/shared/types';
import { decorateStory } from '../../src/story/run/compose';
import { hub } from '../../src/story/run/hub';
import { cleanupHooks, runEffects, withHooks } from '../../src/story/run/previewHooks';

const story = (id: string) =>
  ({
    id,
    args: { label: 'Hi' },
    globals: { theme: 'dark' },
    parameters: { notes: 'hello' },
  }) as unknown as StoryContext;

describe('preview hooks (storybook/preview-api)', () => {
  const posted: [string, unknown[]][] = [];
  let rerenders = 0;
  hub().bridge = {
    post: (event, args) => {
      posted.push([event, args]);
    },
    navigate: () => undefined,
    rerender: () => {
      rerenders += 1;
    },
    context: () => undefined,
    entries: () => [],
    storyUrl: (id) => id,
  };

  test('state, refs and memos keep their slot between renders of the same story', () => {
    const log: string[] = [];
    function Body(): {
      setCount: (next: number | ((c: number) => number)) => void;
      dispatch: (a: number) => void;
    } {
      const [count, setCount] = useState(() => 1);
      const ref = useRef({ renders: 0 });
      ref.current.renders += 1;
      const double = useMemo(() => count * 2, [count]);
      const getCount = useCallback(() => count, [count]);
      const [n, dispatch] = useReducer((s: number, a: number) => s + a, 10);
      log.push(
        `${String(count)} ${String(double)} ${String(getCount())} ${String(n)} ${String(ref.current.renders)}`,
      );
      return { setCount, dispatch };
    }
    const first = withHooks('d', story('a'), Body);
    first.setCount((c: number) => c + 1);
    first.dispatch(5);
    withHooks('d', story('a'), Body);
    expect(log).toEqual(['1 2 1 10 1', '2 4 2 15 2']);
    expect(rerenders).toBe(2);
    // another story starts fresh
    withHooks('d', story('b'), Body);
    expect(log.at(-1)).toBe('1 2 1 10 1');
  });

  test('effects run after render when deps change, and clean up', () => {
    const log: string[] = [];
    function Body(dep: number): void {
      useEffect(() => {
        log.push(`run ${String(dep)}`);
        return () => log.push(`clean ${String(dep)}`);
      }, [dep]);
    }
    withHooks('e', story('c'), () => {
      Body(1);
    });
    expect(log).toEqual([]);
    runEffects();
    withHooks('e', story('c'), () => {
      Body(1);
    });
    runEffects();
    withHooks('e', story('c'), () => {
      Body(2);
    });
    runEffects();
    cleanupHooks();
    expect(log).toEqual(['run 1', 'clean 1', 'run 2', 'clean 2']);
  });

  test('context hooks, and args / globals updates go through the channel', () => {
    posted.length = 0;
    const out = withHooks('c', story('d'), (): unknown[] => {
      const [args, updateArgs, resetArgs] = useArgs();
      const [globals, updateGlobals] = useGlobals();
      updateArgs({ label: 'Yo' });
      resetArgs(['label']);
      updateGlobals({ theme: 'light' });
      return [
        args['label'],
        globals['theme'],
        useParameter('notes'),
        useParameter('x', 7),
        useStoryContext().id,
      ];
    });
    expect(out).toEqual(['Hi', 'dark', 'hello', 7, 'd']);
    expect(posted).toEqual([
      [UPDATE_STORY_ARGS, [{ storyId: 'd', updatedArgs: { label: 'Yo' } }]],
      [RESET_STORY_ARGS, [{ storyId: 'd', argNames: ['label'] }]],
      [UPDATE_GLOBALS, [{ globals: { theme: 'light' } }]],
    ]);
  });

  test('useChannel listens while the story is shown', () => {
    const seen: unknown[] = [];
    const emit = withHooks('ch', story('e'), () =>
      useChannel({
        'acme/ping': (n: never) => {
          seen.push(n);
        },
      }),
    );
    runEffects();
    emit('acme/ping', 1);
    cleanupHooks();
    emit('acme/ping', 2);
    expect(seen).toEqual([1]);
  });

  test('hooks outside a decorator throw', () => {
    expect(() => useStoryContext()).toThrow(/decorator/u);
  });

  test('decorators get their own slots', () => {
    const Deco: Decorator = (Story) => {
      const [n, setN] = useState(5);
      return `${String(n)}:${String(Story())}:${typeof setN}`;
    };
    function Render(): string {
      const [s, setS] = useState('story');
      return `${s}${typeof setS === 'function' ? '' : '!'}`;
    }
    const fn = decorateStory(Render, [Deco]);
    expect(fn(story('f'))).toBe('5:story:function');
  });

  test('addons.getChannel() emits to the manager and to local listeners; once fires once', () => {
    posted.length = 0;
    const seen: unknown[] = [];
    const channel = addons.getChannel();
    channel.once('acme/x', (v: never) => {
      seen.push(v);
    });
    channel.emit('acme/x', 1);
    channel.emit('acme/x', 2);
    expect(seen).toEqual([1]);
    expect(posted.map(([e]) => e)).toEqual(['acme/x', 'acme/x']);
  });
});

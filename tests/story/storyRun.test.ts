/** `Story.run()`, `load()` and `play()` of portable stories, and `run()` of CSF Factories. */
import { afterEach, describe, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- composeStories はストーリーファイルの export をまとめて受け取る API
import * as ButtonStories from '../../examples/react/src/components/Button.stories';
import type { Decorator, PlayContext, StoryContext } from '../../src/shared/types';
// oxlint-disable-next-line import/no-namespace -- レンダラーはモジュールの名前空間のまま渡す
import * as react from '../../src/story/renderers/react';
// oxlint-disable-next-line import/no-namespace -- 同上
import * as vanilla from '../../src/story/renderers/vanilla';
import { definePreview } from '../../src/story/run/csfFactories';
import { composeStories, composeStory, setProjectAnnotations } from '../../src/story/run/portable';
import { useEffect } from '../../src/story/run/previewHooks';
import { fn, isMockFunction } from '../../src/story/testing/spy';
import rtlPreview from '../../src/ui/addons/rtl/preview';
import { flush, setupDom } from '../support/dom';

setupDom();
afterEach(() => {
  setProjectAnnotations({});
});

const log: string[] = [];
const meta = {
  title: 'Run/Box',
  args: { label: 'hi' },
  argTypes: { onToggle: { action: 'toggled' } },
  render: (args: Record<string, unknown>, { loaded }: StoryContext) =>
    `<button>${String(args['label'])}${String(loaded?.['suffix'] ?? '')}</button>`,
};

describe('run()', () => {
  test('runs the whole story in order and leaves it mounted until the next run', async () => {
    log.length = 0;
    const useLogged: Decorator = (Story) => {
      useEffect(() => {
        log.push('effect');
        return () => log.push('effect cleanup');
      }, []);
      const out: unknown = Story();
      return out;
    };
    const story = composeStory(
      {
        loaders: [
          () => {
            log.push('loader');
            return { suffix: '!' };
          },
        ],
        decorators: [useLogged],
        beforeEach: () => {
          log.push('beforeEach');
          return () => log.push('cleanup');
        },
        afterEach: () => {
          log.push('afterEach');
        },
        play: async ({ canvas, userEvent, step, args }: PlayContext) => {
          await step('click', async () => {
            await userEvent.click(canvas.getByRole('button', { name: 'hi!' }));
          });
          log.push(isMockFunction(args['onToggle']) ? 'play with a spy' : 'play');
        },
      },
      meta,
      { renderer: vanilla },
    );
    await story.run();
    expect(log).toEqual(['loader', 'beforeEach', 'effect', 'play with a spy', 'afterEach']);
    expect(document.body.textContent).toBe('hi!');

    const next = composeStory({ args: { label: 'next' } }, meta, { renderer: vanilla });
    await next.run();
    expect(log.slice(5)).toEqual(['effect cleanup', 'cleanup']);
    expect(document.body.textContent).toBe('next');
    expect(document.querySelectorAll('button')).toHaveLength(1);
  });

  test('takes parts of the context: args replace the story’s, canvasElement is where it renders', async () => {
    const host = document.createElement('section');
    let seen: unknown;
    const story = composeStory(
      {
        args: { other: 1 },
        play: ({ args, canvasElement }: PlayContext) => {
          seen = [args, canvasElement === host];
        },
      },
      meta,
      { renderer: vanilla },
    );
    await story.run({ args: { label: 'given' }, canvasElement: host });
    expect(host.textContent).toBe('given');
    expect(seen).toEqual([{ label: 'given' }, true]);
  });

  test('calls of the last run are forgotten, and a render without a canvas gets an element', async () => {
    const onSave = fn();
    const story = composeStory(
      {
        args: { onSave },
        play: ({ args }: PlayContext) => {
          onSave(Object.keys(args));
        },
      },
      meta,
      { renderer: vanilla },
    );
    await story.run();
    await story.run();
    expect(onSave.mock.calls).toHaveLength(1);
    const where = composeStory(
      { render: (_: unknown, { canvasElement }: StoryContext) => canvasElement.tagName },
      meta,
    );
    expect(where()).toBe('DIV');
  });

  test('a play that destructures mount renders by itself', async () => {
    const order: string[] = [];
    const play = async ({ mount, canvasElement }: PlayContext): Promise<void> => {
      order.push(`before: ${canvasElement.innerHTML}`);
      const canvas = await mount();
      order.push(canvas.getByRole('button').textContent);
    };
    await composeStory({ play }, meta, { renderer: vanilla }).run();
    expect(order).toEqual(['before: ', 'hi']);
    const never = composeStory({ play: ({ mount }: PlayContext) => void mount }, meta, {
      renderer: vanilla,
    });
    await expect(never.run()).rejects.toThrow('never called it');
  });

  test('rejects when play fails, naming the step', async () => {
    const story = composeStory(
      {
        play: ({ step }: PlayContext) =>
          step('submits', () => {
            throw new Error('nope');
          }),
      },
      meta,
      { renderer: vanilla },
    );
    await expect(story.run()).rejects.toThrow('play step "submits" failed: nope');
  });

  test('uses the renderer and the globals of setProjectAnnotations', async () => {
    const composed = setProjectAnnotations([rtlPreview, { parameters: { p: 1 } }], {
      renderer: react,
    });
    expect(composed.initialGlobals).toEqual({ addonRtl: 'ltr' });
    // `defaultRender` comes with the renderer
    const { Primary } = composeStories(ButtonStories);
    await Primary.run({ globals: { addonRtl: 'rtl' } });
    expect(document.querySelector('button')?.textContent).toContain('Button');
    expect(document.querySelector<HTMLElement>('body > div[dir]')?.dir).toBe('rtl');
    expect(Primary.globals).toEqual({ addonRtl: 'ltr' });
    // The next run unmounts React's root; let its scheduler finish while there is a DOM
    await composeStory({}, meta, { renderer: vanilla }).run();
    await flush();
  });

  test('says what is missing without a renderer', async () => {
    await expect(composeStory({}, meta).run()).rejects.toThrow('setProjectAnnotations(preview, {');
  });
});

test('load() gives the loaded data to later renders, and beforeEach is undone by the next one', async () => {
  log.length = 0;
  const story = composeStory(
    {
      loaders: [() => ({ suffix: '?' })],
      beforeEach: () => () => log.push('undone'),
      play: ({ loaded }: PlayContext) => {
        log.push(`play ${String(loaded?.['suffix'])}`);
      },
    },
    meta,
  );
  expect(story()).toBe('<button>hi</button>');
  await story.load();
  expect(story()).toBe('<button>hi?</button>');
  // Without canvasElement, play looks at the whole page
  await story.play?.();
  expect(log).toEqual(['play ?']);
  await story.load();
  expect(log).toEqual(['play ?', 'undone']);
});

test('run() of a CSF Factories story and of its tests', async () => {
  const seen: string[] = [];
  const preview = definePreview({ parameters: { layout: 'centered' } });
  const Plain = preview.meta(meta).story({
    play: ({ canvasElement, parameters }) => {
      seen.push(`${canvasElement.textContent} ${String(parameters['layout'])}`);
    },
  });
  await expect(Plain.run()).rejects.toThrow('renderer');
  setProjectAnnotations(preview, { renderer: vanilla });
  await Plain.run();
  const Tested = Plain.test('longer', { args: { label: 'longer' } }, ({ canvas }) => {
    seen.push(canvas.getByRole('button').textContent);
  });
  await Tested.run();
  await Plain.run({ args: { label: 'given' } });
  expect(seen).toEqual(['hi centered', 'longer centered', 'longer', 'given centered']);
});

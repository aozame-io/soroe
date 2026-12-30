/**
 * An addon changes the args of a story in an iframe (`storyFrame`, `updateFrameArgs`, `resetFrameArgs`).
 * The story shows them whenever the iframe loads: before the changes, between them, or after them all.
 *
 *   update({ label: 'A' }), load             → 'A'
 *   load, update({ label: 'A' })             → 'A'
 *   update({ box: { w: 2 } })                → the box is { w: 2 }, without the story's own `name`
 *   update({ label: 'A' }), reset(['label']) → the story's own label
 *
 * The expected answer is a plain table of the args, changed by hand at every step.
 */
import { afterAll, expect } from 'bun:test';

import { array, constantFrom, integer, oneof, record, subarray } from 'fast-check';

import type { ToPreview } from '../../../src/shared/channel/channel';
import type { Args, IndexEntry, RendererModule } from '../../../src/shared/types';
import { setupDom } from '../../support/dom';
import { oracle } from '../oracle';

setupDom('<div id="storybook-root"></div><div id="docs-root"></div><div id="error-display"></div>');
afterAll(() => {
  Reflect.deleteProperty(globalThis, 'frameElement');
});

const OWN: Args = { label: 'Hi', items: ['a', 'b'], box: { w: 1, name: 'x' } };
const NAMES = ['label', 'items', 'box', 'extra'];
const VALUES: unknown[] = ['A', '', ['c'], [], { w: 2 }, {}, null, undefined, 0];

type Step = { update: Args } | { reset: string[] | undefined };
const update = array(record({ name: constantFrom(...NAMES), value: constantFrom(...VALUES) }), {
  maxLength: 3,
}).map((pairs): Step => ({
  update: Object.fromEntries(pairs.map(({ name, value }) => [name, value])),
}));
const reset = oneof(constantFrom(undefined), subarray(NAMES)).map((names): Step => ({
  reset: names,
}));

function expectedAfter(steps: Step[]): Args {
  const table = new Map(Object.entries(OWN));
  steps.forEach((step) => {
    if ('update' in step) {
      Object.entries(step.update).forEach(([name, value]) => {
        if (value === undefined) table.delete(name);
        else table.set(name, value);
      });
      return;
    }
    (step.reset ?? NAMES).forEach((name) => {
      if (name in OWN) table.set(name, OWN[name]);
      else table.delete(name);
    });
  });
  return Object.fromEntries(table);
}

/** The story inside `frame`: `load` opens it, as each load of the iframe does. */
async function storyIn(frame: HTMLIFrameElement) {
  const { createController } = await import('../../../src/ui/preview/controller');
  const { withFrameArgs } = await import('../../../src/ui/preview/embedded/frameArgs');
  let seen: Args | undefined;
  const entry: IndexEntry = {
    id: 'a--one',
    title: 'A',
    name: 'One',
    exportName: 'One',
    importPath: './a.stories.ts',
    type: 'story',
    tags: [],
  };
  const renderer: RendererModule = {
    render: (story) => {
      story();
      return Promise.resolve();
    },
    unmount: () => undefined,
  };
  const One = {
    args: OWN,
    render: (args: Args) => {
      seen = structuredClone(args);
      return '';
    },
  };
  const controller = createController({
    index: { v: 5, entries: { [entry.id]: entry } },
    renderer,
    preview: {},
    globals: {},
    load: () => Promise.resolve({ default: { title: 'A' }, One }),
    post: () => undefined,
  });
  Object.defineProperty(globalThis, 'frameElement', { value: frame, configurable: true });
  return {
    load: () => controller.select('a--one', 'story', withFrameArgs({})),
    hear: async (msg: ToPreview): Promise<void> => {
      if (msg.type === 'updateArgs') await controller.updateArgs(msg.args);
      if (msg.type === 'resetArgs') await controller.resetArgs(msg.keys);
    },
    shown: () => seen,
  };
}

oracle({
  law: 'For every order of changes and loads, the story in the frame has the args it was given last',
  authority:
    'docs/addons/addons-api.md: "They can be called at any time, also before the iframe has loaded"',
  inputs: record({
    steps: array(oneof(update, reset), { maxLength: 6 }),
    loadAt: integer({ min: 0, max: 6 }),
  }),
  edges: [
    { steps: [], loadAt: 0 },
    { steps: [{ update: { box: { w: 2 } } }], loadAt: 1 },
    { steps: [{ update: { items: ['c'] } }], loadAt: 1 },
    { steps: [{ update: { label: undefined } }], loadAt: 1 },
    { steps: [{ update: { label: undefined } }, { reset: ['label'] }], loadAt: 2 },
    { steps: [{ update: { label: 'A', extra: 0 } }, { reset: undefined }], loadAt: 1 },
  ],
  check: async ({ steps, loadAt }) => {
    const { resetFrameArgs, updateFrameArgs } = await import('../../../src/previewApi');
    const frame = document.createElement('iframe');
    const story = await storyIn(frame);
    const sent: ToPreview[] = [];
    Object.defineProperty(frame, 'contentWindow', {
      value: { postMessage: (msg: ToPreview) => sent.push(msg) },
    });
    // oxlint-disable-next-line no-restricted-syntax -- one step after the other
    for (const [i, step] of steps.entries()) {
      // oxlint-disable-next-line no-await-in-loop -- as above
      if (i === loadAt) await story.load();
      if ('update' in step) updateFrameArgs(frame, step.update);
      else resetFrameArgs(frame, step.reset);
      const msg = sent.pop();
      // A story that is not there yet does not hear it: the controller has none to change
      // oxlint-disable-next-line no-await-in-loop -- as above
      if (msg !== undefined) await story.hear(msg);
    }
    if (loadAt >= steps.length) await story.load();
    expect(story.shown()).toEqual(expectedAfter(steps));
    // Loading again, as after a saved file, shows the same
    await story.load();
    expect(story.shown()).toEqual(expectedAfter(steps));
  },
});

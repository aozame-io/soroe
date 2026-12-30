/**
 * What you change in a catalog survives a shared link, a remount and a saved file. Checked on the
 * args and globals the story's render function receives.
 *
 *   open(linkOf({ label: '2026' }))     → the story gets the text '2026', not the number
 *   open(linkOf({ theme: { dense: true } })) → the story gets the theme's other keys too
 *   remount()                           → a list item that was removed stays removed
 *   open('?args=label:<b>')             → the story keeps its own label
 *
 * A URL holds only text, and only what differs from the story's own values. So the reader has to
 * find the type of each value again, and to lay the changes over the values that did not change.
 * The expected answer needs none of that: it is the state the user had on screen.
 *
 * Not covered: `-0`, NaN and the infinities, which the format cannot write; text it leaves out for
 * safety; dates; and the items of a list that is empty in the story and has no declared type,
 * because nothing says what they are.
 */
import { expect } from 'bun:test';

import {
  array,
  boolean,
  constantFrom,
  double,
  integer,
  oneof,
  record,
  string,
  type Arbitrary,
} from 'fast-check';

import type { ToManager } from '../../../src/shared/channel/channel';
import {
  argsDelta,
  argsLostInUrl,
  buildArgsParam,
  mergeArgs,
  parseArgsParam,
  urlGlobalsOver,
} from '../../../src/shared/csf/urlArgs';
import type {
  ArgTypes,
  Args,
  Globals,
  IndexEntry,
  RendererModule,
} from '../../../src/shared/types';
import { setupDom } from '../../support/dom';
import { oracle } from '../oracle';

setupDom('<div id="storybook-root"></div><div id="docs-root"></div><div id="error-display"></div>');

type Box = { w: number; name: string };
type StoryArgs = { label: string; count: number; on: boolean; items: string[]; box: Box };
type Edit = { own: StoryArgs; edited: StoryArgs; declared: boolean };

const SAFE = 'abcXYZ0123456789 _-éßж日本語カートー々、。「」！？（）한국어ไทย'.split('');
const safeText = string({
  unit: constantFrom(...SAFE),
  maxLength: 6,
});
const text = oneof(safeText, constantFrom('10', '1e5', 'true', 'null', '#f00', 'rgb(255, 0, 10)'));
const number = oneof(
  integer(),
  double({ noNaN: true, noDefaultInfinity: true }).filter((n) => !Object.is(n, -0)),
);
const args: Arbitrary<StoryArgs> = record({
  label: text,
  count: number,
  on: boolean(),
  items: array(text, { maxLength: 4 }),
  box: record({ w: number, name: text }),
});
const edits: Arbitrary<Edit> = record({ own: args, edited: args, declared: boolean() }).map(
  (e) => ({
    own: e.own,
    edited: e.edited,
    declared: e.declared || e.own.items.length === 0,
  }),
);

const OWN: StoryArgs = {
  label: 'Hi',
  count: 1,
  on: false,
  items: ['a', 'b'],
  box: { w: 1, name: 'x' },
};
const edge = (edited: Partial<StoryArgs>, declared = true): Edit => ({
  own: OWN,
  edited: { ...OWN, ...edited },
  declared,
});
const EDGES: Edit[] = [
  edge({}),
  edge({ label: '2026' }),
  edge({ label: '2026' }, false),
  edge({ label: '' }),
  edge({ label: 'カートに入れる' }),
  edge({ items: ['保存しますか？', '１２'] }, false),
  edge({ items: ['a'] }),
  edge({ items: [] }),
  edge({ items: ['a', '7'] }, false),
  edge({ count: 1e21 }),
  edge({ count: 1.5e-7 }),
  edge({ label: '1e 21' }),
  edge({ box: { w: 1, name: '5' } }),
];

const ARG_TYPES: ArgTypes = {
  label: { type: { name: 'string' } },
  count: { type: { name: 'number' } },
  on: { type: { name: 'boolean' } },
  items: { type: { name: 'array', value: { name: 'string' } } },
  box: { type: { name: 'object', value: { w: { name: 'number' }, name: { name: 'string' } } } },
};

/** The preview's controller, with a story that records what it receives. */
async function preview(own: Args, globals: Globals, argTypes: ArgTypes = {}) {
  // Reads the page when it is imported, so after setupDom()
  const { createController } = await import('../../../src/ui/preview/controller');
  const seen: { args: unknown; theme: unknown }[] = [];
  const errors: ToManager[] = [];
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
  const story = {
    args: own,
    argTypes,
    render: (received: Args, context: { globals: Globals }) => {
      seen.push(structuredClone({ args: received, theme: context.globals['theme'] as unknown }));
      return '';
    },
  };
  const controller = createController({
    index: { v: 5, entries: { [entry.id]: entry } },
    renderer,
    preview: {},
    globals,
    load: () => Promise.resolve({ default: { title: 'A' }, One: story }),
    post: (msg) => {
      if (msg.type === 'storyError') errors.push(msg);
    },
  });
  return {
    controller,
    /** What the story received since the last call. */
    received: () => {
      expect(errors).toEqual([]);
      return seen.splice(0).at(-1);
    },
  };
}

const asText = (_key: string, value: unknown): unknown =>
  typeof value === 'number' ? String(value) : value;

/** The value of a query parameter, as the page reads it from its address. */
const inAddress = (value: string): string | null => new URLSearchParams(`v=${value}`).get('v');

oracle({
  law: 'For every edit of the args, opening the link gives the story equal args',
  authority: 'docs/writing-stories/args.md: "a link reproduces what you see"',
  inputs: edits,
  edges: EDGES,
  check: async ({ own, edited, declared }) => {
    const { controller, received } = await preview(own, {}, declared ? ARG_TYPES : {});
    const urlArgs = parseArgsParam(inAddress(buildArgsParam(own, edited)));
    await controller.select('a--one', 'story', { urlArgs });
    expect(received()?.args).toEqual(edited);
  },
});

/** 渡せない文字（`<`・`/` など）も混ぜる */
const anyText = oneof(
  text,
  string({ unit: constantFrom('a', '1', ' ', '<', '/', ':', 'あ', '＜') }),
);
const anyArgs = record({ label: anyText, count: number, items: array(anyText, { maxLength: 3 }) });
const PLAIN = { label: 'Hi', count: 1, items: ['a'] };

oracle({
  law: 'For every edit of the args, the ones an address does not carry are named, and only those',
  authority:
    'docs/sharing/compare.md: the bar names the args that a catalog on another site may not show',
  inputs: record({ own: anyArgs, edited: anyArgs }),
  edges: [
    { own: PLAIN, edited: PLAIN },
    { own: PLAIN, edited: { ...PLAIN, label: '<b>' } },
    { own: PLAIN, edited: { ...PLAIN, items: ['a', 'b/c'] } },
    { own: { ...PLAIN, label: '<b>' }, edited: PLAIN },
  ],
  check: ({ own, edited }) => {
    const lost = argsLostInUrl(argsDelta(own, edited), false);
    const shown = mergeArgs(own, parseArgsParam(inAddress(buildArgsParam(own, edited))));
    // The address keeps every value as text: the preview gives it its type back (the first law)
    const differs = Object.entries(edited)
      .filter(
        ([key, value]) => JSON.stringify(shown[key], asText) !== JSON.stringify(value, asText),
      )
      .map(([key]) => key);
    expect(differs.toSorted()).toEqual(lost.toSorted());
    return Promise.resolve();
  },
});

const theme = record({
  mode: constantFrom('dark', 'light'),
  dense: boolean(),
  sizes: array(integer(), { maxLength: 3 }),
});
const DARK = { mode: 'dark', dense: false, sizes: [1, 2] };

oracle({
  law: 'For every edit of a global, opening the link gives the story equal globals',
  authority:
    'docs/configure/sidebar-and-urls.md: `globals=` holds the changed globals; Storybook lays them over the initial ones',
  inputs: record({ own: theme, edited: theme }),
  edges: [
    { own: DARK, edited: DARK },
    { own: DARK, edited: { ...DARK, dense: true } },
    { own: DARK, edited: { ...DARK, sizes: [1] } },
  ],
  check: async ({ own, edited }) => {
    const initial = { theme: own };
    const { controller, received } = await preview({}, initial);
    const link = parseArgsParam(inAddress(buildArgsParam(initial, { theme: edited })));
    await controller.select('a--one', 'story', {}, urlGlobalsOver(initial, link));
    expect(received()?.theme).toEqual(edited);
  },
});

oracle({
  law: 'For every edit of the args, a remount and a saved file give the story the args it had',
  authority: 'Storybook renders again with the args of its ArgsStore',
  inputs: edits,
  edges: EDGES,
  check: async ({ own, edited }) => {
    const { controller, received } = await preview(own, {});
    await controller.select('a--one', 'story');
    await controller.updateArgs(edited);
    expect(received()?.args).toEqual(edited);
    await controller.rerun();
    expect(received()?.args).toEqual(edited);
    // A saved file: the manager selects the story again and sends the edits by postMessage
    const sent = structuredClone(argsDelta(own, edited));
    await controller.select('a--one', 'story', { args: sent });
    expect(received()?.args).toEqual(edited);
  },
});

const UNSAFE =
  '<>"\'&;:/\\=%$`(){}[]|~^*?,@#.😀\n＜＞＂＇＆：；／＼｛℀\u202E\u200B\u2028'.match(/./gsu) ?? [];

oracle({
  law: 'For every text with an unsafe character, a link with it leaves the story its own arg',
  authority: 'docs/writing-stories/args.md: "For safety, only simple values are read back"',
  inputs: record({
    own: safeText,
    before: safeText,
    unsafe: constantFrom(...UNSAFE),
    after: constantFrom('', 'b', 'x y'),
  }),
  edges: [{ own: 'Hi', before: '', unsafe: '<', after: 'b' }],
  check: async ({ own, before, unsafe, after }) => {
    const { controller, received } = await preview({ label: own }, {});
    // The page decodes its address once, and the args once more
    const value = encodeURIComponent(encodeURIComponent(`${before}${unsafe}${after}`));
    const urlArgs = parseArgsParam(inAddress(`label:${value}`));
    await controller.select('a--one', 'story', { urlArgs });
    expect(received()?.args).toEqual({ label: own });
  },
});

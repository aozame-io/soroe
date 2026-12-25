/**
 * The canvas half: the story that a `*.screen.json` file stands for. `preset.ts` writes a story file
 * that calls {@link screen}. It draws the parts with the catalog's own JSX renderer, each as its story
 * says, and tells the panel what is there.
 */
import type { StoryContext } from '@soroe/soroe';
import {
  createElement,
  currentContext,
  emit,
  indexEntries,
  type LoadedStory,
  loadStory,
  on,
  onStoryCleanup,
  onStoryRendered,
  rerender,
} from '@soroe/soroe/preview-api';

import { codeOf } from './code';
import { type Editor, NODE, startEditing } from './edit';
import { readScreen } from './file';
import { layoutElement, layoutHolds } from './layouts';
import { partInfo } from './parts';
import { type Draft, type Drawn, EVENTS, type PaletteStory, PARAM_KEY } from './shared';
import { t, uiLanguage } from './texts';
import { find, type Props, type ScreenNode, walk } from './tree';

import css from './screen.module.css';

// The catalog's own renderer takes children as a prop, whichever it is
/* oxlint-disable react/no-children-prop */

/** The tag of the stories made of files, which are no parts for another screen. */
export const SCREEN_TAG = 'screen';

type Part = { story: LoadedStory; loaded: Props };
type Open = {
  title: string | undefined;
  saved: ScreenNode;
  /** By the id of the node. */
  parts: Map<string, Part>;
};

const open = new Map<string, Open>();
const drafts = new Map<string, Draft>();
let editor: Editor | undefined;

const storyOf = ({ part }: ScreenNode): string | undefined =>
  'story' in part ? part.story : undefined;

const rootOf = (key: string): ScreenNode | undefined =>
  drafts.get(key)?.root ?? open.get(key)?.saved;

/** The part made for the node, unless the node stands for another story by now. */
function partOf(key: string, node: ScreenNode): Part | undefined {
  const part = open.get(key)?.parts.get(node.id);
  return part?.story.id === storyOf(node) ? part : undefined;
}

function holds(key: string, node: ScreenNode): boolean {
  if ('layout' in node.part) return layoutHolds(node.part.layout);
  const part = partOf(key, node);
  return part !== undefined && partInfo(part.story).holds;
}

const onScreen = (key: string): ScreenNode[] => walk(rootOf(key) ?? readScreen({}).root);

function wrap(node: ScreenNode, inner: unknown): unknown {
  const props = { key: node.id, [NODE]: node.id, style: { display: 'contents' }, children: inner };
  return createElement('span', props);
}

const note = (text: string): unknown =>
  createElement('p', { className: css['note'], lang: uiLanguage(), children: text });

type DrawProps = { screenKey: string; node: ScreenNode; context: StoryContext };

/** A story as a component of its own, so that hooks in its decorators work. */
function DrawnStory({ screenKey, node, context }: DrawProps): unknown {
  const part = partOf(screenKey, node);
  if (part === undefined) return note(t('There is no story "{id}"', { id: storyOf(node) ?? '' }));
  const inside = holds(screenKey, node) ? childrenOf(screenKey, node, context) : undefined;
  const props = inside === undefined ? node.props : { ...node.props, children: inside };
  return part.story.render(props, context, part.loaded);
}

/** `undefined` leaves a story its own children. */
function childrenOf(key: string, node: ScreenNode, context: StoryContext): unknown {
  const drawn = node.children.map((child) => draw(key, child, context));
  if (drawn.length > 0) return drawn.length === 1 ? drawn[0] : drawn;
  const own: unknown = partOf(key, node)?.story.args['children'];
  if (drafts.get(key)?.editing !== true || own !== undefined) return undefined;
  return createElement('span', { className: css['empty'], children: t('Drop a component here') });
}

function draw(key: string, node: ScreenNode, context: StoryContext): unknown {
  if ('story' in node.part)
    return wrap(node, createElement(DrawnStory, { screenKey: key, node, context }));
  const { tag, style, text } = layoutElement(node.part.layout, node.props);
  const children = text ?? childrenOf(key, node, context);
  return wrap(node, createElement(tag, { ...(style && { style }), children }));
}

/** MSW as its addon puts it into the context, and the handlers in `parameters.msw`. */
type Msw = { use: (...handlers: unknown[]) => void };

const isMsw = (value: unknown): value is Msw =>
  typeof value === 'object' && value !== null && 'use' in value && typeof value.use === 'function';

function handlersOf({ parameters }: LoadedStory): unknown[] {
  const given: unknown = parameters['msw'];
  const list: unknown =
    typeof given === 'object' && given !== null && 'handlers' in given ? given.handlers : given;
  if (typeof list !== 'object' || list === null) return [];
  return Object.values(list).flat().filter(Boolean);
}

/** Loads the stories, runs their loaders and `beforeEach`, and puts their mocked requests in place. */
async function prepare(key: string, context: StoryContext): Promise<() => Promise<void>> {
  const shown = open.get(key);
  const cleanups: (() => Promise<void>)[] = [];
  const cleanup = async (): Promise<void> => {
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- undone one after another, the last first
    for (const undo of cleanups.toReversed()) await undo();
  };
  const loaded = await Promise.all(
    onScreen(key).map(async (node) => {
      const id = storyOf(node);
      if (id === undefined) return [];
      const story = await loadStory(id, node.id);
      const before = shown?.parts.get(node.id)?.story;
      // The same object while the file is the same, so that its component keeps its state
      const same = before?.id === id && before.module === story?.module;
      return story === undefined ? [] : [{ node, story: same ? before : story }];
    }),
  );
  const parts = loaded.flat();
  const msw: unknown = Reflect.get(context, 'msw');
  const handlers = parts.flatMap(({ story }) => handlersOf(story));
  if (isMsw(msw) && handlers.length > 0) msw.use(...handlers);
  const next = new Map<string, Part>();
  try {
    // oxlint-disable-next-line no-restricted-syntax -- `beforeEach` hooks run one after another, as for a story
    for (const { node, story } of parts) {
      // oxlint-disable-next-line no-await-in-loop -- as above
      const done = await story.prepare(context);
      cleanups.push(done.cleanup);
      next.set(node.id, { story, loaded: done.loaded });
    }
  } catch (error) {
    await cleanup();
    throw error;
  }
  if (shown !== undefined) shown.parts = next;
  return cleanup;
}

const palette = (): PaletteStory[] =>
  indexEntries()
    .filter(
      ({ type, subtype, tags }) =>
        type === 'story' &&
        subtype !== 'test' &&
        tags.includes('dev') &&
        !tags.includes(SCREEN_TAG),
    )
    .map(({ id, title, name }) => ({ id, title, name }));

function tellPanel(key: string): void {
  const shown = open.get(key);
  const root = rootOf(key);
  if (shown === undefined || root === undefined) return;
  const stories = Object.fromEntries(
    [...shown.parts.values()].map(({ story }) => [story.id, story]),
  );
  const drawn: Drawn = {
    key,
    title: shown.title,
    saved: shown.saved,
    root,
    parts: Object.fromEntries(Object.entries(stories).map(([id, s]) => [id, partInfo(s)])),
    palette: palette(),
    code: codeOf(root, stories),
    editing: drafts.get(key)?.editing === true,
  };
  // As text: a deep tree would be cut on its way to the panel
  emit(EVENTS.DRAWN, JSON.stringify(drawn));
}

const keyOf = (context: StoryContext | undefined): string | undefined => {
  const own: unknown = context?.parameters[PARAM_KEY];
  const key: unknown =
    typeof own === 'object' && own !== null ? Reflect.get(own, 'key') : undefined;
  return typeof key === 'string' && open.has(key) ? key : undefined;
};

function edit(key: string): void {
  const draft = drafts.get(key);
  if (draft?.editing !== true) {
    editor?.stop();
    editor = undefined;
    return;
  }
  const node = (id: string): ScreenNode | undefined => find(rootOf(key) ?? draft.root, id);
  editor ??= startEditing({
    root: () => rootOf(key) ?? draft.root,
    holds: (id) => {
      const at = node(id);
      return at !== undefined && holds(key, at);
    },
    onSelect: (id) => {
      emit(EVENTS.SELECT, id);
    },
    onDrop: (drop) => {
      emit(EVENTS.DROP, drop);
    },
  });
  editor.select(draft.selected);
}

on(EVENTS.DRAFT, (text: string) => {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 自分のパネル側（manager.ts）が送った JSON
  const draft = JSON.parse(text) as Draft;
  const { key } = draft;
  const before = drafts.get(key);
  const same =
    before?.editing === draft.editing && JSON.stringify(before.root) === JSON.stringify(draft.root);
  drafts.set(key, draft);
  if (keyOf(currentContext()) !== key) return;
  if (same) edit(key);
  else rerender();
});
on(EVENTS.ASK, () => {
  const key = keyOf(currentContext());
  if (key !== undefined) tellPanel(key);
});
onStoryRendered((context) => {
  const key = keyOf(context);
  if (key === undefined) return;
  edit(key);
  tellPanel(key);
  const known = new Set(indexEntries().map(({ id }) => id));
  const missing = onScreen(key).some(
    (node) => known.has(storyOf(node) ?? '') && partOf(key, node) === undefined,
  );
  // A part was added while the screen was still in its first render
  if (missing) setTimeout(rerender, 100);
});
onStoryCleanup(() => {
  editor?.stop();
  editor = undefined;
});

/** The annotations of the story of a file. `key` tells the dev server which file it is. */
export function screen(file: unknown, key: string) {
  const { title, root } = readScreen(file);
  open.set(key, { title, saved: root, parts: open.get(key)?.parts ?? new Map<string, Part>() });
  return {
    parameters: { layout: 'fullscreen', [PARAM_KEY]: { key }, controls: { disable: true } },
    beforeEach: (context: StoryContext) => prepare(key, context),
    render: (_args: unknown, context: StoryContext) => draw(key, rootOf(key) ?? root, context),
  };
}

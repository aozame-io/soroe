/**
 * Makes the CSF stories of a compiled `*.stories.svelte` file (see compile.ts). As in Storybook 11
 * (`create-runtime-stories.ts` and `sync-story-args.ts` of `@storybook/svelte`, MIT, see
 * THIRD_PARTY_NOTICES.md), the file's component is mounted once out of sight so that every
 * `<Story>` hands over its props, and each story then mounts the component again with only that
 * `<Story>` showing.
 */
import { mount, unmount, type Component, type Snippet } from 'svelte';

import { UPDATE_STORY_ARGS } from '../../coreEvents';
import { emit } from '../../previewApi';
import { isTagged, unwrapFactory } from '../../shared/csf/factoryTags';
import { deepEqual } from '../../shared/csf/urlArgs';
import { isPlainObject, isRecord } from '../../shared/guards';
import type { Args, PlayFunction, StoryContext } from '../../shared/types';
import type { MetaFactory, StoryFactory, StoryInput } from '../run/csfFactories';
import { mountDestructured } from '../run/mountUtils';
import { STORY_CONTEXT, type Collecting, type Sources } from './context';
import { SVELTE_CSF_TAG } from './names';
import StoryRenderer from './StoryRenderer.svelte';

/** What the bundler read from the source of a `<Story>`. */
export type StaticStory = {
  name?: string | undefined;
  tags: string[];
  /** The export name of the story it extends. */
  parent?: string | undefined;
  description?: string | undefined;
  rawCode: string;
};

type Meta = Record<string, unknown> & { render?: Snippet<[Args, StoryContext]> };
type Props = Record<string, unknown>;

const isFactory = (v: unknown): v is MetaFactory<unknown, Args> => isTagged(v, 'Meta');
const isPlay = (v: unknown): v is PlayFunction => typeof v === 'function';

/** `parameters` with `docs.description[key]`, unless the file sets one itself. */
function withDescription(
  parameters: unknown,
  key: 'component' | 'story',
  text: string | undefined,
): Record<string, unknown> {
  const all = isRecord(parameters) ? parameters : {};
  if (text === undefined) return all;
  const docs = isRecord(all['docs']) ? all['docs'] : {};
  const description = isRecord(docs['description']) ? docs['description'] : {};
  return { ...all, docs: { ...docs, description: { [key]: text, ...description } } };
}

function collect(Stories: Component): Map<string, Props> {
  const found = new Map<string, Props>();
  const context: Collecting = {
    collect: (exportName, props) => {
      found.set(exportName, props);
    },
  };
  const instance = mount(Stories, {
    target: document.createElement('div'),
    context: new Map([[STORY_CONTEXT, context]]),
  });
  void unmount(instance);
  return found;
}

/** A copy without Svelte's state proxies, which change later and cannot be posted. */
function snapshot(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(snapshot);
  if (!isPlainObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, snapshot(v)]));
}

/** The update crosses `postMessage`: functions (callbacks, snippets) cannot. */
function isCloneable(value: unknown): boolean {
  try {
    structuredClone(value);
    return true;
  } catch {
    return false;
  }
}

/** An arg as the file first set it, and the `<Story>` it comes from. */
type ArgSource = { exportName: string; value: unknown };

/** Args the stories' state changed, by story id: they stay when the story is mounted again. */
const sent = new Map<string, Map<string, unknown>>();

/** Sends the args that changed with the file's state to the Controls, which update the story. */
function syncArgs(
  sources: ReadonlyMap<string, ArgSource>,
  exportName: string,
  args: unknown,
  context: StoryContext,
): void {
  // Read first: the effect that calls this runs again when what it reads changes.
  const current = Object.entries(isRecord(args) ? args : {}).map(
    ([k, v]) => [k, snapshot(v)] as const,
  );
  // A docs page shows several stories, and the Controls of the manager belong to the selected one.
  if (context.viewMode === 'docs') return;
  const known = sent.get(context.id) ?? new Map<string, unknown>();
  sent.set(context.id, known);
  const changed = current.filter(([key, value]) => {
    const source = sources.get(key);
    return (
      source?.exportName === exportName &&
      !deepEqual(known.has(key) ? known.get(key) : source.value, value) &&
      isCloneable(value)
    );
  });
  changed.forEach(([key, value]) => {
    known.set(key, value);
  });
  if (changed.length > 0)
    emit(UPDATE_STORY_ARGS, { storyId: context.id, updatedArgs: Object.fromEntries(changed) });
}

/** The story, then the one it extends, and so on (cycles are refused when the file is compiled). */
function chainOf(exportName: string, statics: Readonly<Record<string, StaticStory>>): string[] {
  const parent = statics[exportName]?.parent;
  return [exportName, ...(parent === undefined ? [] : chainOf(parent, statics))];
}

type File = {
  Stories: Component;
  props: ReadonlyMap<string, Props>;
  statics: Readonly<Record<string, StaticStory>>;
  metaRender: Meta['render'];
};

function toStory(exportName: string, info: StaticStory, file: File): StoryInput<Args> {
  const { Stories, props, statics, metaRender } = file;
  const { asChild: _asChild, content: _content, play: _play, ...own } = props.get(exportName) ?? {};
  const chain = chainOf(exportName, statics).map((name) => ({
    name,
    props: props.get(name) ?? {},
  }));
  const player = chain.find((c) => isPlay(c.props['play']));
  const sources: Sources = {
    content: chain.find((c) => c.props['content'] === true)?.name ?? exportName,
    asChild: chain.find((c) => c.props['asChild'] !== undefined)?.props['asChild'] === true,
    play: player?.name,
  };
  const args = new Map<string, ArgSource>();
  chain.toReversed().forEach(({ name, props: p }) => {
    Object.entries(isRecord(p['args']) ? p['args'] : {}).forEach(([key, value]) => {
      args.set(key, { exportName: name, value: snapshot(value) });
    });
  });
  // `play` as declared by the component on screen: it may read and write that component's state.
  const mounted = new WeakMap<HTMLElement, PlayFunction>();
  const story: StoryInput<Args> = {
    ...own,
    args: isRecord(own['args']) ? own['args'] : {},
    ...(info.name === undefined ? {} : { name: info.name }),
    tags: [...info.tags, SVELTE_CSF_TAG],
    parameters: {
      ...withDescription(own['parameters'], 'story', info.description),
      __svelteCsf: { rawCode: info.rawCode },
    },
    render: (current, storyContext) => ({
      Component: StoryRenderer,
      props: {
        Stories,
        ...sources,
        args: current,
        storyContext,
        metaRender,
        onPlay: (canvas: HTMLElement, play: PlayFunction) => mounted.set(canvas, play),
        onArgs: (name: string, value: unknown, context: StoryContext) => {
          syncArgs(args, name, value, context);
        },
      },
    }),
  };
  const play = player?.props['play'];
  if (!isPlay(play)) return story;
  // (one that takes `mount` runs before the story is on screen, and is recognized by its text)
  return {
    ...story,
    play: mountDestructured(play)
      ? play
      : (context) => (mounted.get(context.canvasElement) ?? play)(context),
  };
}

/**
 * Called at the end of the compiled file, with its component and the object given to `defineMeta`,
 * or what `preview.meta()` returned.
 */
export function createRuntimeStories(
  Stories: Component,
  meta: Meta | MetaFactory<unknown, Args>,
  statics: Readonly<Record<string, StaticStory>>,
  description?: string,
): Record<string, unknown> {
  const factory = isFactory(meta) ? meta : undefined;
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Svelte のファイルの meta。render はスニペット
  const annotations = unwrapFactory(meta) as Meta;
  if (description !== undefined)
    annotations['parameters'] = withDescription(
      annotations['parameters'],
      'component',
      description,
    );
  const file: File = {
    Stories,
    props: collect(Stories),
    statics,
    metaRender: annotations.render,
  };
  const stories = Object.entries(statics).map(
    ([exportName, info]) => [exportName, toStory(exportName, info, file)] as const,
  );
  if (factory === undefined) return Object.fromEntries(stories);
  const inputs = new Map(stories);
  const made = new Map<string, StoryFactory>();
  // The extended story first, wherever it is in the file
  const make = (exportName: string): StoryFactory => {
    const known = made.get(exportName);
    if (known !== undefined) return known;
    const parent = statics[exportName]?.parent;
    const input = inputs.get(exportName) ?? {};
    const story = parent === undefined ? factory.story(input) : make(parent).extend(input);
    made.set(exportName, story);
    return story;
  };
  return Object.fromEntries(stories.map(([exportName]) => [exportName, make(exportName)]));
}

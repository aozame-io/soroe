/**
 * CSF modules are user code loaded at run time. Their shape is read through these
 * guards instead of being trusted with `as`, so a malformed story degrades to
 * "missing field" rather than a crash deep inside rendering.
 */
import { unwrapFactory } from './factoryTags';
import { isRecord, stringArray, stringOr } from './guards';
import type {
  ArgTypes,
  Args,
  AfterEach,
  BeforeAll,
  BeforeEach,
  Decorator,
  Globals,
  LoaderFunction,
  Parameters,
  PlayFunction,
  StoryFn,
} from './types';

type StoryFilter = string[] | RegExp | undefined;

/** Everything the composer reads from preview / meta / story annotations. */
export type NormalizedAnnotations = {
  title?: string | undefined;
  id?: string | undefined;
  name?: string | undefined;
  component?: unknown;
  args: Args;
  globals: Globals;
  argTypes: ArgTypes;
  parameters: Parameters;
  decorators: Decorator[];
  loaders: LoaderFunction[];
  beforeEach: BeforeEach[];
  afterEach: AfterEach[];
  /** Preview only (Storybook's `beforeAll`). */
  beforeAll: BeforeAll[];
  render?: StoryFn | undefined;
  play?: PlayFunction | undefined;
  tags: string[];
  includeStories?: StoryFilter | undefined;
  excludeStories?: StoryFilter | undefined;
};

function isStoryFn(v: unknown): v is StoryFn {
  return typeof v === 'function';
}

function isPlay(v: unknown): v is PlayFunction {
  return typeof v === 'function';
}

function isDecorators(v: unknown): v is Decorator[] {
  return Array.isArray(v) && v.every((d) => typeof d === 'function');
}

function isLoaders(v: unknown): v is LoaderFunction[] {
  return Array.isArray(v) && v.every((d) => typeof d === 'function');
}

/** `beforeEach` / `afterEach`: one function or a list of them. */
function toHooks<T extends BeforeEach | AfterEach | BeforeAll>(v: unknown): T[] {
  const list: unknown[] = Array.isArray(v) ? v : [v];
  return list.filter((f): f is T => typeof f === 'function');
}

function isArgTypes(v: unknown): v is ArgTypes {
  return isRecord(v) && Object.values(v).every((at) => isRecord(at));
}

function toFilter(v: unknown): StoryFilter {
  return v instanceof RegExp ? v : stringArray(v);
}

/** Read annotations from a meta / preview / story object (or a CSF2 story function, or a CSF Factory object). */
export function readAnnotations(value: unknown): NormalizedAnnotations {
  const raw = unwrapFactory(value);
  const fnStory = typeof raw === 'function';
  const src: Record<string, unknown> =
    typeof raw === 'function' || isRecord(raw) ? Object.fromEntries(Object.entries(raw)) : {};
  return {
    title: stringOr(src['title']),
    id: stringOr(src['id']),
    name:
      stringOr(src['name']) === undefined || fnStory
        ? stringOr(src['storyName'])
        : stringOr(src['name']),
    component: src['component'],
    args: isRecord(src['args']) ? src['args'] : {},
    globals: isRecord(src['globals']) ? src['globals'] : {},
    argTypes: isArgTypes(src['argTypes']) ? src['argTypes'] : {},
    parameters: isRecord(src['parameters']) ? src['parameters'] : {},
    decorators: isDecorators(src['decorators']) ? src['decorators'] : [],
    loaders: isLoaders(src['loaders']) ? src['loaders'] : [],
    beforeEach: toHooks<BeforeEach>(src['beforeEach']),
    afterEach: toHooks<AfterEach>(src['afterEach']),
    beforeAll: toHooks<BeforeAll>(src['beforeAll']),
    render: fnStory && isStoryFn(raw) ? raw : isStoryFn(src['render']) ? src['render'] : undefined,
    play: isPlay(src['play']) ? src['play'] : undefined,
    tags: stringArray(src['tags']) ?? [],
    includeStories: toFilter(src['includeStories']),
    excludeStories: toFilter(src['excludeStories']),
  };
}

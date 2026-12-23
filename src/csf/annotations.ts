import { isRecord, stringArray, stringOr } from '../guards';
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
} from '../types';
/**
 * CSF modules are user code loaded at run time. Their shape is read through these
 * guards instead of being trusted with `as`, so a malformed story degrades to
 * "missing field" rather than a crash deep inside rendering.
 */
import { unwrapFactory } from './factoryTags';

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

/**
 * `decorators`, `loaders`, `beforeEach` and `afterEach`: one function or a list of them, as in
 * Storybook (`normalizeArrays`).
 */
function toHooks<T extends BeforeEach | AfterEach | BeforeAll | Decorator | LoaderFunction>(
  v: unknown,
): T[] {
  const list: unknown[] = Array.isArray(v) ? v : [v];
  return list.filter((f): f is T => typeof f === 'function');
}

/**
 * The argTypes as written, without what cannot be one: an entry that is not an object, and
 * `options` that is not a list. One bad entry does not take the others away.
 */
function toArgTypes(v: unknown): ArgTypes {
  if (!isRecord(v)) return {};
  return Object.fromEntries(
    Object.entries(v).flatMap(([key, at]): [string, ArgTypes[string]][] => {
      if (!isRecord(at)) return [];
      if (at['options'] === undefined || Array.isArray(at['options'])) return [[key, at]];
      const { options: _dropped, ...rest } = at;
      return [[key, rest]];
    }),
  );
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
    argTypes: toArgTypes(src['argTypes']),
    parameters: isRecord(src['parameters']) ? src['parameters'] : {},
    decorators: toHooks<Decorator>(src['decorators']),
    loaders: toHooks<LoaderFunction>(src['loaders']),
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

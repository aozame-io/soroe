/**
 * Story composition: merges preview -> meta -> story annotations into a
 * ready-to-render story. Runs in the browser (preview iframe) and in Bun
 * (portable stories for unit tests), so it must stay DOM-free.
 */
import { isExportStory, sanitize, storyNameFromExport, toId } from './csf';
import type {
  Annotations,
  ArgType,
  ArgTypes,
  Args,
  ControlConfig,
  Decorator,
  Globals,
  LoaderFunction,
  Meta,
  Parameters,
  PlayFunction,
  Preview,
  RenderResult,
  StoryAnnotations,
  StoryContext,
  StoryFn,
} from './types';

export type CsfModule = {
  default?: Meta<any>;
  [exportName: string]: unknown;
}

export type PreparedStory = {
  id: string;
  name: string;
  title: string;
  exportName: string;
  component?: unknown;
  initialArgs: Args;
  argTypes: ArgTypes;
  parameters: Parameters;
  tags: string[];
  /** Renders the story with all decorators applied. */
  unboundStoryFn: (context: StoryContext) => RenderResult;
  loaders: LoaderFunction[];
  play?: PlayFunction;
}

export function normalizeStory(exportName: string, raw: unknown): StoryAnnotations {
  if (typeof raw === 'function') {
    const fn = raw as StoryFn & StoryAnnotations & { storyName?: string };
    return {
      name: (fn.storyName ?? fn.name === exportName) ? (fn.storyName ?? undefined) : undefined,
      args: fn.args,
      argTypes: fn.argTypes,
      parameters: fn.parameters,
      decorators: fn.decorators,
      loaders: fn.loaders,
      play: fn.play,
      tags: fn.tags,
      render: fn,
    };
  }
  const obj = (raw ?? {}) as StoryAnnotations & { storyName?: string };
  return { ...obj, name: obj.name ?? obj.storyName };
}

export function isPlainObject(v: unknown): v is Record<string, any> {
  if (v === null || typeof v !== 'object') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

export function deepMerge<T extends Record<string, any>>(...objs: (T | undefined)[]): T {
  const out: Record<string, any> = {};
  for (const o of objs) {
    if (!o) continue;
    for (const [k, v] of Object.entries(o)) {
      out[k] = isPlainObject(v) && isPlainObject(out[k]) ? deepMerge(out[k], v) : v;
    }
  }
  return out as T;
}

const COLOR_RE = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\(.*\)|hsla?\(.*\))$/i;

/** Infer arg types from initial arg values (we have no docgen, values are the source of truth). */
export function inferArgTypes(args: Args): ArgTypes {
  const out: ArgTypes = {};
  for (const [key, value] of Object.entries(args)) {
    out[key] = { name: key, type: typeName(value) };
  }
  return out;
}

function typeName(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (v instanceof Date) return 'date';
  return typeof v;
}

/** Fill `control` for every arg type that doesn't specify one. */
export function inferControls(argTypes: ArgTypes, args: Args, actionRegex?: RegExp): ArgTypes {
  const out: ArgTypes = {};
  for (const [key, at] of Object.entries(argTypes)) {
    const next: ArgType = { ...at, name: at.name ?? key };
    const value = args[key];
    if (
      next.action === undefined &&
      (typeof value === 'function' || (value === undefined && actionRegex?.test(key)))
    ) {
      next.action = key;
    }
    if (next.control === undefined) {
      next.control = inferControl(next, value);
    } else if (typeof next.control === 'string') {
      next.control = { type: next.control };
    }
    if (!next.type || next.type === 'undefined') {
      const ctl = next.control && typeof next.control === 'object' ? next.control.type : undefined;
      next.type = next.options
        ? 'enum'
        : value === undefined
          ? (CONTROL_TYPES[ctl ?? ''] ?? 'unknown')
          : typeName(value);
    }
    out[key] = next;
  }
  return out;
}

const CONTROL_TYPES: Record<string, string> = {
  boolean: 'boolean',
  number: 'number',
  range: 'number',
  text: 'string',
  color: 'string',
  date: 'date',
  object: 'object',
};

function inferControl(at: ArgType, value: unknown): ControlConfig | false {
  if (at.options) return { type: at.options.length <= 4 ? 'inline-radio' : 'select' };
  if (at.action) return false;
  switch (typeName(value)) {
    case 'boolean': {
      return { type: 'boolean' };
    }
    case 'number': {
      return { type: 'number' };
    }
    case 'string': {
      return { type: COLOR_RE.test(value as string) ? 'color' : 'text' };
    }
    case 'date': {
      return { type: 'date' };
    }
    case 'function': {
      return false;
    }
    case 'undefined': {
      return { type: 'text' };
    }
    default: {
      return { type: 'object' };
    }
  }
}

/**
 * Wrap a story with decorators (first decorator = innermost).
 * The `Story` function handed to each decorator is created once per prepared
 * story, so component-based renderers (React `<Story />`) keep a stable
 * component identity and don't remount the story on every arg change.
 */
export function decorateStory(
  storyFn: StoryFn,
  decorators: Decorator[],
): (context: StoryContext) => RenderResult {
  let inner: (context: StoryContext) => RenderResult = (context) => storyFn(context.args, context);
  for (const decorator of decorators) {
    const next = inner;
    const ref: { current?: StoryContext } = {};
    const Story = (update?: { args?: Args } & Record<string, unknown>) => {
      const ctx = ref.current!;
      const merged =
        update && typeof update === 'object' && Object.keys(update).length > 0
          ? ({ ...ctx, ...update, args: { ...ctx.args, ...update.args } } as StoryContext)
          : ctx;
      return next(merged);
    };
    inner = (context) => {
      ref.current = context;
      return decorator(Story, context);
    };
  }
  return inner;
}

export type PrepareOptions = {
  defaultRender?: (component: unknown, args: Args) => RenderResult;
}

export function prepareStory(
  exportName: string,
  rawStory: unknown,
  meta: Meta<any>,
  preview: Preview = {},
  title = meta.title ?? 'Untitled',
  options: PrepareOptions = {},
): PreparedStory {
  const story = normalizeStory(exportName, rawStory);
  const layers: Annotations[] = [preview, meta as Annotations, story];

  const initialArgs: Args = Object.assign({}, ...layers.map((l) => l.args ?? {}));
  const parameters: Parameters = deepMerge(...layers.map((l) => l.parameters));
  const explicitArgTypes: ArgTypes = deepMerge(
    ...layers.map((l) => l.argTypes as Record<string, any>),
  );
  // Values defined in argTypes but missing from args are still controllable.
  const argTypes = inferControls(
    deepMerge(inferArgTypes(initialArgs), explicitArgTypes),
    initialArgs,
    toRegex(parameters.actions?.argTypesRegex),
  );

  const decorators = [
    ...(story.decorators ?? []),
    ...(meta.decorators ?? []),
    ...(preview.decorators ?? []),
  ] as Decorator[];
  const {component} = meta;
  const render: StoryFn =
    (story.render as StoryFn) ??
    (meta.render as StoryFn) ??
    (preview.render as StoryFn) ??
    ((args: Args) => {
      if (!options.defaultRender)
        throw new Error(
          `Story "${exportName}" has no render function and no default renderer is available.`,
        );
      if (!component)
        throw new Error(
          `Story "${exportName}" has no render function and meta has no \`component\`.`,
        );
      return options.defaultRender(component, args);
    });

  const tags = [...new Set([...(preview.tags ?? []), ...(meta.tags ?? []), ...(story.tags ?? [])])];

  return {
    id: toId(meta.id ?? title, storyNameFromExport(exportName)),
    name: story.name ?? storyNameFromExport(exportName),
    title,
    exportName,
    component,
    initialArgs,
    argTypes,
    parameters,
    tags,
    unboundStoryFn: decorateStory(render, decorators),
    loaders: [
      ...(preview.loaders ?? []),
      ...(meta.loaders ?? []),
      ...(story.loaders ?? []),
    ] as LoaderFunction[],
    play: story.play,
  };
}

function toRegex(v: unknown): RegExp | undefined {
  if (v instanceof RegExp) return v;
  if (typeof v === 'string') return new RegExp(v);
  return undefined;
}

/** All stories of a CSF module in export order. */
export function storiesOf(mod: CsfModule): string[] {
  const meta = mod.default ?? {};
  return Object.keys(mod).filter((k) => isExportStory(k, meta));
}

export function docsId(meta: Meta<any>, title: string): string {
  return `${sanitize(meta.id ?? title)}--docs`;
}

export function createContext(
  prepared: PreparedStory,
  args: Args,
  globals: Globals,
  canvasElement: HTMLElement,
  viewMode: 'story' | 'docs' = 'story',
): StoryContext {
  return {
    id: prepared.id,
    name: prepared.name,
    title: prepared.title,
    args,
    argTypes: prepared.argTypes,
    globals,
    parameters: prepared.parameters,
    viewMode,
    canvasElement,
  };
}

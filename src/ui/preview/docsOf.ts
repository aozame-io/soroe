/**
 * Storybook's `useOf` and docs context on a docs page: the CSF files and stories in the shape
 * Storybook's doc blocks read (`resolvedOf.csfFile.stories`, `preparedMeta.parameters`, ...), so
 * a project's own React doc blocks work as they do on a Storybook docs page.
 */
import { GLOBALS_UPDATED, SET_GLOBALS } from '../../coreEvents';
import { readAnnotations } from '../../shared/csf/annotations';
import { combineTags, DEFAULT_TAGS } from '../../shared/csf/csf';
import { csfMeta } from '../../shared/csf/factoryTags';
import { isRecord } from '../../shared/guards';
import type { Globals, IndexEntry, RendererModule } from '../../shared/types';
import { prepareStory, type CsfModule, type PreparedStory } from '../../story/run/compose';
import { emit, off, on } from '../../story/run/hub';
import { rendererOptions } from '../../story/run/rendererOptions';
import type { Resolved } from '../mdx/scope';

type OfFile = { importPath: string; mod: CsfModule; title: string; stories: IndexEntry[] };

type OfOptions = {
  files: OfFile[];
  preview: unknown;
  renderer: RendererModule;
  globals: Globals;
  resolve: (of: unknown) => Resolved | undefined;
};

type StoryOf = PreparedStory & {
  moduleExport: unknown;
  componentId: string;
  kind: string;
  story: string;
  storyName: string;
};

type CsfFileOf = {
  meta: Record<string, unknown>;
  stories: Record<string, StoryOf>;
  moduleExports: CsfModule;
};

type ResolvedOf =
  | { type: 'story'; story: StoryOf }
  | { type: 'meta'; csfFile: CsfFileOf; preparedMeta: PreparedStory & { id: string } }
  | { type: 'component'; component: unknown; projectAnnotations: Record<string, unknown> };

const componentIdOf = (storyId: string): string => storyId.split('--')[0] ?? storyId;
const fileName = (file: OfFile): { fileName: string } => ({ fileName: file.importPath });
const subscribe = (event: string, listener: (...args: never[]) => void): void => {
  on(event, listener);
};

function rawMeta(file: OfFile): Record<string, unknown> {
  const meta = csfMeta(file.mod);
  return isRecord(meta) ? meta : {};
}

/** The project annotations Storybook hands its blocks (`context.projectAnnotations`). */
function projectAnnotations(preview: unknown): Record<string, unknown> {
  const raw = isRecord(preview) ? preview : {};
  const read = readAnnotations(preview);
  return { ...raw, parameters: read.parameters, tags: read.tags, argTypes: read.argTypes };
}

export function createUseOf(
  o: OfOptions,
): (of: unknown, validTypes?: readonly string[]) => unknown {
  const options = rendererOptions(o.renderer);
  const files = new Map<string, CsfFileOf>();
  const metas = new Map<string, PreparedStory & { id: string }>();
  const fileOf = (importPath: string): OfFile | undefined =>
    o.files.find((f) => f.importPath === importPath);

  const storyOf = (file: OfFile, e: IndexEntry): StoryOf => {
    const prepared = prepareStory(
      e.exportName,
      file.mod[e.exportName],
      csfMeta(file.mod),
      o.preview,
      file.title,
      { ...options, ...fileName(file) },
    );
    return {
      ...prepared,
      id: e.id,
      tags: e.tags,
      moduleExport: file.mod[e.exportName],
      componentId: componentIdOf(e.id),
      kind: file.title,
      story: prepared.name,
      storyName: prepared.name,
    };
  };

  function csfFileOf(file: OfFile): CsfFileOf {
    const known = files.get(file.importPath);
    if (known !== undefined) return known;
    const meta = rawMeta(file);
    const id = componentIdOf(file.stories[0]?.id ?? file.title);
    const made: CsfFileOf = {
      meta: {
        ...meta,
        id,
        title: file.title,
        parameters: {
          ...fileName(file),
          ...(isRecord(meta['parameters']) ? meta['parameters'] : {}),
        },
      },
      stories: Object.fromEntries(file.stories.map((e) => [e.id, storyOf(file, e)])),
      moduleExports: file.mod,
    };
    files.set(file.importPath, made);
    return made;
  }

  /** The meta with the project's annotations applied, as Storybook's `prepareMeta`. */
  function preparedMetaOf(file: OfFile): PreparedStory & { id: string } {
    const known = metas.get(file.importPath);
    if (known !== undefined) return known;
    const made = prepareStory('__meta', {}, csfMeta(file.mod), o.preview, file.title, {
      ...options,
      ...fileName(file),
    });
    const id = componentIdOf(file.stories[0]?.id ?? file.title);
    const out = {
      ...made,
      id,
      tags: combineTags(...DEFAULT_TAGS, ...made.tags),
    };
    metas.set(file.importPath, out);
    return out;
  }

  const metaOf = (r: Resolved | undefined): ResolvedOf | undefined => {
    const file = r?.kind === 'csf' ? fileOf(r.importPath) : undefined;
    return file === undefined
      ? undefined
      : { type: 'meta', csfFile: csfFileOf(file), preparedMeta: preparedMetaOf(file) };
  };

  const storyOfEntry = (e: IndexEntry | undefined): ResolvedOf | undefined => {
    const file = e === undefined ? undefined : fileOf(e.importPath);
    return file === undefined || e === undefined
      ? undefined
      : { type: 'story', story: csfFileOf(file).stories[e.id] ?? storyOf(file, e) };
  };

  function resolveOf(of: unknown): ResolvedOf | undefined {
    const attached = o.resolve(undefined);
    if (of === 'meta') return metaOf(attached);
    if (of === 'story')
      return storyOfEntry(attached?.kind === 'csf' ? attached.stories[0] : attached?.entry);
    if (of === 'component') {
      const meta = metaOf(attached);
      return meta?.type === 'meta'
        ? {
            type: 'component',
            component: meta.preparedMeta.component,
            projectAnnotations: projectAnnotations(o.preview),
          }
        : undefined;
    }
    const r = o.resolve(of);
    return r?.kind === 'story' ? storyOfEntry(r.entry) : metaOf(r);
  }

  return (of, validTypes) => {
    const resolved = resolveOf(of);
    if (resolved === undefined) {
      throw new Error(
        typeof of === 'string'
          ? `No CSF file attached to this docs page: add <Meta of={...} /> to use of="${of}".`
          : `Unexpected 'of' value: import the stories file with \`import * as X from './X.stories'\` and pass X or one of its stories.`,
      );
    }
    if (validTypes !== undefined && !validTypes.includes(resolved.type)) {
      throw new Error(
        `Invalid value passed to the 'of' prop. The value was resolved to a '${resolved.type}' type but the only types for this block are: ${validTypes.join(', ')}.`,
      );
    }
    return resolved;
  };
}

/** Storybook's `DocsContext` for `parameters.docs.container` (`props.context`), the parts blocks use. */
export function docsContext(o: OfOptions, useOf: (of: unknown, t?: readonly string[]) => unknown) {
  const last = (event: string): unknown[] | undefined => {
    if (event === SET_GLOBALS) return [{ globals: o.globals, globalTypes: {} }];
    if (event === GLOBALS_UPDATED)
      return [{ globals: o.globals, userGlobals: o.globals, storyGlobals: {} }];
    return undefined;
  };
  return {
    channel: { on: subscribe, off, emit, last, addListener: subscribe, removeListener: off },
    projectAnnotations: projectAnnotations(o.preview),
    resolveOf: useOf,
    attachedCSFFiles: new Set(o.files.map((f) => f.mod)),
  };
}

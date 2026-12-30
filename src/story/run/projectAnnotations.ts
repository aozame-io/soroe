/**
 * Merges several preview-level annotation objects (addon previews, then the user's preview)
 * into one, the way Storybook composes project annotations:
 *
 * - decorators / loaders / beforeEach / afterEach / tags: concatenated in order (later decorators wrap earlier ones)
 * - beforeAll: one hook that runs each layer's in order (cleanups in reverse)
 * - parameters: deep-merged, later wins
 * - args / argTypes / globalTypes / initialGlobals: shallow-merged, later wins
 * - render: the last one that defines it
 *
 * DOM-free: used by the preview runtime and by `setProjectAnnotations` in unit tests.
 */
import { readAnnotations } from '../../shared/csf/annotations';
import { previewLayers, unwrapFactory } from '../../shared/csf/factoryTags';
import { isRecord } from '../../shared/guards';
import type { Preview } from '../../shared/types';
import { runBeforeAll } from './beforeHooks';
import { deepMerge } from './compose';
import { globalTypesOf } from './previewAnnotations';

function merge<T>(records: Record<string, T>[]): Record<string, T> {
  return Object.fromEntries(records.flatMap((r) => Object.entries(r)));
}

function initialGlobals(raw: unknown): Record<string, unknown> {
  return isRecord(raw) && isRecord(raw['initialGlobals']) ? raw['initialGlobals'] : {};
}

export function composeProjectAnnotations(list: readonly unknown[]): Preview {
  // A `definePreview` object brings its `addons` along; they come before it, as in Storybook.
  const layers = list
    .flatMap((value) => previewLayers(value))
    .map((value) => unwrapFactory(value))
    .map((raw) => ({ raw, a: readAnnotations(raw) }));
  const render = layers.findLast((l) => l.a.render !== undefined)?.a.render;
  const beforeAll = layers.flatMap((l) => l.a.beforeAll);
  return {
    args: merge(layers.map((l) => l.a.args)),
    argTypes: merge(layers.map((l) => l.a.argTypes)),
    parameters: deepMerge(...layers.map((l) => l.a.parameters)),
    decorators: layers.flatMap((l) => l.a.decorators),
    loaders: layers.flatMap((l) => l.a.loaders),
    beforeEach: layers.flatMap((l) => l.a.beforeEach),
    afterEach: layers.flatMap((l) => l.a.afterEach),
    // `!tag` of a later layer takes a tag away when the story is composed: the last mention stays
    tags: layers.flatMap((l) => l.a.tags).filter((t, i, all) => all.lastIndexOf(t) === i),
    globalTypes: merge(layers.map((l) => globalTypesOf(l.raw))),
    initialGlobals: merge(layers.map((l) => initialGlobals(l.raw))),
    ...(render === undefined ? {} : { render }),
    ...(beforeAll.length === 0 ? {} : { beforeAll: () => runBeforeAll(beforeAll) }),
  };
}

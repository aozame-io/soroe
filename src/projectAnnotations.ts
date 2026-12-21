/**
 * Merges several preview-level annotation objects (addon previews, then the user's preview)
 * into one, the way Storybook composes project annotations:
 *
 * - decorators / loaders / beforeEach / tags: concatenated in order (later decorators wrap earlier ones)
 * - parameters: deep-merged, later wins
 * - args / argTypes / globalTypes / initialGlobals: shallow-merged, later wins
 * - render: the last one that defines it
 *
 * DOM-free: used by the preview runtime and by `setProjectAnnotations` in unit tests.
 */
import { readAnnotations } from './annotations';
import { globalTypesOf } from './client/preview/previewAnnotations';
import { deepMerge } from './compose';
import { isRecord } from './guards';
import type { Preview } from './types';

function merge<T>(records: Record<string, T>[]): Record<string, T> {
  return Object.fromEntries(records.flatMap((r) => Object.entries(r)));
}

function initialGlobals(raw: unknown): Record<string, unknown> {
  return isRecord(raw) && isRecord(raw['initialGlobals']) ? raw['initialGlobals'] : {};
}

export function composeProjectAnnotations(list: readonly unknown[]): Preview {
  const layers = list.map((raw) => ({ raw, a: readAnnotations(raw) }));
  const render = layers.findLast((l) => l.a.render !== undefined)?.a.render;
  return {
    args: merge(layers.map((l) => l.a.args)),
    argTypes: merge(layers.map((l) => l.a.argTypes)),
    parameters: deepMerge(...layers.map((l) => l.a.parameters)),
    decorators: layers.flatMap((l) => l.a.decorators),
    loaders: layers.flatMap((l) => l.a.loaders),
    beforeEach: layers.flatMap((l) => l.a.beforeEach),
    tags: [...new Set(layers.flatMap((l) => l.a.tags))],
    globalTypes: merge(layers.map((l) => globalTypesOf(l.raw))),
    initialGlobals: merge(layers.map((l) => initialGlobals(l.raw))),
    ...(render === undefined ? {} : { render }),
  };
}

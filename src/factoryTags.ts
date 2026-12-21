/**
 * Recognising CSF Factory objects (`definePreview` / `preview.meta` / `meta.story`) without
 * importing their implementation, so the annotation readers stay free of import cycles.
 */
import { isRecord } from './guards';

export type Tagged = { _tag: 'Preview' | 'Meta' | 'Story'; input: unknown };

/** A CSF Factory object (of the given kind, if one is given). */
export function isTagged(value: unknown, kind?: Tagged['_tag']): value is Tagged {
  if (!isRecord(value) || !('input' in value)) return false;
  const tag = value['_tag'];
  if (kind !== undefined) return tag === kind;
  return tag === 'Preview' || tag === 'Meta' || tag === 'Story';
}

/** A factory object's annotations; anything else as it is. */
export function unwrapFactory(value: unknown): unknown {
  return isTagged(value) ? value.input : value;
}

/** Preview annotation layers: a factory preview's `addons` come first, as in Storybook. */
export function previewLayers(value: unknown): unknown[] {
  if (!isTagged(value, 'Preview') || !isRecord(value.input)) return [value];
  const { addons } = value.input;
  const layers: unknown[] = Array.isArray(addons) ? addons : [];
  return [...layers, value];
}

export const TESTS = Symbol.for('web-catalog.storyTests');

/** Tests added with `<Story>.test()`, in order. */
export function storyTests(story: unknown): Tagged[] {
  if (!isTagged(story, 'Story')) return [];
  const tests: unknown = Reflect.get(story, TESTS);
  return Array.isArray(tests) ? tests.filter((t): t is Tagged => isTagged(t)) : [];
}

/**
 * The export to render for an index entry. A `<Story>.test()` entry (`subtype: 'test'`) points at
 * its story's export; the test is the one with the entry's name.
 */
export function storyExportFor(
  mod: Record<string, unknown>,
  entry: { exportName: string; name: string; subtype?: string | undefined },
): unknown {
  const story = mod[entry.exportName];
  if (entry.subtype !== 'test') return story;
  return storyTests(story).find((t) => isRecord(t.input) && t.input['name'] === entry.name);
}

/**
 * A CSF module's meta: its default export, or (CSF Factories, which need no default export) the
 * meta that its first `meta.story()` export was made from.
 */
export function csfMeta(mod: Record<string, unknown>): unknown {
  if (mod['default'] !== undefined) return mod['default'];
  for (const value of Object.values(mod)) {
    const meta: unknown = isTagged(value, 'Story') ? Reflect.get(value, 'meta') : undefined;
    if (isTagged(meta, 'Meta')) return meta;
  }
  return undefined;
}

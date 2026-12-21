/**
 * Docgen of JSX components, as the preview loads each story file's docgen (written at build time
 * next to the preview entry, see docgen/sidecar.ts). The story file's meta `component` and
 * `subcomponents` get the docgen of the same name among the components that file imports; the
 * name also stays registered, so a component a hot update swapped for a new function keeps it.
 */
import type { DocgenInfo } from './types';

const byComponent = new WeakMap<object, DocgenInfo>();
const byName = new Map<string, DocgenInfo>();

function nameOf(component: object): string | undefined {
  const display: unknown = Reflect.get(component, 'displayName');
  if (typeof display === 'string' && display !== '') return display;
  const name: unknown = Reflect.get(component, 'name');
  return typeof name === 'string' && name !== '' ? name : undefined;
}

const isObject = (v: unknown): v is object =>
  typeof v === 'function' || (typeof v === 'object' && v !== null);

/** `[module namespace or null, export name, docgen]` for each component a story file imports. */
export type DocgenRow = readonly [unknown, string, DocgenInfo];

/** Called with a story module and the docgen of the components its file imports. */
export function registerDocgen(mod: unknown, rows: readonly DocgenRow[]): void {
  const named = new Map(rows.map((row) => [row[2].displayName, row[2]]));
  for (const [ns, exported, info] of rows) {
    byName.set(info.displayName, info);
    const component: unknown = isObject(ns) ? Reflect.get(ns, exported) : undefined;
    if (isObject(component)) byComponent.set(component, info);
  }
  const meta: unknown = isObject(mod) ? Reflect.get(mod, 'default') : undefined;
  if (!isObject(meta)) return;
  const subs: unknown = Reflect.get(meta, 'subcomponents');
  const components: unknown[] = [
    Reflect.get(meta, 'component'),
    ...(isObject(subs) ? (Object.values(subs) as unknown[]) : []),
  ];
  for (const c of components) {
    const name = isObject(c) ? nameOf(c) : undefined;
    const info = name === undefined ? undefined : named.get(name);
    if (isObject(c) && info !== undefined) byComponent.set(c, info);
  }
}

/** `component.__docgenInfo`, else the docgen registered for it (or for its name). */
export function docgenOf(component: unknown): unknown {
  if (!isObject(component)) return undefined;
  const own: unknown = Reflect.get(component, '__docgenInfo');
  if (own !== undefined) return own;
  const name = nameOf(component);
  return byComponent.get(component) ?? (name === undefined ? undefined : byName.get(name));
}

/**
 * Docgen of JSX components and custom elements, as the preview loads each story file's docgen (written at build time
 * next to the preview entry, see docgen/sidecar.ts). The story file's meta `component` and
 * `subcomponents` get the docgen of the same name among the components that file imports; the
 * name also stays registered, so a component a hot update swapped for a new function keeps it.
 */
import type { ComponentDocInfo, DocgenInfo } from '../../compile/docgen/types';
import { runtimeElement } from './runtimeManifest';

type Info = DocgenInfo | ComponentDocInfo;

const byComponent = new WeakMap<object, Info>();
const byName = new Map<string, Info>();

function nameOf(component: object): string | undefined {
  const display: unknown = Reflect.get(component, 'displayName');
  if (typeof display === 'string' && display !== '') return display;
  const name: unknown = Reflect.get(component, 'name');
  return typeof name === 'string' && name !== '' ? name : undefined;
}

const isObject = (v: unknown): v is object =>
  typeof v === 'function' || (typeof v === 'object' && v !== null);

/**
 * `[module namespace or null, export name, docgen, main?]` for each component a story file
 * imports; `main` marks the component the file documents (its meta's, else matched by title).
 */
export type DocgenRow = readonly [unknown, string, Info, true?];

/** A meta without `component` → a stand-in carrying the docgen of the component matched by title. */
const byMeta = new WeakMap<object, object>();

/** Called with a story module and the docgen of the components its file imports. */
export function registerDocgen(mod: unknown, rows: readonly DocgenRow[]): void {
  const named = new Map(rows.map((row) => [row[2].displayName, row[2]]));
  rows.forEach(([ns, exported, info]) => {
    byName.set(info.displayName, info);
    const component: unknown = isObject(ns) ? Reflect.get(ns, exported) : undefined;
    if (isObject(component)) byComponent.set(component, info);
  });
  const meta: unknown = isObject(mod) ? Reflect.get(mod, 'default') : undefined;
  if (!isObject(meta)) return;
  const subs: unknown = Reflect.get(meta, 'subcomponents');
  const components: unknown[] = [
    Reflect.get(meta, 'component'),
    ...(isObject(subs) ? (Object.values(subs) as unknown[]) : []),
  ];
  components.forEach((c) => {
    const name = isObject(c) ? nameOf(c) : undefined;
    const info = name === undefined ? undefined : named.get(name);
    if (isObject(c) && info !== undefined) byComponent.set(c, info);
  });
  const main = rows.find((row) => row[3] === true)?.[2];
  if (main === undefined) return;
  // a package component's name (`@scope/pkg/Button`) differs from its export's
  if (isObject(components[0])) byComponent.set(components[0], main);
  else byMeta.set(meta, { displayName: main.displayName, __docgenInfo: main });
}

/**
 * The component Storybook documents for a meta without `component`: the JSX component its title
 * names (a stand-in that only has the docgen), or undefined.
 */
export function inferredComponent(meta: unknown): unknown {
  return isObject(meta) ? byMeta.get(meta) : undefined;
}

/** `component.__docgenInfo`, else the docgen registered for it (or for its name). */
export function docgenOf(component: unknown): unknown {
  // a custom element is known by its tag (`button` could be a component's name in lower case)
  if (typeof component === 'string')
    return component.includes('-')
      ? (runtimeElement(component) ?? byName.get(component))
      : undefined;
  if (!isObject(component)) return undefined;
  const own: unknown = Reflect.get(component, '__docgenInfo');
  if (own !== undefined) return own;
  const name = nameOf(component);
  return byComponent.get(component) ?? (name === undefined ? undefined : byName.get(name));
}

/**
 * Storybook's `extractArgTypes` for components with docgen (`__docgenInfo`, or what
 * docgen/registry.ts registered for them at build time): each prop becomes an arg type with its type, whether it is required, its
 * description and default, the way Storybook's React docs turn docgen into argTypes.
 */
import { array, boolean, null_, union, unknown } from '#vendor/valibot.js';

import type { DocgenInfo, DocgenProp, DocgenType } from '../../compile/docgen/types';
import { isRecord } from '../guards';
import { Table } from '../model/lists';
import { readJson } from '../model/read';
import { amount, text as limited } from '../model/text';
import type { ArgType, ArgTypes } from '../types';
import { docgenOf } from './registry';
import { isArrayType, isArrow } from './source';

/** A value written in a type: `"primary"`, `3`, `true`, `null`, `[1, 2]`. */
const Literal = union([
  limited('LiteralText', { min: 0, max: 20_000 }),
  amount('LiteralNumber', { min: -Number.MAX_VALUE, max: Number.MAX_VALUE, whole: false }),
  boolean(),
  null_(),
  array(unknown()),
  Table,
]);

/** `undefined` for what is no literal of JSON (`Date`, `\'single quotes\'`). */
export const readLiteral = (written: string): unknown => readJson(Literal, written);

/** `"primary"` → `primary`, `3` → 3 (enum values as the control's options). */
function literal(text: string): unknown {
  const value = readLiteral(text);
  return value === undefined ? text.replaceAll(/^'|'$/gu, '') : value;
}

/** Storybook's SBType for a docgen type. */
export function sbType(t: DocgenType): { name: string; value?: unknown } {
  switch (t.name) {
    case 'string':
    case 'number':
    case 'boolean': {
      return { name: t.name };
    }
    case 'enum': {
      const values = Array.isArray(t.value) ? t.value : [];
      return {
        name: 'enum',
        value: values.map((v) =>
          literal('value' in v && typeof v.value === 'string' ? v.value : ''),
        ),
      };
    }
    case 'object': {
      return { name: 'object' };
    }
    default: {
      if (t.name === 'Function' || isArrow(t.name)) return { name: 'function' };
      if (isArrayType(t.name)) return { name: 'array' };
      return { name: 'other', value: t.raw ?? t.name };
    }
  }
}

function argType(name: string, prop: DocgenProp): ArgType {
  const summary = prop.type.raw ?? prop.type.name;
  return {
    name,
    description: prop.description,
    type: { ...sbType(prop.type), required: prop.required },
    table: {
      type: { summary },
      ...(prop.defaultValue === undefined
        ? {}
        : { defaultValue: { summary: prop.defaultValue.value } }),
    },
  };
}

const isRows = (v: unknown): v is ArgTypes => isRecord(v);

const isDocgen = (v: unknown): v is DocgenInfo => isRecord(v) && isRecord(v['props']);

/** Arg types from `component.__docgenInfo`, or `undefined` when the component has none. */
export function argTypesFromDocgen(component: unknown): ArgTypes | undefined {
  const info = docgenOf(component);
  // Svelte components and custom elements: made at build time
  if (isRecord(info) && isRows(info['argTypes'])) return info['argTypes'];
  if (!isDocgen(info)) return undefined;
  return Object.fromEntries(Object.entries(info.props).map(([k, p]) => [k, argType(k, p)]));
}

/** The component's own description (docs page). */
export function docgenDescription(component: unknown): string | undefined {
  const info = docgenOf(component);
  const text = isRecord(info) ? info['description'] : undefined;
  return typeof text === 'string' && text !== '' ? text : undefined;
}

const VUE_TYPES = new Map<unknown, string>([
  [String, 'string'],
  [Number, 'number'],
  [Boolean, 'boolean'],
  [Array, 'array'],
  [Object, 'object'],
  [Function, 'function'],
]);

/** Arg types from a Vue component's runtime `props` (when it has no `__docgenInfo`). */
function vueRuntimeProps(props: unknown): ArgTypes {
  if (Array.isArray(props)) {
    return Object.fromEntries(
      props.filter((p) => typeof p === 'string').map((p) => [p, { name: p }]),
    );
  }
  if (!isRecord(props)) return {};
  return Object.fromEntries(
    Object.entries(props).map(([key, def]): [string, ArgType] => {
      const spec = isRecord(def) ? def : { type: def };
      const types = Array.isArray(spec['type']) ? spec['type'] : [spec['type']];
      const names = types.map((t) => VUE_TYPES.get(t) ?? 'other');
      const value = spec['default'];
      const shown =
        typeof value === 'function' || value === undefined ? undefined : JSON.stringify(value);
      return [
        key,
        {
          name: key,
          type: {
            name: names.length === 1 ? (names[0] ?? 'other') : 'union',
            required: spec['required'] === true,
          },
          table: {
            category: 'props',
            type: { summary: names.join(' | ') },
            ...(shown === undefined ? {} : { defaultValue: { summary: shown } }),
          },
        },
      ];
    }),
  );
}

/** Rows that only have a name and a description (events, slots, what is exposed), under `category`. */
const listed = (
  rows: Record<string, { description: string }> | undefined,
  category: string,
  extra: Partial<ArgType>,
): [string, ArgType][] =>
  Object.entries(rows ?? {}).map(([name, row]): [string, ArgType] => [
    name,
    { name, description: row.description, ...extra, table: { category } },
  ]);

/** Storybook's Vue `extractArgTypes`: props (category "props"), emitted events ("events"), slots and what is exposed. */
export function vueArgTypes(component: unknown): ArgTypes | undefined {
  if (!isRecord(component) && typeof component !== 'function') return undefined;
  const info: unknown = Reflect.get(component, '__docgenInfo');
  const props = isDocgen(info)
    ? Object.fromEntries(
        Object.entries(argTypesFromDocgen(component) ?? {}).map(([k, at]) => [
          k,
          { ...at, table: { ...at.table, category: 'props' } },
        ]),
      )
    : vueRuntimeProps(Reflect.get(component, 'props'));
  const docgen = isDocgen(info) ? info : undefined;
  const all = Object.fromEntries([
    ...Object.entries(props),
    ...listed(docgen?.events, 'events', { type: { name: 'other', value: 'void' }, control: false }),
    // A slot arg is the slot's content: text can be typed into it
    ...listed(docgen?.slots, 'slots', { type: { name: 'other', value: 'slot' }, control: 'text' }),
    ...listed(docgen?.exposed, 'exposed', { control: false }),
  ]);
  return Object.keys(all).length === 0 ? undefined : all;
}

/** Storybook's enhanceArgTypes: what `extractArgTypes` reads from the component (docgen). */
export function componentArgTypes(
  component: unknown,
  parameters: Record<string, unknown>,
  fallback: ((component: unknown) => ArgTypes | undefined) | undefined,
): ArgTypes {
  if (component === undefined) return {};
  const docs = isRecord(parameters['docs']) ? parameters['docs'] : {};
  const own = docs['extractArgTypes'];
  const extract = typeof own === 'function' ? own : fallback;
  if (extract === undefined) return {};
  const out: unknown = Reflect.apply(extract, undefined, [component]);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- extractArgTypes は argTypes を返す約束（Storybook と同じ）
  return isRecord(out) ? (out as ArgTypes) : {};
}

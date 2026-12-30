/** Control inference: we have no docgen, so arg values and explicit argTypes are the source of truth. */
import type {
  ArgCondition,
  ArgType,
  ArgTypes,
  ControlConfig,
  Globals,
  UnknownArgs,
} from '../types';

const COLOR_RE = /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|rgba?\(.*\)|hsla?\(.*\))$/iu;

const CONTROL_TYPES: Record<string, string> = {
  boolean: 'boolean',
  number: 'number',
  range: 'number',
  text: 'string',
  color: 'string',
  date: 'date',
  object: 'object',
};

function typeName(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (v instanceof Date) return 'date';
  return typeof v;
}

/** Arg types implied by the initial arg values. */
export function inferArgTypes(args: UnknownArgs): ArgTypes {
  return Object.fromEntries(
    Object.entries(args).map(([key, value]) => [key, { name: key, type: typeName(value) }]),
  );
}

/** `parameters.controls.matchers`: arg names that get a color or date control (Storybook). */
export type ControlsMatchers = { color?: RegExp | undefined; date?: RegExp | undefined };

function matchedControl(
  key: string,
  value: unknown,
  matchers: ControlsMatchers,
): ControlConfig | undefined {
  if (matchers.color?.test(key) === true && (value === undefined || typeof value === 'string'))
    return { type: 'color' };
  if (matchers.date?.test(key) === true) return { type: 'date' };
  return undefined;
}

type PropDescriptor = readonly string[] | RegExp;

const described = (name: string, d: PropDescriptor): boolean =>
  d instanceof RegExp ? d.test(name) : d.includes(name);

/** `parameters.controls.include` / `exclude`: arg types left out of the story (Storybook's filterArgTypes). */
export function filterArgTypes(
  argTypes: ArgTypes,
  include?: PropDescriptor,
  exclude?: PropDescriptor,
): ArgTypes {
  if (include === undefined && exclude === undefined) return argTypes;
  return Object.fromEntries(
    Object.entries(argTypes).filter(([key, at]) => {
      const name = at.name ?? key;
      return (
        (include === undefined || described(name, include)) &&
        (exclude === undefined || !described(name, exclude))
      );
    }),
  );
}

export type ArgTypesSort = 'none' | 'alpha' | 'requiredFirst';

/** Whether the arg has a value to set. A function has none, as in Storybook, but its code can be written. */
export const hasValueControl = ({ control }: ArgType): boolean =>
  control !== undefined &&
  control !== false &&
  (typeof control === 'string' ? control : control.type) !== 'function';

export const isRequired = (at: ArgType): boolean =>
  typeof at.type === 'object' && at.type.required === true;

/** `sort` of the Controls panel and the docs tables, as in Storybook's ArgsTable. */
export function sortArgTypes<T extends [string, ArgType]>(rows: T[], sort: ArgTypesSort): T[] {
  if (sort === 'none') return rows;
  return rows.toSorted(
    ([a, x], [b, y]) =>
      (sort === 'requiredFirst' ? Number(isRequired(y)) - Number(isRequired(x)) : 0) ||
      a.localeCompare(b),
  );
}

export function toSort(value: unknown): ArgTypesSort {
  return value === 'alpha' || value === 'requiredFirst' ? value : 'none';
}

/** Controls for a type known from docgen when the story sets no value (Storybook's inferControls). */
const TYPE_CONTROLS: Record<string, ControlConfig | false> = {
  boolean: { type: 'boolean' },
  number: { type: 'number' },
  string: { type: 'text' },
  object: { type: 'object' },
  array: { type: 'object' },
  function: { type: 'function' },
  symbol: false,
};

function inferControl(at: ArgType, value: unknown): ControlConfig | false {
  if (at.options !== undefined) return { type: at.options.length <= 4 ? 'inline-radio' : 'select' };
  if (at.action !== undefined && at.action !== false) return { type: 'function' };
  // A declared type that is none of the above (a named interface, a union, a node) gets the object
  // control, as in Storybook; with a value, the value decides below
  if (value === undefined && typeof at.type === 'object')
    return TYPE_CONTROLS[at.type.name] ?? { type: 'object' };
  switch (typeName(value)) {
    case 'boolean': {
      return { type: 'boolean' };
    }
    case 'number': {
      return { type: 'number' };
    }
    case 'string': {
      return { type: typeof value === 'string' && COLOR_RE.test(value) ? 'color' : 'text' };
    }
    case 'date': {
      return { type: 'date' };
    }
    case 'function': {
      return { type: 'function' };
    }
    case 'undefined': {
      return { type: 'text' };
    }
    default: {
      return { type: 'object' };
    }
  }
}

function controlTypeName(at: ArgType, value: unknown): string {
  if (at.options !== undefined) return 'enum';
  if (value !== undefined) return typeName(value);
  const ctl = typeof at.control === 'object' ? at.control.type : undefined;
  return CONTROL_TYPES[ctl ?? ''] ?? 'unknown';
}

function needsAction(at: ArgType, key: string, value: unknown, actionRegex?: RegExp): boolean {
  if (at.action !== undefined) return false;
  if (typeof value === 'function') return true;
  return value === undefined && actionRegex?.test(key) === true;
}

/** A docgen enum (`'sm' | 'md'`) becomes options with a radio (up to 5) or a select, as in Storybook. */
function enumOptions(at: ArgType): Pick<ArgType, 'options' | 'control'> {
  if (at.options !== undefined || typeof at.type !== 'object' || at.type.name !== 'enum') return {};
  const values = at.type.value;
  if (!Array.isArray(values)) return {};
  return {
    options: values,
    ...(at.control === undefined
      ? { control: { type: values.length <= 5 ? 'radio' : 'select' } }
      : {}),
  };
}

/** Fill `control`, `action` and `type` for every arg type that doesn't specify them. */
export function inferControls(
  argTypes: ArgTypes,
  args: UnknownArgs,
  actionRegex?: RegExp,
  matchers: ControlsMatchers = {},
): ArgTypes {
  return Object.fromEntries(
    Object.entries(argTypes).map(([key, at]): [string, ArgType] => {
      const value = args[key];
      const typed = enumOptions(at);
      const withAction: ArgType = {
        ...at,
        ...typed,
        name: at.name ?? key,
        ...(needsAction(at, key, value, actionRegex) ? { action: key } : {}),
      };
      const control =
        typeof withAction.control === 'string'
          ? { type: withAction.control }
          : (withAction.control ??
            (withAction.options === undefined && withAction.action === undefined
              ? matchedControl(key, value, matchers)
              : undefined) ??
            inferControl(withAction, value));
      const next: ArgType = { ...withAction, control };
      const hasType = next.type !== undefined && next.type !== 'undefined';
      return [key, hasType ? next : { ...next, type: controlTypeName(next, value) }];
    }),
  );
}

function matches(cond: ArgCondition, value: unknown): boolean {
  if (cond.exists !== undefined) return cond.exists === (value !== undefined);
  if ('eq' in cond) return JSON.stringify(value) === JSON.stringify(cond.eq);
  if ('neq' in cond) return JSON.stringify(value) !== JSON.stringify(cond.neq);
  return Boolean(value) === (cond.truthy ?? true);
}

/** `argTypes.x.if`: whether the control for `x` should be shown for the current args / globals. */
export function includeConditionalArg(at: ArgType, args: UnknownArgs, globals: Globals): boolean {
  const cond = at.if;
  if (cond === undefined) return true;
  const source: UnknownArgs = cond.arg === undefined ? globals : args;
  const value = source[cond.arg ?? cond.global];
  return matches(cond, value);
}

/** An object's keys are text, so `1` and `true` find the keys `1` and `true`, as in Storybook. */
const keyed = (v: unknown): v is string | number | boolean =>
  typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean';

/** `argTypes.x.mapping`: replace option keys with the values the story receives. */
export function mapArgs(args: UnknownArgs, argTypes: ArgTypes): UnknownArgs {
  const types: Record<string, ArgType | undefined> = argTypes;
  const entries = Object.entries(args).map(([key, value]): [string, unknown] => {
    const mapping = types[key]?.mapping;
    if (mapping === undefined) return [key, value];
    const map = (v: unknown): unknown =>
      keyed(v) && Object.hasOwn(mapping, String(v)) ? mapping[String(v)] : v;
    return [key, Array.isArray(value) ? value.map(map) : map(value)];
  });
  return Object.fromEntries(entries);
}

/**
 * The args a story receives: mapped, and without those whose `if` does not hold for the mapped
 * args and the globals (Storybook's `prepareContext`).
 */
export function storyArgs(args: UnknownArgs, argTypes: ArgTypes, globals: Globals): UnknownArgs {
  const types: Record<string, ArgType | undefined> = argTypes;
  const mapped = mapArgs(args, argTypes);
  return Object.fromEntries(
    Object.entries(mapped).filter(([key]) => {
      const type = types[key];
      return type === undefined || includeConditionalArg(type, mapped, globals);
    }),
  );
}

type Rows = [string, ArgType][];

function groupBy(
  rows: readonly [string, ArgType][],
  key: 'category' | 'subcategory',
): Map<string, Rows> {
  const groups = new Map<string, Rows>([['', []]]);
  rows.forEach((entry) => {
    const name = entry[1].table?.[key] ?? '';
    groups.set(name, [...(groups.get(name) ?? []), entry]);
  });
  if (groups.get('')?.length === 0) groups.delete('');
  return groups;
}

/** Rows by `table.category`: those without one first, as in Storybook's tables. */
export const groupByCategory = (rows: readonly [string, ArgType][]): Map<string, Rows> =>
  groupBy(rows, 'category');

/** The rows of one category by `table.subcategory`: those without one first. */
export const groupBySubcategory = (rows: readonly [string, ArgType][]): Map<string, Rows> =>
  groupBy(rows, 'subcategory');

/** Control inference: we have no docgen, so arg values and explicit argTypes are the source of truth. */
import type { ArgCondition, ArgType, ArgTypes, ControlConfig, Globals, UnknownArgs } from './types';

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

function inferControl(at: ArgType, value: unknown): ControlConfig | false {
  if (at.options !== undefined) return { type: at.options.length <= 4 ? 'inline-radio' : 'select' };
  if (at.action !== undefined && at.action !== false) return false;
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

/** Fill `control`, `action` and `type` for every arg type that doesn't specify them. */
export function inferControls(
  argTypes: ArgTypes,
  args: UnknownArgs,
  actionRegex?: RegExp,
): ArgTypes {
  return Object.fromEntries(
    Object.entries(argTypes).map(([key, at]): [string, ArgType] => {
      const value = args[key];
      const withAction: ArgType = {
        ...at,
        name: at.name ?? key,
        ...(needsAction(at, key, value, actionRegex) ? { action: key } : {}),
      };
      const control =
        typeof withAction.control === 'string'
          ? { type: withAction.control }
          : (withAction.control ?? inferControl(withAction, value));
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

/** `argTypes.x.mapping`: replace option keys with the values the story receives. */
export function mapArgs(args: UnknownArgs, argTypes: ArgTypes): UnknownArgs {
  const types: Record<string, ArgType | undefined> = argTypes;
  const entries = Object.entries(args).map(([key, value]): [string, unknown] => {
    const mapping = types[key]?.mapping;
    if (mapping === undefined) return [key, value];
    const map = (v: unknown): unknown =>
      typeof v === 'string' && Object.hasOwn(mapping, v) ? mapping[v] : v;
    return [key, Array.isArray(value) ? value.map(map) : map(value)];
  });
  return Object.fromEntries(entries);
}

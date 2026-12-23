/** What the panel needs to know of a story on the screen: its props with their controls. */
import type { ArgType } from '@soroe/soroe';
import type { LoadedStory } from '@soroe/soroe/preview-api';

import { nameOf } from './code';
import type { Field } from './layouts';
import { PARAM_KEY, type PartInfo } from './shared';

const KINDS: Readonly<Record<string, Field['kind']>> = {
  boolean: 'boolean',
  color: 'text',
  number: 'number',
  object: 'json',
  range: 'number',
  text: 'text',
};
const CHOICES = new Set(['inline-radio', 'radio', 'select']);

/** It is the same after a trip through JSON, so it can be edited as text and saved. */
function isData(value: unknown): boolean {
  if (value === null || ['boolean', 'number', 'string', 'undefined'].includes(typeof value))
    return true;
  if (Array.isArray(value)) return value.every((v) => isData(v));
  if (typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) return false;
  return !('$$typeof' in value || '__v' in value) && Object.values(value).every((v) => isData(v));
}

const isChoice = (value: unknown): value is boolean | number | string =>
  ['boolean', 'number', 'string'].includes(typeof value);

const typeOf = ({ type }: ArgType): string | undefined =>
  typeof type === 'object' ? type.name : type;

function fieldOf(name: string, argType: ArgType, value: unknown): Field | undefined {
  const { control, options, table } = argType;
  const type = typeof control === 'object' ? control.type : control;
  if (typeof type !== 'string' || table?.disable === true) return undefined;
  if (CHOICES.has(type)) {
    const choices = (options ?? []).filter((option) => isChoice(option));
    return choices.length === 0 ? undefined : { name, kind: 'select', options: choices };
  }
  // A type that only code can give, such as an element
  if (value === undefined && typeOf(argType) === 'other') return undefined;
  const kind = KINDS[type];
  return kind === undefined || !isData(value) ? undefined : { name, kind };
}

function isContainer({ argTypes, args, customRender, parameters }: LoadedStory): boolean {
  const own: unknown = parameters[PARAM_KEY];
  const said: unknown =
    typeof own === 'object' && own !== null ? Reflect.get(own, 'container') : undefined;
  if (customRender) return false;
  if (typeof said === 'boolean') return said;
  const { children } = argTypes;
  if (children === undefined || typeof args['children'] === 'string') return false;
  return !['function', 'string'].includes(typeOf(children) ?? '');
}

export function partInfo(story: LoadedStory): PartInfo {
  const holds = isContainer(story);
  const fields = story.customRender
    ? []
    : Object.entries(story.argTypes).flatMap(([name, argType]) => {
        if (holds && name === 'children') return [];
        return fieldOf(name, argType, story.args[name]) ?? [];
      });
  return {
    name: nameOf(story),
    fields,
    values: Object.fromEntries(
      fields.flatMap(({ name }) =>
        isData(story.args[name]) ? [[name, story.args[name]] as const] : [],
      ),
    ),
    holds,
    customRender: story.customRender,
  };
}

/** What Storybook 11 makes of a custom element's declaration: its arg types. */
import type { ArgType, ArgTypes } from '../types';
import {
  attributeOf,
  elementApi,
  firstOf,
  nonEmpty,
  parametersText,
  typeText,
  type CemDeclaration,
  type CemItem,
  type CemMember,
  type ElementApi,
} from './cem';
import { isArrow, splitTop, squash } from './source';

/** Members of a union that say nothing about the control. */
const DROPPED = new Set(['undefined', 'null', 'void', 'any', 'unknown', 'never', 'string & {}']);

type Parsed = Pick<ArgType, 'control' | 'options'> & { type: { name: string; value?: unknown } };

function unwrapped(text: string): string {
  const t = text.trim();
  if (!t.startsWith('(') || !t.endsWith(')') || isArrow(t)) return t;
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that stops where the first bracket is closed
  for (let i = 0; i < t.length - 1; i += 1) {
    if (t[i] === '(') depth += 1;
    else if (t[i] === ')') depth -= 1;
    if (depth === 0) return t;
  }
  return t.slice(1, -1).trim();
}

function unionOf(text: string): string[] {
  if (isArrow(text)) return [text];
  const parts = splitTop(text, '|').map(unwrapped);
  return parts.flatMap((p) => (p !== text && splitTop(p, '|').length > 1 ? unionOf(p) : [p]));
}

function literalOf(text: string): string | number | undefined {
  const s = /^(?<q>['"])(?<s>.*)\k<q>$/u.exec(text)?.groups?.['s'];
  if (s !== undefined) return s;
  return /^-?(?:\d+|\d*\.\d+)$/u.test(text) ? Number(text) : undefined;
}

const isFunction = (t: string): boolean => t === 'Function' || isArrow(t) || /^new\s*\(/u.test(t);

function scalar(members: string[]): Parsed | undefined {
  if (members.includes('string')) return { type: { name: 'string' } };
  const bool = members.some((m) => m === 'boolean' || m === 'true' || m === 'false');
  const number = members.some((m) => m === 'number' || m === 'bigint');
  if (bool && number) return { type: { name: 'other', value: members.join(' | ') } };
  if (bool) return { type: { name: 'boolean' } };
  return number ? { type: { name: 'number' } } : undefined;
}

function listType(member: string, depth: number): Parsed | undefined {
  const g = /^(?:readonly\s+)?(?:(?:Readonly)?Array<(?<a>.+)>|(?<b>.+)\[\])$/u.exec(member)?.groups;
  if (g === undefined) return member.toLowerCase() === 'array' ? arrayOf(undefined) : undefined;
  return arrayOf(depth > 7 ? undefined : parseType(unwrapped(g['a'] ?? g['b'] ?? ''), depth + 1));
}

function arrayOf(element: Parsed | undefined): Parsed {
  const value = element?.type ?? { name: 'other', value: '' };
  if (value.name !== 'enum' || !Array.isArray(value.value))
    return { type: { name: 'array', value } };
  return {
    type: { name: 'array', value },
    control: { type: 'multi-select' },
    options: value.value,
  };
}

/** Storybook's reading of a manifest type: which control and options it gets. */
function parseType(text: string | undefined, depth = 0): Parsed | undefined {
  const members = unionOf(squash(text ?? '')).filter((m) => m !== '' && !DROPPED.has(m));
  const [first] = members;
  if (first === undefined) return undefined;
  const literals = members.map(literalOf).filter((v) => v !== undefined);
  if (literals.length === members.length) return { type: { name: 'enum', value: literals } };
  if (literals.length > 0 && members.includes('string')) return { type: { name: 'string' } };
  const union = { name: 'other', value: members.join(' | ') };
  if (literals.length > 0)
    return { type: union, ...(members.some(isFunction) ? { control: false } : {}) };
  const simple = scalar(members);
  if (simple !== undefined) return simple;
  if (members.length === 1) {
    const list = listType(first, depth);
    if (list !== undefined) return list;
    if (first === 'Date') return { type: { name: 'date' }, control: { type: 'date' } };
    if (isFunction(first)) return { type: { name: 'function' } };
    if (first.toLowerCase() === 'object' || /^[{[]/u.test(first) || first.includes('<'))
      return { type: { name: 'object', value: {} } };
  }
  return { type: union, control: false };
}

const summaryText = (text: string | undefined): { summary?: string } =>
  text === undefined ? {} : { summary: text };

function described(sources: readonly CemItem[]): { description?: string } {
  const text = firstOf(sources, (s) => nonEmpty(s.summary ?? s.description));
  return text === undefined ? {} : { description: text };
}

function valueArgType(name: string, sources: readonly CemItem[], category: string): ArgType {
  const text = firstOf(sources, typeText);
  const parsed =
    parseType(text) ??
    (category === 'attributes'
      ? { type: { name: 'string' } }
      : { type: { name: 'other', value: text ?? '' }, control: false as const });
  const readonly = sources.some((s) => 'readonly' in s && s.readonly === true);
  return {
    name,
    ...described(sources),
    ...parsed,
    ...(readonly ? { control: false } : {}),
    table: {
      type: summaryText(firstOf(sources, (s) => s.type?.text)),
      defaultValue: summaryText(firstOf(sources, (s) => s.default)),
      category,
    },
  };
}

/** The attribute whose row also stands for `field` (they have one name). */
const foldsInto = (field: CemMember, api: ElementApi): boolean =>
  attributeOf(field, api)?.attribute.name === field.name;

function valueRows(api: ElementApi): [string, ArgType][] {
  const fields = api.fields
    .filter((f) => !foldsInto(f, api))
    .map((f): [string, ArgType] => {
      const attribute = api.attributes.find((a) => a.field === f)?.attribute;
      return [
        f.name,
        valueArgType(f.name, attribute === undefined ? [f] : [f, attribute], 'properties'),
      ];
    });
  const taken = new Set(fields.map(([k]) => k));
  const attributes = api.attributes.map(({ attribute, field }): [string, ArgType] => [
    taken.has(attribute.name) ? `${attribute.name}-attr` : attribute.name,
    valueArgType(
      attribute.name,
      field === undefined ? [attribute] : [field, attribute],
      'attributes',
    ),
  ]);
  return [...fields, ...attributes];
}

function cssPropertyControl(syntax: string | undefined): Pick<ArgType, 'type' | 'control'> {
  const s = syntax?.toLowerCase();
  if (s === '<color>') return { type: { name: 'string' }, control: { type: 'color' } };
  return { type: { name: s === '<number>' || s === '<integer>' ? 'number' : 'string' } };
}

/** The args of a hook have a suffix (`header-slot`, `base-part`): the renderer sets them by it. */
function hookRows(items: CemItem[], suffix: string, category: string): [string, ArgType][] {
  return items.map((item) => {
    const name = item.name === '' ? 'default' : item.name;
    return [
      `${name}-${suffix}`,
      {
        name,
        ...described([item]),
        type: { name: 'string' },
        ...(suffix === 'state' ? { control: false } : {}),
        table: { category },
      },
    ];
  });
}

/** Storybook's arg types of a custom element. */
export function cemArgTypes(d: CemDeclaration): ArgTypes {
  const api = elementApi(d);
  return Object.fromEntries([
    ...api.events.map((e): [string, ArgType] => {
      const text = typeText(e) ?? 'CustomEvent';
      return [
        `${e.name}-event`,
        {
          name: e.name,
          ...described([e]),
          type: { name: 'other', value: text },
          control: false,
          table: { type: { summary: text }, category: 'events' },
        },
      ];
    }),
    ...api.methods.map((m): [string, ArgType] => {
      const result = m.return?.type?.text;
      return [
        `${m.name}-method`,
        {
          name: m.name,
          ...described([m]),
          type: { name: 'function' },
          table: {
            type: {
              summary: `(${parametersText(m)})${result === undefined ? '' : ` => ${result}`}`,
            },
            category: 'methods',
          },
        },
      ];
    }),
    ...hookRows(api.slots, 'slot', 'slots'),
    ...hookRows(api.cssParts, 'part', 'css shadow parts'),
    ...hookRows(api.cssStates, 'state', 'css states'),
    ...api.cssProperties.map((p): [string, ArgType] => {
      const syntax = p.syntax ?? typeText(p);
      return [
        p.name,
        {
          name: p.name,
          ...described([p]),
          ...cssPropertyControl(syntax),
          table: {
            type: summaryText(syntax),
            defaultValue: summaryText(p.default),
            category: 'css custom properties',
          },
        },
      ];
    }),
    ...valueRows(api),
  ]);
}

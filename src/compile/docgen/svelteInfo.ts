/** What Storybook 11 makes of a Svelte component's docgen: arg types, and its API as text. */
import { isArrayType } from '../../shared/docgen/source';
import type { ArgType, ArgTypes, ControlConfig } from '../../shared/types';
import { UNPRINTABLE, type SvelteDocgen, type SvelteMember, type SvelteProp } from './svelteSource';
import { enumValues, isCallable, isSnippet, singleType, summaryOf } from './svelteTypes';
import type { ComponentDocInfo, DocgenType } from './types';

const SCALARS: Record<string, ControlConfig> = {
  string: { type: 'text' },
  number: { type: 'number' },
  boolean: { type: 'boolean' },
};

function sbType(type: DocgenType | undefined): { name: string; value?: unknown; raw?: string } {
  const summary = summaryOf(type) ?? 'unknown';
  const single = singleType(type);
  if (single === undefined || isSnippet(type)) return { name: 'other', value: summary };
  if (isCallable(single)) return { name: 'function', raw: summary };
  const values = enumValues(single);
  if (values !== undefined)
    return values.length === 1
      ? { name: 'literal', value: values[0] }
      : { name: 'enum', value: values };
  if (isArrayType(single.name)) return { name: 'other', value: summary };
  return single.name in SCALARS ? { name: single.name } : { name: 'other', value: summary };
}

const defaultOf = (p: SvelteProp): string | undefined => p.defaultValue ?? p.tags['default']?.[0];

function categoryOf(p: SvelteProp): string {
  if (isSnippet(p.type)) return 'slots';
  return isCallable(p.type) && /^on[A-Z]|^on[a-z]+$/u.test(p.name) ? 'events' : 'properties';
}

function propArgType(p: SvelteProp): ArgType {
  const type = sbType(p.type);
  const summary = summaryOf(p.type);
  const defaultValue = defaultOf(p);
  const shared = {
    name: p.name,
    ...(p.description === '' ? {} : { description: p.description }),
    type: { ...type, required: !p.optional && defaultValue === undefined },
    table: {
      type: summary === undefined ? {} : { summary },
      defaultValue: defaultValue === undefined ? {} : { summary: defaultValue },
      category: categoryOf(p),
    },
  };
  if (isSnippet(p.type) || isCallable(p.type)) return { ...shared, control: false };
  // no control for an enum: the preview picks radio buttons or a select, as for every renderer
  if (type.name === 'enum') return { ...shared, options: enumValues(p.type) ?? [] };
  return { ...shared, control: SCALARS[type.name] ?? { type: 'object' } };
}

function memberArgType(m: SvelteMember, category: 'events' | 'slots'): ArgType {
  return {
    name: m.name,
    ...(m.description === '' ? {} : { description: m.description }),
    control: false,
    ...(category === 'events' ? { action: m.name } : {}),
    table: { category, type: { summary: m.type } },
  };
}

/** Storybook's arg types of a Svelte component. */
export function svelteArgTypes(d: SvelteDocgen): ArgTypes {
  return Object.fromEntries([
    ...d.props.map((p): [string, ArgType] => [p.name, propArgType(p)]),
    ...d.events.map((e): [string, ArgType] => [`event_${e.name}`, memberArgType(e, 'events')]),
    ...d.slots.map((s): [string, ArgType] => [`slot_${s.name}`, memberArgType(s, 'slots')]),
  ]);
}

/** The docgen the compiled component carries, or undefined when there is nothing to say. */
export function svelteInfo(d: SvelteDocgen): ComponentDocInfo | undefined {
  const argTypes = svelteArgTypes(d);
  if (d.description === '' && Object.keys(argTypes).length === 0) return undefined;
  return { displayName: d.name, description: d.description, argTypes };
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/u;
const key = (name: string): string => (IDENTIFIER.test(name) ? name : JSON.stringify(name));

/** A member's doc comment: its description, then its tags (not the ones shown otherwise). */
function comment(description: string, tags: Record<string, string[]> = {}): string[] {
  const text = description.trim();
  const lines = Object.entries(tags)
    .filter(([name]) => !['type', 'default', 'bindable'].includes(name))
    .flatMap(([name, values]) => values.map((v) => (v === '' ? `@${name}` : `@${name} ${v}`)))
    .flatMap((tag) => tag.split('\n'));
  if (text === '' && lines.length === 0) return [];
  if (lines.length === 0 && !text.includes('\n')) return [`/** ${text} */`];
  if (text === '' && lines.length === 1) return [`/** ${lines[0] ?? ''} */`];
  const body = [
    ...(text === '' ? [] : text.split('\n')),
    ...(text === '' || lines.length === 0 ? [] : ['']),
    ...lines,
  ];
  return ['/**', ...body.map((l) => (l.trim() === '' ? ' *' : ` * ${l}`)), ' */'];
}

function propLines(p: SvelteProp): string[] {
  const defaultValue = defaultOf(p);
  const shown =
    defaultValue === undefined || defaultValue === UNPRINTABLE
      ? ''
      : ` = ${defaultValue.replaceAll(/\s*\n\s*/gu, ' ')}`;
  const nullable =
    p.type?.name === 'union' && (p.type.value ?? []).some((v) => 'name' in v && v.name === 'null');
  const type = `${summaryOf(p.type) ?? 'unknown'}${nullable ? ' | null' : ''}`;
  const bind = 'bindable' in p.tags ? ` // bind:${p.name}={...}` : '';
  return [
    ...comment(p.description, p.tags),
    `${key(p.name)}${p.optional ? '?' : ''}: ${type}${shown};${bind}`,
  ];
}

/** Storybook's `apiDescription` of a Svelte component: its props, events and slots as TypeScript. */
export function svelteApiDescription(d: SvelteDocgen): string | undefined {
  const prefix = d.name.replaceAll(/\W+/gu, '');
  const generics = d.generics === undefined ? '' : `<${d.generics}>`;
  const section = (title: string, lines: string[], intro?: string): string[] =>
    lines.length === 0
      ? []
      : [
          [
            `## ${title}`,
            '',
            ...(intro === undefined ? [] : [intro, '']),
            '```',
            `export interface ${IDENTIFIER.test(prefix) ? prefix : `Component${prefix}`}${title}${generics} {`,
            ...lines.map((l) => `  ${l}`),
            '}',
            '```',
          ].join('\n'),
        ];
  const parts = [
    ...section('Props', d.props.flatMap(propLines)),
    ...section(
      'Events',
      d.events.flatMap((e) => [
        ...comment(e.description),
        `${key(e.name)}: ${e.type}; // on:${e.name}`,
      ]),
    ),
    ...section(
      'Slots',
      d.slots.flatMap((s) => [...comment(s.description), `${key(s.name)}: ${s.type};`]),
      'Each slot is typed with the props it passes to its content.',
    ),
  ];
  return parts.length === 0 ? undefined : parts.join('\n\n');
}

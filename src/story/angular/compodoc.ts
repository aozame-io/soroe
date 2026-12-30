/**
 * Arg types of an Angular class. From the docgen the Angular plugin made from its source
 * (angular/docgen.ts), or, for a project that calls `setCompodocJson(docJson)` in its preview
 * file as with Storybook, from Compodoc's `documentation.json`, read the way
 * `@storybook/angular` reads it (its `extractArgTypes`).
 */
import { argTypesFromDocgen, readLiteral } from '../../shared/docgen/argTypes';
import { isRecord, stringOr } from '../../shared/guards';
import type { ArgType, ArgTypes } from '../../shared/types';
import {
  documentationOf,
  entryOf,
  type Documentation,
  type Entry,
  type Member,
} from './compodocModel';

const KEY = '__STORYBOOK_COMPODOC_JSON__';

/** Storybook's `setCompodocJson`: hands over Compodoc's output (`documentation.json`). */
export function setCompodocJson(json: unknown): void {
  Reflect.set(globalThis, KEY, json);
}

const SECTIONS = [
  'properties',
  'inputs',
  'outputs',
  'methods',
  'view child',
  'view children',
  'content child',
  'content children',
];

const QUERY_SECTIONS: [string, string][] = [
  ['ViewChild', 'view child'],
  ['ViewChildren', 'view children'],
  ['ContentChild', 'content child'],
  ['ContentChildren', 'content children'],
];

function sectionOf(key: string, item: Member): string {
  if (key === 'methodsClass' || key === 'methods') return 'methods';
  if (key === 'inputsClass') return 'inputs';
  if (key === 'outputsClass') return 'outputs';
  const decorators = new Set<string>(item.decorators.map((d) => d.name));
  return QUERY_SECTIONS.find(([name]) => decorators.has(name))?.[1] ?? 'properties';
}

function enumValues(type: string, json: Documentation): unknown[] | undefined {
  const childs = json.miscellaneous.enumerations.find((e) => e.name === type)?.childs;
  if (childs?.every((c) => Boolean(c.value)) === true) return childs.map((c) => c.value);
  if (!type.includes('|')) return undefined;
  const values = type.split('|').map((v) => readLiteral(v.trim()));
  return values.includes(undefined) ? undefined : values;
}

function resolveAlias(type: string, json: Documentation, seen = new Set<string>()): string {
  const alias = seen.has(type)
    ? undefined
    : json.miscellaneous.typealiases.find((a) => a.name === type);
  if (alias === undefined) return type;
  seen.add(type);
  return resolveAlias(alias.rawtype ?? type, json, seen);
}

function typeOf(item: Member, value: unknown, json: Documentation): ArgType['type'] {
  const fromValue =
    Boolean(value) || ['number', 'boolean', 'string'].includes(typeof value) ? typeof value : null;
  const type = item.type ?? fromValue;
  if (type === 'string' || type === 'boolean' || type === 'number') return { name: type };
  if (type === null || type === '') return { name: 'other', value: 'void' };
  const values = enumValues(resolveAlias(type, json), json);
  return values === undefined
    ? { name: 'other', value: 'empty-enum' }
    : { name: 'enum', value: values };
}

function castDefault(item: Member, text: string | undefined): unknown {
  const { type } = item;
  // nothing written is no default (Storybook shows `false` and `NaN` here)
  if (text === undefined) return undefined;
  if (type === 'boolean') return text === 'true';
  if (type === 'number') return Number(text);
  if (type === 'EventEmitter') return undefined;
  if (type === 'string') return text;
  const known: Record<string, unknown> = { true: true, false: false, null: null };
  if (text in known) return known[text];
  return text === 'undefined' ? undefined : text;
}

const unwrapHtml = (html: string): string =>
  new DOMParser().parseFromString(html, 'text/html').body.textContent;

function defaultOf(item: Member): unknown {
  const written = item.defaultValue?.replace(/^'(?<v>.*)'$/u, '$<v>');
  let value = castDefault(item, written);
  if (value !== null && value !== undefined) return value;
  item.jsdoctags.forEach(({ tagName, comment }) => {
    const names = ['default', 'defaultvalue'].includes(tagName.escapedText);
    if (names && comment !== undefined) value = unwrapHtml(comment);
  });
  return value;
}

/** A default as the table shows it. */
function shownDefault(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function signature(item: Member): string {
  const args = item.args?.map(
    (a) => `${String(a.name)}${a.optional === true ? '?' : ''}: ${String(a.type)}`,
  );
  return `(${args?.join(', ') ?? ''}) => ${String(item.returnType)}`;
}

/** Storybook's `extractArgTypesFromData`: the entry's members as rows, grouped by section. */
function argTypesFromCompodoc(entry: Entry, json: Documentation): ArgTypes {
  const directive = entry.type === 'component' || entry.type === 'directive';
  const keys = directive
    ? (['propertiesClass', 'methodsClass', 'inputsClass', 'outputsClass'] as const)
    : (['properties', 'methods'] as const);
  const inputLines = new Map(entry.inputsClass.map((i) => [i.name, i.line]));
  // Compodoc lists a `model()` as an input and an output of the same name on the same line
  const models = directive
    ? entry.outputsClass.filter((o) => o.line !== undefined && inputLines.get(o.name) === o.line)
    : [];
  const modelNames = new Set<string>(models.map((m) => m.name));
  const sections = new Map<string, ArgType[]>();
  const add = (section: string, row: ArgType): void => {
    sections.set(section, [...(sections.get(section) ?? []), row]);
  };
  keys.forEach((key) => {
    entry[key].forEach((item) => {
      const { name } = item;
      const method = item.args !== undefined;
      const section = sectionOf(key, item);
      if (key === 'outputsClass' && modelNames.has(name)) return;
      const value = method ? undefined : defaultOf(item);
      const typed = !method && (section === 'inputs' || section === 'properties');
      const type = typed ? typeOf(item, value, json) : { name: 'other', value: 'void' };
      const summary = method ? signature(item) : item.type;
      const shown = shownDefault(value);
      add(section, {
        name,
        description: item.rawdescription ?? item.description ?? '',
        type: {
          ...(typeof type === 'object' ? type : { name: 'other' }),
          required: !method && item.required !== false && item.optional !== true,
        },
        ...(section === 'outputs' ? { action: name } : {}),
        table: {
          category: section,
          ...(summary === undefined ? {} : { type: { summary } }),
          ...(shown === undefined ? {} : { defaultValue: { summary: shown } }),
        },
      });
    });
  });
  models.forEach((item) => {
    const name = `${item.name}Change`;
    add('outputs', {
      name,
      description: item.rawdescription ?? item.description ?? '',
      type: { name: 'other', value: 'void', required: false },
      action: name,
      table: {
        category: 'outputs',
        type: { summary: `(e: ${String(item.type)}) => void` },
      },
    });
  });
  return Object.fromEntries(
    SECTIONS.flatMap((s) => sections.get(s) ?? []).map((row) => [row.name ?? '', row]),
  );
}

/** `extractArgTypes` of the Angular renderer. */
export function argTypesFor(component: unknown): ArgTypes | undefined {
  const json = documentationOf(Reflect.get(globalThis, KEY));
  // a production build shortens class names: the docgen the plugin hangs on the class keeps it
  const docgen: unknown =
    typeof component === 'function' ? Reflect.get(component, '__docgenInfo') : undefined;
  const written = isRecord(docgen) ? stringOr(docgen['displayName']) : undefined;
  const name = written ?? (typeof component === 'function' ? component.name : '');
  const entry = json === undefined || name === '' ? undefined : entryOf(name, json);
  if (json !== undefined && entry !== undefined) return argTypesFromCompodoc(entry, json);
  return argTypesFromDocgen(component);
}

/**
 * Arg types of an Angular class. From the docgen the Angular plugin made from its source
 * (angular/docgen.ts), or, for a project that calls `setCompodocJson(docJson)` in its preview
 * file as with Storybook, from Compodoc's `documentation.json`, read the way
 * `@storybook/angular` reads it (its `extractArgTypes`).
 */
import { argTypesFromDocgen } from '../docgen/argTypes';
import { isRecord, stringOr } from '../guards';
import type { ArgType, ArgTypes } from '../types';

type Json = Record<string, unknown>;
const KEY = '__STORYBOOK_COMPODOC_JSON__';

/** Storybook's `setCompodocJson`: hands over Compodoc's output (`documentation.json`). */
export function setCompodocJson(json: unknown): void {
  Reflect.set(globalThis, KEY, json);
}

const compodocJson = (): Json | undefined => {
  const json: unknown = Reflect.get(globalThis, KEY);
  return isRecord(json) ? json : undefined;
};

const rows = (value: unknown): Json[] =>
  Array.isArray(value) ? value.filter((v) => isRecord(v)) : [];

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

function sectionOf(key: string, item: Json): string {
  if (key === 'methodsClass' || key === 'methods') return 'methods';
  if (key === 'inputsClass') return 'inputs';
  if (key === 'outputsClass') return 'outputs';
  const decorators = new Set(rows(item['decorators']).map((d) => d['name']));
  return QUERY_SECTIONS.find(([name]) => decorators.has(name))?.[1] ?? 'properties';
}

function findEntry(name: string, json: Json): Json | undefined {
  for (const group of ['components', 'directives', 'pipes', 'injectables', 'classes']) {
    const found = rows(json[group]).find((c) => c['name'] === name);
    if (found !== undefined) return found;
  }
  return undefined;
}

function misc(json: Json, group: 'typealiases' | 'enumerations', name: unknown): Json | undefined {
  const all = isRecord(json['miscellaneous']) ? json['miscellaneous'][group] : undefined;
  return rows(all).find((x) => x['name'] === name);
}

function enumValues(type: unknown, json: Json): unknown[] | undefined {
  const childs = misc(json, 'enumerations', type)?.['childs'];
  if (Array.isArray(childs) && childs.every((c) => isRecord(c) && Boolean(c['value'])))
    return childs.map((c: unknown) => (isRecord(c) ? c['value'] : undefined));
  if (typeof type !== 'string' || !type.includes('|')) return undefined;
  try {
    return type.split('|').map((v): unknown => JSON.parse(v.trim()));
  } catch {
    return undefined;
  }
}

function resolveAlias(type: string, json: Json, seen = new Set<string>()): string {
  const alias = seen.has(type) ? undefined : misc(json, 'typealiases', type);
  if (alias === undefined) return type;
  seen.add(type);
  return resolveAlias(stringOr(alias['rawtype'], type), json, seen);
}

function typeOf(item: Json, value: unknown, json: Json): ArgType['type'] {
  const fromValue =
    Boolean(value) || ['number', 'boolean', 'string'].includes(typeof value) ? typeof value : null;
  const type = stringOr(item['type']) ?? fromValue;
  if (type === 'string' || type === 'boolean' || type === 'number') return { name: type };
  if (type === null || type === '') return { name: 'other', value: 'void' };
  const values = enumValues(resolveAlias(type, json), json);
  return values === undefined
    ? { name: 'other', value: 'empty-enum' }
    : { name: 'enum', value: values };
}

function castDefault(item: Json, text: string | undefined): unknown {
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

const unwrapHtml = (html: unknown): string =>
  new DOMParser().parseFromString(String(html), 'text/html').body.textContent;

function defaultOf(item: Json): unknown {
  const written = stringOr(item['defaultValue'])?.replace(/^'(?<v>.*)'$/u, '$<v>');
  let value = castDefault(item, written);
  if (value !== null && value !== undefined) return value;
  for (const tag of rows(item['jsdoctags'])) {
    const name = isRecord(tag['tagName']) ? tag['tagName']['escapedText'] : undefined;
    if (name === 'default' || name === 'defaultvalue') value = unwrapHtml(tag['comment']);
  }
  return value;
}

/** A default as the table shows it. */
function shownDefault(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function signature(item: Json): string {
  const args = rows(item['args']).map(
    (a) => `${String(a['name'])}${a['optional'] === true ? '?' : ''}: ${String(a['type'])}`,
  );
  return `(${args.join(', ')}) => ${String(item['returnType'])}`;
}

/** Storybook's `extractArgTypesFromData`: the entry's members as rows, grouped by section. */
export function argTypesFromCompodoc(entry: Json, json: Json): ArgTypes {
  const directive = entry['type'] === 'component' || entry['type'] === 'directive';
  const keys = directive
    ? ['propertiesClass', 'methodsClass', 'inputsClass', 'outputsClass']
    : ['properties', 'methods'];
  const inputLines = new Map(rows(entry['inputsClass']).map((i) => [i['name'], i['line']]));
  // Compodoc lists a `model()` as an input and an output of the same name on the same line
  const models = directive
    ? rows(entry['outputsClass']).filter(
        (o) => o['line'] !== undefined && inputLines.get(o['name']) === o['line'],
      )
    : [];
  const modelNames = new Set(models.map((m) => m['name']));
  const sections = new Map<string, ArgType[]>();
  const add = (section: string, row: ArgType): void => {
    sections.set(section, [...(sections.get(section) ?? []), row]);
  };
  for (const key of keys) {
    for (const item of rows(entry[key])) {
      const name = String(item['name']);
      const method = item['args'] !== undefined;
      const section = sectionOf(key, item);
      if (key === 'outputsClass' && modelNames.has(name)) continue;
      const value = method ? undefined : defaultOf(item);
      const typed = !method && (section === 'inputs' || section === 'properties');
      const type = typed ? typeOf(item, value, json) : { name: 'other', value: 'void' };
      const summary = method ? signature(item) : stringOr(item['type']);
      const shown = shownDefault(value);
      add(section, {
        name,
        description: stringOr(item['rawdescription'], stringOr(item['description'], '')),
        type: {
          ...(typeof type === 'object' ? type : { name: 'other' }),
          required: !method && item['required'] !== false && item['optional'] !== true,
        },
        ...(section === 'outputs' ? { action: name } : {}),
        table: {
          category: section,
          ...(summary === undefined ? {} : { type: { summary } }),
          ...(shown === undefined ? {} : { defaultValue: { summary: shown } }),
        },
      });
    }
  }
  for (const item of models) {
    const name = `${String(item['name'])}Change`;
    add('outputs', {
      name,
      description: stringOr(item['rawdescription'], stringOr(item['description'], '')),
      type: { name: 'other', value: 'void', required: false },
      action: name,
      table: {
        category: 'outputs',
        type: { summary: `(e: ${String(item['type'])}) => void` },
      },
    });
  }
  return Object.fromEntries(
    SECTIONS.flatMap((s) => sections.get(s) ?? []).map((row) => [row.name ?? '', row]),
  );
}

/** `extractArgTypes` of the Angular renderer. */
export function argTypesFor(component: unknown): ArgTypes | undefined {
  const json = compodocJson();
  // a production build shortens class names: the docgen the plugin hangs on the class keeps it
  const docgen: unknown =
    typeof component === 'function' ? Reflect.get(component, '__docgenInfo') : undefined;
  const written = isRecord(docgen) ? stringOr(docgen['displayName']) : undefined;
  const name = written ?? (typeof component === 'function' ? component.name : '');
  const entry = json === undefined || name === '' ? undefined : findEntry(name, json);
  if (json !== undefined && entry !== undefined) return argTypesFromCompodoc(entry, json);
  return argTypesFromDocgen(component);
}

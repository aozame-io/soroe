/**
 * Docgen for Angular components and directives, read from their source: inputs, outputs,
 * properties, methods and queries, as the rows Storybook makes from Compodoc's output (the same
 * categories, in the same order). Signal APIs (`input()`, `output()`, `model()`, `viewChild()`)
 * and decorators are both read. A base class in the project gives its members too.
 */
import { sbType } from '../../shared/docgen/argTypes';
import { describeType } from '../../shared/docgen/source';
import type { ArgType, ArgTypes } from '../../shared/types';
import { blankedOf, classMembers, findClass, parentNames, type Raw } from '../docgen/classSource';
import { aliasText, withConstValues } from '../docgen/constValues';
import { locate, type FileCtx } from '../docgen/declarations';
import { enumDefault, enumType } from '../docgen/enums';
import { jsDoc } from '../docgen/jsDoc';
import { splitAtCommas, type ComponentDocInfo, type DocgenType } from '../docgen/types';
import { aliasOf, bindingName, signalCall, type AngularClass } from './jit';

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

const QUERIES: Readonly<Record<string, string>> = {
  ViewChild: 'view child',
  ViewChildren: 'view children',
  ContentChild: 'content child',
  ContentChildren: 'content children',
  viewChild: 'view child',
  viewChildren: 'view children',
  contentChild: 'content child',
  contentChildren: 'content children',
};

/** Called by Angular, not by the component's users. */
const LIFECYCLE = new Set([
  'constructor',
  'ngOnChanges',
  'ngOnInit',
  'ngDoCheck',
  'ngAfterContentInit',
  'ngAfterContentChecked',
  'ngAfterViewInit',
  'ngAfterViewChecked',
  'ngOnDestroy',
  'writeValue',
  'registerOnChange',
  'registerOnTouched',
  'setDisabledState',
]);

const PRIMITIVE = new Set(['string', 'number', 'boolean', 'any', 'unknown', 'object']);

/** The type an initializer shows when nothing is declared. */
function inferred(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (/^['"`]/u.test(value)) return 'string';
  if (/^-?[\d.]/u.test(value)) return 'number';
  if (/^(?:true|false)$/u.test(value)) return 'boolean';
  return /^new\s+(?<c>[\w$.]+(?:<[\s\S]*>)?)\s*\(/u.exec(value)?.groups?.['c'];
}

/** A type as written, with a name looked up: an alias by what it stands for, an `enum` by its values. */
function described(text: string, ctx: FileCtx): DocgenType {
  const values = withConstValues(text, ctx);
  if (values !== text) return { ...describeType(values), raw: text };
  const type = describeType(text);
  if (!/^[\w$]+$/u.test(type.name) || PRIMITIVE.has(type.name) || type.name === 'enum') return type;
  const alias = aliasText(type.name, ctx);
  if (alias !== undefined) {
    const behind = describeType(alias);
    // the alias's own name stays what the table shows
    return behind.name === 'enum' || PRIMITIVE.has(behind.name) ? { ...behind, raw: text } : type;
  }
  return enumType(type, ctx);
}

const unquoted = (text: string): string => text.replace(/^'(?<inner>.*)'$/u, '$<inner>');

type Row = { section: string; name: string; row: ArgType; accessor: boolean };

function row(
  section: string,
  name: string,
  member: Raw,
  ctx: FileCtx,
  more: {
    type?: string | undefined;
    value?: string | undefined;
    required?: boolean;
    summary?: string;
  },
): Row {
  const doc = jsDoc(ctx.src, member.at);
  const typed = section === 'inputs' || section === 'properties';
  const text = more.type ?? inferred(more.value);
  const type = typed && text !== undefined ? described(text, ctx) : undefined;
  const written = more.value ?? doc.tags['default']?.[0] ?? doc.tags['defaultvalue']?.[0];
  const shown =
    written === undefined || /^(?:undefined|null)$/u.test(written)
      ? undefined
      : unquoted(type === undefined ? written : enumDefault(type, written));
  const summary = more.summary ?? type?.raw ?? text;
  return {
    section,
    name,
    accessor: member.modifiers.has('get') || member.modifiers.has('set'),
    row: {
      name,
      ...(doc.description === '' ? {} : { description: doc.description }),
      type: {
        ...(type === undefined ? { name: 'other', value: 'void' } : sbType(type)),
        required: more.required ?? false,
      },
      ...(section === 'outputs' ? { action: name } : {}),
      ...(typed ? {} : { control: false }),
      table: {
        category: section,
        ...(summary === undefined ? {} : { type: { summary } }),
        ...(shown === undefined || !typed ? {} : { defaultValue: { summary: shown } }),
      },
    },
  };
}

/** `@Input({ required: true, alias: 'x' })` / `@Input('x')`. */
function decoratorOptions(args: string): { alias: string | undefined; required: boolean } {
  const text = args.trim();
  const bare = /^(?<q>['"`])(?<name>[^'"`]*)\k<q>$/u.exec(text)?.groups?.['name'];
  return { alias: bare ?? aliasOf(text), required: /\brequired\s*:\s*true\b/u.test(text) };
}

const hidden = (member: Raw): boolean =>
  member.name.startsWith('#') ||
  member.modifiers.has('private') ||
  member.modifiers.has('protected') ||
  member.modifiers.has('static');

/** The first type argument of `EventEmitter<string>` / `new EventEmitter<string>()`. */
const emitted = (text: string | undefined): string =>
  /<(?<t>[\s\S]*)>/u.exec(text ?? '')?.groups?.['t']?.trim() ?? 'void';

function signalRows(member: Raw, ctx: FileCtx): Row[] | undefined {
  const call = signalCall(member.value);
  if (call === undefined) return undefined;
  const query = QUERIES[call.fn];
  if (query !== undefined) return [row(query, member.name, member, ctx, {})];
  const name = bindingName(member, call);
  if (call.fn === 'output' || call.fn === 'outputFromObservable')
    return [
      row('outputs', name, member, ctx, {
        summary: `OutputEmitterRef<${call.typeArgs === '' ? 'void' : call.typeArgs}>`,
      }),
    ];
  const value = call.required ? undefined : call.args[0];
  const type =
    (call.typeArgs === '' ? undefined : splitAtCommas(call.typeArgs)[0]) ?? inferred(value);
  const input = row('inputs', name, member, ctx, { type, value, required: call.required });
  if (call.fn === 'input') return [input];
  return [
    input,
    row('outputs', `${name}Change`, member, ctx, { summary: `(e: ${type ?? 'unknown'}) => void` }),
  ];
}

/** The type a member declares; a setter's is its parameter's. */
const declared = (member: Raw): string | undefined =>
  member.type ?? /:\s*(?<t>[\s\S]+)$/u.exec(member.params ?? '')?.groups?.['t'];

function memberRows(member: Raw, ctx: FileCtx): Row[] {
  // As Compodoc: a member marked `@ignore` is not documented
  if (jsDoc(ctx.src, member.at).tags['ignore'] !== undefined) return [];
  const names = new Map(member.decorators.map((d) => [d.name.replace(/^.*\./u, ''), d.args]));
  const input = names.get('Input');
  if (input !== undefined) {
    const { alias, required } = decoratorOptions(input);
    // a setter's parameter is the input's type
    const type = declared(member);
    return [
      row('inputs', alias ?? member.name, member, ctx, { type, value: member.value, required }),
    ];
  }
  const output = names.get('Output');
  if (output !== undefined) {
    const { alias } = decoratorOptions(output);
    return [
      row('outputs', alias ?? member.name, member, ctx, {
        summary: `EventEmitter<${emitted(member.type ?? member.value)}>`,
      }),
    ];
  }
  const query = Object.entries(QUERIES).find(([decorator]) => names.has(decorator));
  if (query !== undefined)
    return [row(query[1], member.name, member, ctx, { summary: member.type ?? 'unknown' })];
  const signal = signalRows(member, ctx);
  if (signal !== undefined) return signal;
  if (hidden(member) || LIFECYCLE.has(member.name)) return [];
  if (member.modifiers.has('get') || member.modifiers.has('set'))
    return [row('properties', member.name, member, ctx, { type: declared(member) })];
  if (member.params !== undefined)
    return [
      row('methods', member.name, member, ctx, {
        summary: `(${member.params.replaceAll(/\s+/gu, ' ').trim()}) => ${member.type ?? 'void'}`,
      }),
    ];
  return [row('properties', member.name, member, ctx, { type: member.type, value: member.value })];
}

/** The rows of a class body and, before them, of the base classes found in the project. */
function classRows(body: [number, number], heritage: string, ctx: FileCtx, depth = 0): Row[] {
  const { code } = blankedOf(ctx);
  const own = classMembers(ctx.src, code, body[0], body[1]).flatMap((m) => memberRows(m, ctx));
  if (depth > 4) return own;
  const inherited = parentNames(heritage).flatMap((name) => {
    const parent = locate(name, ctx, (n, c) => {
      const found = c.path.includes('/node_modules/') ? undefined : findClass(n, c);
      return found === undefined ? undefined : { found, c };
    });
    return parent === undefined
      ? []
      : classRows([parent.found.from, parent.found.to], parent.found.heritage, parent.c, depth + 1);
  });
  return [...inherited, ...own];
}

/**
 * A getter and a setter are one row: the one with `@Input()`, or else the first. The type is
 * taken from the other when only that one declares it.
 */
function accessorRow(first: Row, second: Row): Row {
  const [kept, other] =
    second.section === 'inputs' && first.section !== 'inputs' ? [second, first] : [first, second];
  if (kept.row.table?.type !== undefined || other.row.table?.type === undefined) return kept;
  const required = typeof kept.row.type === 'object' && kept.row.type.required === true;
  const type =
    typeof other.row.type === 'object' ? { ...other.row.type, required } : other.row.type;
  const table = { ...kept.row.table, type: other.row.table.type };
  return { ...kept, row: { ...kept.row, ...(type === undefined ? {} : { type }), table } };
}

/** The docgen of one Angular class of `ctx`. */
export function angularInfo(cls: AngularClass, ctx: FileCtx): ComponentDocInfo | undefined {
  const rows = new Map<string, Row>();
  // a later declaration of the same name wins: the class's own over its base's
  classRows(cls.body, cls.heritage, ctx).forEach((found) => {
    const before = rows.get(found.name);
    if (!found.accessor || before?.accessor !== true) rows.set(found.name, found);
    else rows.set(found.name, accessorRow(before, found));
  });
  const argTypes: ArgTypes = Object.fromEntries(
    SECTIONS.flatMap((section) => [...rows.values()].filter((r) => r.section === section)).map(
      (r) => [r.name, r.row],
    ),
  );
  const { description } = jsDoc(ctx.src, cls.at);
  if (description === '' && Object.keys(argTypes).length === 0) return undefined;
  return { displayName: cls.name, description, argTypes };
}

/** Code that hangs each component's and directive's docgen on its class (`__docgenInfo`). */
export function angularDocgen(source: string, path: string, classes: AngularClass[]): string {
  const ctx: FileCtx = { path, src: source, depth: 0 };
  return classes
    .filter((cls) => cls.kind === 'Component' || cls.kind === 'Directive')
    .flatMap((cls) => {
      const info = angularInfo(cls, ctx);
      return info === undefined ? [] : [`${cls.name}.__docgenInfo = ${JSON.stringify(info)};`];
    })
    .join('\n');
}

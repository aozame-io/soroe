/** A custom element class's fields, accessors, methods and attributes, in manifest form. */
import type { CemAttribute, CemItem, CemMember, CemParameter } from '../../shared/docgen/cem';
import { isArrow, matching, splitMembers, splitTop, squash } from '../../shared/docgen/source';
import { blank } from './blank';
import { valueEnd, type ClassText, type Raw } from './classSource';
import { aliasText, withConstValues } from './constValues';
import type { FileCtx } from './declarations';
import { jsDoc } from './jsDoc';

/** Called by the browser or by Lit, not by the element's users. */
const LIFECYCLE = new Set([
  'constructor',
  'connectedCallback',
  'disconnectedCallback',
  'attributeChangedCallback',
  'adoptedCallback',
  'formAssociatedCallback',
  'formDisabledCallback',
  'formResetCallback',
  'formStateRestoreCallback',
  'render',
  'createRenderRoot',
  'requestUpdate',
  'performUpdate',
  'scheduleUpdate',
  'shouldUpdate',
  'willUpdate',
  'update',
  'updated',
  'firstUpdated',
  'getUpdateComplete',
]);

const isLiteral = (text: string): boolean =>
  /^(?:-?[\d.][\w.]*|true|false|null|(?<q>['"])(?:\\.|(?!\k<q>)[^\\])*\k<q>|`[^`$]*`)$/u.test(text);

/** A default worth showing: a literal, an array or an object. */
const isPrintable = (text: string): boolean => isLiteral(text) || /^[[{]/u.test(text);

/** The type an initializer shows. */
function inferredType(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const cast = /\bas\s+(?!const\b)(?<t>[\w$<>[\]|'" ]+)$/u.exec(value)?.groups?.['t'];
  if (cast !== undefined) return cast.trim();
  if (/^['"`]/u.test(value)) return 'string';
  if (/^-?[\d.]/u.test(value)) return 'number';
  if (/^(?:true|false)$|^!/u.test(value)) return 'boolean';
  if (value.startsWith('[')) return 'array';
  if (value.startsWith('{')) return 'object';
  return /^new\s+(?<c>[\w$]+(?:<[^()]*>)?)/u.exec(value)?.groups?.['c'];
}

/** `{ type: Number, attribute: 'max-count' }` → its entries. */
function options(text: string): Map<string, string> {
  const t = text.trim();
  if (!t.startsWith('{')) return new Map();
  return new Map(
    splitMembers(t.slice(1, matching(t, 0))).flatMap(({ part }): [string, string][] => {
      const m = /^\s*(?<k>[\w$]+)\s*:\s*(?<v>[\s\S]+?)\s*$/u.exec(part)?.groups;
      return m === undefined ? [] : [[m['k'] ?? '', m['v'] ?? '']];
    }),
  );
}

const CONVERTED: Record<string, string> = {
  String: 'string',
  Number: 'number',
  Boolean: 'boolean',
  Array: 'array',
  Object: 'object',
};

export const unquoted = (text: string | undefined): string | undefined =>
  /^(?<q>['"`])(?<s>.*)\k<q>$/u.exec(text?.trim() ?? '')?.groups?.['s'];

/** A type with the project's aliases looked up (`Tone | undefined` → `'info' | 'warning'`). */
function expanded(type: string, ctx: FileCtx, depth = 0): string {
  if (depth > 5 || isArrow(type)) return type;
  return splitTop(withConstValues(type, ctx), '|')
    .map((part) => {
      if (!/^[A-Z][\w$]*(?:\[\])?$/u.test(part)) return part;
      const name = part.replace('[]', '');
      const text = aliasText(name, { ...ctx, depth: 0 });
      if (text === undefined) return part;
      const inner = expanded(squash(text).replace(/^\|\s*/u, ''), ctx, depth + 1);
      return part === name ? inner : `(${inner})[]`;
    })
    .join(' | ');
}

function typed(text: string | undefined, ctx: FileCtx): Pick<CemItem, 'type' | 'parsedType'> {
  if (text === undefined || text === '') return {};
  const type = squash(text);
  // `x?: T | undefined` is T, as Storybook shows it
  const shown = isArrow(type)
    ? type
    : splitTop(type, '|')
        .filter((p) => p !== 'undefined')
        .join(' | ');
  const parsed = expanded(shown, ctx);
  return { type: { text: shown }, ...(parsed === shown ? {} : { parsedType: { text: parsed } }) };
}

export type Doc = ReturnType<typeof jsDoc>;

export function docFields(doc: Doc): Pick<CemItem, 'description' | 'deprecated' | 'summary'> {
  const deprecated = doc.tags['deprecated']?.[0];
  return {
    ...(doc.description === '' ? {} : { description: doc.description }),
    ...(doc.tags['summary']?.[0] === undefined ? {} : { summary: doc.tags['summary'][0] }),
    ...(deprecated === undefined ? {} : { deprecated: deprecated === '' ? true : deprecated }),
  };
}

function privacyOf(raw: Raw, doc: Doc): string | undefined {
  if (raw.modifiers.has('private') || 'private' in doc.tags || 'internal' in doc.tags)
    return 'private';
  return raw.modifiers.has('protected') || 'protected' in doc.tags ? 'protected' : undefined;
}

function parameters(text: string): CemParameter[] {
  return splitMembers(text.replaceAll('\n', ' ')).flatMap(({ part }): CemParameter[] => {
    const g =
      /^\s*(?:(?:public|private|readonly)\s+)*(?<rest>\.\.\.)?(?<name>[\w$]+|\{[\s\S]*?\}|\[[\s\S]*?\])\s*(?<opt>\?)?\s*(?::\s*(?<type>(?:=>|[^=])+))?(?:=(?<value>[\s\S]+))?$/u.exec(
        part,
      )?.groups;
    if (g === undefined) return [];
    const value = g['value']?.trim();
    const type = g['type']?.trim() ?? inferredType(value);
    return [
      {
        name: squash(g['name'] ?? ''),
        ...(g['rest'] === undefined ? {} : { rest: true }),
        ...(g['opt'] === undefined ? {} : { optional: true }),
        ...(type === undefined ? {} : { type: { text: squash(type) } }),
        ...(value === undefined ? {} : { default: value }),
      },
    ];
  });
}

/** `this.x = value` in the constructor, with the comment above each (how JavaScript classes type). */
function assignments(body: string): Map<string, { value: string; doc: Doc }> {
  const { code } = blank(body);
  const out = new Map<string, { value: string; doc: Doc }>();
  [...code.matchAll(/(?<![\w$.])this\.(?<name>[\w$]+)\s*=(?![=>])/gu)].forEach((m) => {
    const from = m.index + m[0].length;
    const value = body.slice(from, valueEnd(code, from, code.length - 1, false)).trim();
    out.set(m.groups?.['name'] ?? '', { value, doc: jsDoc(body, m.index) });
  });
  return out;
}

/** `{type}` of a JSDoc `@type` tag. */
function jsType(doc: Doc | undefined): string | undefined {
  const text = doc?.tags['type']?.[0];
  return text?.startsWith('{') === true ? text.slice(1, matching(text, 0)).trim() : undefined;
}

type Built = { members: CemMember[]; attributes: CemAttribute[] };

/** Fields, accessors, methods and attributes of a class body. */
export function readMembers(cls: ClassText, raws: Raw[]): Built {
  const { ctx } = cls;
  const constructed = assignments(raws.find((r) => r.name === 'constructor')?.body ?? '{}');
  const fields = new Map<string, CemMember>();
  const methods = new Map<string, CemMember>();
  const attributes = new Map<string, CemAttribute>();

  const reactive = (name: string, opts: Map<string, string>): void => {
    const attribute = opts.get('attribute');
    if (attribute === 'false' || opts.get('state') === 'true') return;
    const attr = unquoted(attribute) ?? name;
    attributes.set(attr, { name: attr, fieldName: name });
  };
  const setField = (name: string, next: Partial<CemMember>): void => {
    const known = fields.get(name);
    const defined = Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined));
    fields.set(name, { ...known, ...defined, name, kind: 'field' });
  };

  raws.forEach((raw) => {
    if (raw.modifiers.has('static') || raw.name === 'constructor') return;
    const doc = jsDoc(ctx.src, raw.at);
    const accessor = raw.modifiers.has('get') || raw.modifiers.has('set');
    if (raw.params !== undefined && !accessor) {
      // an overload without a body comes before the implementation: the first one is shown
      if (LIFECYCLE.has(raw.name) || methods.has(raw.name)) return;
      const result = raw.type ?? (raw.modifiers.has('async') ? 'Promise<void>' : 'void');
      methods.set(raw.name, {
        kind: 'method',
        name: raw.name,
        ...docFields(doc),
        privacy: privacyOf(raw, doc),
        parameters: parameters(raw.params),
        return: { type: { text: squash(result) } },
      });
      return;
    }
    const lit = raw.decorators.find((d) => d.name === 'property');
    const opts = options(lit?.args ?? '');
    if (lit !== undefined) reactive(raw.name, opts);
    const inCtor = constructed.get(raw.name);
    const setter = raw.modifiers.has('set');
    const value =
      raw.value === undefined ? inCtor?.value : isLiteral(raw.value) ? raw.value : undefined;
    setField(raw.name, {
      ...docFields(doc),
      ...typed(
        (setter ? parameters(raw.params ?? '')[0]?.type?.text : raw.type) ??
          jsType(doc) ??
          inferredType(raw.value) ??
          CONVERTED[opts.get('type') ?? ''],
        ctx,
      ),
      default: value !== undefined && isPrintable(value) ? value : undefined,
      privacy: privacyOf(raw, doc),
      readonly:
        raw.modifiers.has('readonly') ||
        (raw.modifiers.has('get') &&
          !raws.some((r) => r.name === raw.name && r.modifiers.has('set')))
          ? true
          : undefined,
    });
  });

  // `static properties = { … }` or `static get properties() { return { … } }`
  const statics = raws.find((r) => r.name === 'properties' && r.modifiers.has('static'));
  const list =
    statics?.value ??
    (statics?.body === undefined
      ? undefined
      : /\breturn\s*(?<o>\{[\s\S]*\})/u.exec(statics.body)?.groups?.['o']);
  const inner = list?.startsWith('{') === true ? list.slice(1, matching(list, 0)) : '';
  splitMembers(inner).forEach(({ part }) => {
    const lead = part.length - part.trimStart().length;
    const blankedPart = blank(part).code;
    const start = blankedPart.search(/\S/u);
    const m = /^(?:(?<name>[\w$]+)|(?<q>['"])(?<quoted>[^'"]+)\k<q>)\s*:\s*(?<v>[\s\S]*)$/u.exec(
      part.slice(Math.max(start, lead)).trim(),
    )?.groups;
    const name = m?.['name'] ?? m?.['quoted'];
    if (name === undefined) return;
    const opts = options(m?.['v'] ?? '');
    reactive(name, opts);
    const known = fields.get(name);
    const assigned = constructed.get(name);
    const own = jsDoc(part, Math.max(start, lead));
    const doc = own.description === '' && assigned !== undefined ? assigned.doc : own;
    const type =
      jsType(assigned?.doc) ??
      jsType(own) ??
      CONVERTED[opts.get('type') ?? ''] ??
      inferredType(assigned?.value);
    setField(name, {
      ...(known?.description === undefined ? docFields(doc) : {}),
      ...(known?.type === undefined ? typed(type, ctx) : {}),
      ...(assigned !== undefined && isPrintable(assigned.value) ? { default: assigned.value } : {}),
      ...(opts.get('state') === 'true' && name.startsWith('_') ? { privacy: 'private' } : {}),
    });
  });

  // `static observedAttributes = ['label']` of a class without Lit
  const observed = raws.find((r) => r.name === 'observedAttributes' && r.modifiers.has('static'));
  const names = /\[(?<l>[^\]]*)\]/u.exec(observed?.value ?? observed?.body ?? '')?.groups?.['l'];
  [...(names ?? '').matchAll(/['"](?<n>[^'"]+)['"]/gu)].forEach((m) => {
    const n = m.groups?.['n'] ?? '';
    if (!attributes.has(n))
      attributes.set(n, { name: n, ...(fields.has(n) ? { fieldName: n } : {}) });
  });
  return {
    members: [...fields.values(), ...methods.values()],
    attributes: [...attributes.values()],
  };
}

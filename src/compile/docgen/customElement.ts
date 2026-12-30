/**
 * Reads a custom element's class from its source into the shape of a Custom Elements Manifest, as
 * Storybook 11 does with @wc-toolkit/cem-generator: Lit's reactive properties (`@property()` or
 * `static properties`), plain fields and accessors, public methods, dispatched events, the class's
 * JSDoc tags (`@slot`, `@csspart`, `@cssprop`, `@fires`…), and what its base classes and mixins
 * declare. The text is read, nothing runs.
 */
import {
  withInherited,
  type CemCssProperty,
  type CemDeclaration,
  type CemItem,
} from '../../shared/docgen/cem';
import { matching } from '../../shared/docgen/source';
import { docFields, readMembers, unquoted, type Doc } from './classMembers';
import { blankedOf, classMembers, findClass, parentNames, type ClassText } from './classSource';
import { escapeRe, locate, type FileCtx } from './declarations';
import { jsDoc } from './jsDoc';

const PLATFORM = new Set(['LitElement', 'ReactiveElement', 'HTMLElement', 'T', 'Base']);

/** `{type} [name=default] - description` of a class's JSDoc tag. */
function tagItem(text: string): CemCssProperty {
  const type = text.startsWith('{') ? text.slice(1, matching(text, 0)).trim() : undefined;
  const rest = (type === undefined ? text : text.slice(matching(text, 0) + 1)).trim();
  const g =
    /^(?:\[\s*(?<opt>[^=\]\s]+)\s*(?:=\s*(?<value>[^\]]*))?\]|(?<name>(?!-\s|-$)\S+))?\s*(?:-(?:\s+|$))?(?<desc>[\s\S]*)$/u.exec(
      rest,
    )?.groups;
  const description = g?.['desc']?.trim() ?? '';
  return {
    name: g?.['opt'] ?? g?.['name'] ?? '',
    ...(description === '' ? {} : { description }),
    ...(type === undefined ? {} : { type: { text: type } }),
    ...(g?.['value'] === undefined ? {} : { default: g['value'].trim() }),
  };
}

const tagged = (doc: Doc, ...names: string[]): CemCssProperty[] =>
  names.flatMap((n) => doc.tags[n] ?? []).map((t) => tagItem(t));

const DISPATCH =
  /\bdispatchEvent\s*\(\s*new\s+(?<type>[\w$.]+)\s*(?:<[^()]*>)?\s*\(\s*(?<q>['"`])(?<name>[^'"`$]+)\k<q>/gu;

/** The events the class dispatches (`this.dispatchEvent(new CustomEvent('change'))`). */
function dispatched(cls: ClassText): CemItem[] {
  const { src } = cls.ctx;
  const { comments } = blankedOf(cls.ctx);
  const body = src.slice(cls.from, cls.to);
  return [...body.matchAll(DISPATCH)]
    .filter((m) => !comments.some(([a, b]) => cls.from + m.index >= a && cls.from + m.index < b))
    .map((m) => ({
      name: m.groups?.['name'] ?? '',
      type: { text: m.groups?.['type'] ?? 'Event' },
    }));
}

function eventsOf(cls: ClassText, doc: Doc): CemItem[] {
  const out = new Map<string, CemItem>();
  dispatched(cls).forEach((e) => {
    if (!out.has(e.name)) out.set(e.name, e);
  });
  tagged(doc, 'fires', 'event', 'emits').forEach((e) => {
    if (e.name === '') return;
    out.set(e.name, { ...e, type: e.type ?? out.get(e.name)?.type ?? { text: 'Event' } });
  });
  return [...out.values()];
}

const MAX_PARENTS = 12;

function declarationOf(cls: ClassText, depth: number): CemDeclaration {
  const { ctx } = cls;
  const { code } = blankedOf(ctx);
  const doc = jsDoc(ctx.src, cls.at);
  const { members, attributes } = readMembers(cls, classMembers(ctx.src, code, cls.from, cls.to));
  const own: CemDeclaration = {
    name: cls.name,
    ...docFields(doc),
    members,
    attributes: [
      ...attributes,
      ...tagged(doc, 'attr', 'attribute')
        .filter((a) => !attributes.some((b) => b.name === a.name))
        .flatMap((a) =>
          members.some((m) => m.name === a.name) ? [{ ...a, fieldName: a.name }] : [a],
        ),
    ],
    events: eventsOf(cls, doc),
    slots: tagged(doc, 'slot'),
    cssProperties: tagged(doc, 'cssprop', 'cssproperty').flatMap(({ type, ...p }) => [
      { ...p, syntax: type?.text },
    ]),
    cssParts: tagged(doc, 'csspart', 'part'),
    cssStates: tagged(doc, 'cssstate', 'state'),
  };
  if (depth > MAX_PARENTS) return own;
  const parents = parentNames(cls.heritage)
    .filter((n) => !PLATFORM.has(n) && n !== cls.name)
    .flatMap((n) => {
      const parent = locate(n, { ...ctx, depth: 0 }, findClass);
      return parent === undefined ? [] : [declarationOf(parent, depth + 1)];
    });
  return withInherited(own, parents);
}

const byName = (a: CemItem, b: CemItem): number => (a.name < b.name ? -1 : Number(a.name > b.name));

/** The declaration of the class `className` of `ctx` (or that `ctx` imports), registered as `tag`. */
export function elementDeclaration(
  tag: string,
  className: string,
  ctx: FileCtx,
): CemDeclaration | undefined {
  const cls = findClass(className, ctx) ?? locate(className, ctx, findClass);
  if (cls === undefined) return undefined;
  const d = declarationOf(cls, 0);
  return {
    ...d,
    tagName: tag,
    members: d.members.toSorted(byName),
    attributes: d.attributes.toSorted(byName),
    events: d.events.toSorted(byName),
    cssProperties: d.cssProperties.toSorted(byName),
  };
}

/** Tag → class name for the elements a file registers (`@customElement`, `customElements.define`). */
export function registeredTags(ctx: FileCtx): Map<string, string> {
  const out = new Map<string, string>();
  const { src } = ctx;
  if (!/customElement|@(?:element|tagname|tag)\b/iu.test(src)) return out;
  const tagOf = (literal: string): string | undefined =>
    unquoted(literal) ??
    unquoted(
      new RegExp(
        String.raw`\bconst\s+${escapeRe(literal)}\s*(?::[^=]+)?=\s*(?<v>['"\x60][^'"\x60]+['"\x60])`,
        'u',
      ).exec(src)?.groups?.['v'],
    );
  [
    ...src.matchAll(
      /@customElement\(\s*(?<tag>[^)\s]+)\s*\)(?:\s*@[\w$.]+(?:\([^)]*\))?|\s*\/\*[\s\S]*?\*\/|\s*\/\/[^\n]*)*\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+(?<name>[\w$]+)/gu,
    ),
  ].forEach((m) => {
    const tag = tagOf(m.groups?.['tag'] ?? '');
    if (tag !== undefined) out.set(tag, m.groups?.['name'] ?? '');
  });
  [
    ...src.matchAll(/\bcustomElements\s*\.\s*define\(\s*(?<tag>[^,\s]+)\s*,\s*(?<name>[\w$]+)/gu),
  ].forEach((m) => {
    const tag = tagOf(m.groups?.['tag'] ?? '');
    if (tag !== undefined && !out.has(tag)) out.set(tag, m.groups?.['name'] ?? '');
  });
  [
    ...src.matchAll(
      /\*\s*@(?:element|tagname|tag)\s+(?<tag>[a-z][\w.-]*-[\w.-]*)[\s\S]*?\*\/[\s\S]*?\bclass\s+(?<name>[\w$]+)/gu,
    ),
  ].forEach((m) => {
    const { tag = '', name = '' } = m.groups ?? {};
    if (!out.has(tag)) out.set(tag, name);
  });
  return out;
}

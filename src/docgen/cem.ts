/**
 * Custom Elements Manifests: what Storybook 11 documents a web component from. Either the
 * project's own (`customElements` in package.json, `customElementsManifest` of the framework) or
 * the same shape read from the element's source (customElement.ts). Here: finding a tag in a
 * manifest, with what its class inherits, and splitting a declaration into attributes,
 * properties, events, slots and CSS hooks.
 */
import { declarationOf, type Manifest } from './cemModel';

export type CemItem = {
  name: string;
  description?: string | undefined;
  summary?: string | undefined;
  deprecated?: boolean | string | undefined;
  type?: { text: string } | undefined;
  /** The type with the project's aliases looked up (`'info' | 'warning'` for `Tone`). */
  parsedType?: { text: string } | undefined;
  default?: string | undefined;
};

export type CemParameter = {
  name: string;
  optional?: boolean | undefined;
  rest?: boolean | undefined;
  type?: { text: string } | undefined;
  default?: string | undefined;
};

export type CemMember = CemItem & {
  kind?: 'field' | 'method' | undefined;
  privacy?: string | undefined;
  static?: boolean | undefined;
  readonly?: boolean | undefined;
  attribute?: string | undefined;
  parameters?: CemParameter[] | undefined;
  return?: { type?: { text: string } | undefined } | undefined;
};

export type CemAttribute = CemItem & { fieldName?: string | undefined };
export type CemCssProperty = CemItem & { syntax?: string | undefined };

export type CemDeclaration = {
  name: string;
  tagName?: string | undefined;
  description?: string | undefined;
  summary?: string | undefined;
  deprecated?: boolean | string | undefined;
  members: CemMember[];
  attributes: CemAttribute[];
  events: CemItem[];
  slots: CemItem[];
  cssProperties: CemCssProperty[];
  cssParts: CemItem[];
  cssStates: CemItem[];
};

const LISTS = [
  'members',
  'attributes',
  'events',
  'slots',
  'cssProperties',
  'cssParts',
  'cssStates',
] as const;

/** What an override takes from the member it overrides when it says nothing itself. */
const INHERITED = new Set([
  'description',
  'summary',
  'deprecated',
  'default',
  'type',
  'parsedType',
  'attribute',
  'fieldName',
]);

function mergeList(own: CemItem[], inherited: readonly CemItem[][]): CemItem[] {
  const items = new Map<string, CemItem>();
  own.forEach((item) => {
    if (!items.has(item.name)) items.set(item.name, item);
  });
  inherited.forEach((list) => {
    list.forEach((item) => {
      const mine = items.get(item.name);
      if (mine === undefined) items.set(item.name, item);
      else {
        const missing = Object.entries(item).filter(
          ([k, v]) => INHERITED.has(k) && v !== undefined && Reflect.get(mine, k) === undefined,
        );
        items.set(item.name, { ...mine, ...Object.fromEntries(missing) });
      }
    });
  });
  return [...items.values()];
}

/** `own` with what its mixins and its superclass declare (nearest first). */
export function withInherited(own: CemDeclaration, parents: CemDeclaration[]): CemDeclaration {
  if (parents.length === 0) return own;
  const lists = LISTS.map((key): [string, CemItem[]] => [
    key,
    mergeList(
      own[key],
      parents.map((p) => p[key]),
    ),
  ]);
  return { ...own, ...Object.fromEntries(lists) };
}

const pathKey = (path = ''): string => path.replace(/^\.?\//u, '');

/** The declaration of `tag` in a Custom Elements Manifest, with what it inherits inside it. */
export function manifestDeclaration(
  { modules }: Manifest,
  tag: string,
): CemDeclaration | undefined {
  const all = modules.flatMap(({ path, declarations }) =>
    declarations.map((found) => ({ ...found, path: pathKey(path) })),
  );
  type Entry = (typeof all)[number];
  const byName = (name: string, path: string): Entry | undefined =>
    all.find((e) => e.head.name === name && e.path === path);
  const definition = modules
    .flatMap(({ path, exports }) => exports.map((e) => ({ ...e, path })))
    .find((e) => e.kind === 'custom-element-definition' && e.name === tag);
  const target = definition?.declaration;
  const entry =
    all.find((e) => e.head.tagName === tag) ??
    (target === undefined
      ? undefined
      : byName(target.name, pathKey(target.module ?? definition?.path)));
  if (entry === undefined) return undefined;
  const flatten = (e: Entry, seen: readonly Entry[]): CemDeclaration => {
    const { mixins, superclass } = e.head;
    const parents = [...mixins, ...(superclass === undefined ? [] : [superclass])].flatMap(
      (ref): CemDeclaration[] => {
        if (ref.package !== undefined && ref.module === undefined) return [];
        const parent = byName(ref.name, ref.module === undefined ? e.path : pathKey(ref.module));
        return parent === undefined || seen.includes(parent)
          ? []
          : [flatten(parent, [...seen, parent])];
      },
    );
    return withInherited(declarationOf(e.raw), parents);
  };
  return { ...flatten(entry, [entry]), tagName: tag };
}

export type AttributeEntry = { attribute: CemAttribute; field?: CemMember | undefined };

/** What a component's users see of a declaration: public members, and attributes with their field. */
export type ElementApi = Omit<CemDeclaration, 'members' | 'attributes'> & {
  attributes: AttributeEntry[];
  fields: CemMember[];
  methods: CemMember[];
};

const isPublic = (m: CemMember): boolean =>
  m.privacy !== 'private' &&
  m.privacy !== 'protected' &&
  m.static !== true &&
  !m.name.startsWith('#');

export function elementApi(d: CemDeclaration): ElementApi {
  const fields = d.members.filter((m) => m.kind === 'field');
  return {
    ...d,
    attributes: d.attributes.flatMap((attribute) => {
      const field = fields.find((f) => f.name === attribute.fieldName);
      return field !== undefined && !isPublic(field) ? [] : [{ attribute, field }];
    }),
    fields: fields.filter(isPublic),
    methods: d.members.filter((m) => m.kind === 'method' && isPublic(m)),
  };
}

/** The attribute entry that sets `field`, if any. */
export const attributeOf = (field: CemMember, api: ElementApi): AttributeEntry | undefined =>
  api.attributes.find(
    (a) =>
      a.field === field || (a.attribute.fieldName === undefined && a.attribute.name === field.name),
  );

/** The type to read a control from: aliases looked up when the source reader could. */
export const typeText = (item: CemItem | CemParameter | undefined): string | undefined => {
  const parsed = item !== undefined && 'parsedType' in item ? item.parsedType?.text : undefined;
  const text = parsed ?? item?.type?.text;
  return text === undefined || text.trim() === '' ? undefined : text;
};

export const firstOf = <T, V>(
  sources: readonly T[],
  read: (source: T) => V | undefined,
): V | undefined => {
  // oxlint-disable-next-line no-restricted-syntax -- the first source that knows wins, and the rest are not read
  for (const s of sources) {
    const v = read(s);
    if (v !== undefined) return v;
  }
  return undefined;
};

export const nonEmpty = (text: string | undefined): string | undefined =>
  text === undefined || text.trim() === '' ? undefined : text.trim();

/** `strict: boolean, note?: string, ...rest: T[]` */
export const parametersText = (m: CemMember): string =>
  (m.parameters ?? [])
    .map(
      (p) =>
        `${p.rest === true ? '...' : ''}${p.name}${p.optional === true ? '?' : ''}${p.type === undefined ? '' : `: ${p.type.text}`}${p.default === undefined ? '' : ` = ${p.default}`}`,
    )
    .join(', ');

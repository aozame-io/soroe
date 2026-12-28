/**
 * Reads the manifest files (`manifests/components.json`, `manifests/docs.json`) into plain
 * components and docs pages, following their `$ref`s into `services/`. Takes the version-1 layout
 * Storybook 11 and soroe write, and the older inline one (no `$ref`s).
 */
import { COMPONENTS_MANIFEST, DOCS_MANIFEST } from '../manifest/paths';
import { Table } from '../model/lists';
import { read as readAs, readJson } from '../model/read';
import { DocgenModel, Entry, Names, PageModel, Reference, StoryModel } from './manifestModel';

export type Story = {
  id?: string | undefined;
  name: string;
  description?: string | undefined;
  summary?: string | undefined;
  snippet?: string | undefined;
};

export type DocEntry = {
  id: string;
  name: string;
  path?: string | undefined;
  title?: string | undefined;
  summary?: string | undefined;
  content?: string | undefined;
};

/** What a component's docgen says, for the parts named in `subcomponents` as for the component. */
export type Subcomponent = Record<string, unknown> & {
  name: string;
  description?: string | undefined;
  summary?: string | undefined;
  import?: string | undefined;
  apiDescription?: string | undefined;
  jsDocTags?: Record<string, string[]> | undefined;
  error?: { name: string; message: string } | undefined;
};

/** A component as the docs tools see it: its entry, docgen and stories in one object. */
export type Component = Record<string, unknown> & {
  id: string;
  name: string;
  description?: string | undefined;
  summary?: string | undefined;
  import?: string | undefined;
  apiDescription?: string | undefined;
  jsDocTags?: Record<string, string[]> | undefined;
  error?: { name: string; message: string } | undefined;
  /** The components its stories show with it, by name; `docs show` reads their docgen too. */
  subcomponentNames?: string[] | undefined;
  subcomponents?: Record<string, Subcomponent> | undefined;
  stories: Story[];
  docs?: Record<string, DocEntry> | undefined;
};

export type Catalog = { components: Component[]; docs: DocEntry[] };

/** Path (from the catalog's root, like `manifests/components.json`) → its text, if it exists. */
export type ManifestReader = (path: string) => Promise<string | undefined>;

function parse(source: string | undefined, path: string): Record<string, unknown> | undefined {
  if (source === undefined) return undefined;
  const found = readJson(Table, source);
  if (found === undefined) throw new Error(`${path} is not valid JSON, or no object`);
  return found;
}

/** An object as it is, and nothing of any other value. */
const table = (value: unknown): Record<string, unknown> => readAs(Table, value) ?? {};

/** A path that stays in the catalog's folder: no root, host or scheme, and no step up. */
const isInside = (path: string): boolean =>
  !/^[/\\]|^[a-z][a-z\d+.-]*:/iu.test(path) && !path.split(/[/\\]/u).includes('..');

/** Follows `{ $ref: '../services/x.json#/a/b' }` (relative to `manifests/`); other values as is. */
async function deref(value: unknown, read: ManifestReader): Promise<unknown> {
  const reference = readAs(Reference, value);
  if (reference === undefined) return value;
  const [file = '', pointer = ''] = reference.$ref.split('#');
  // the URL encodes what is not ASCII (`部品-button.json`); the reader takes the file's own name
  const path = decodeURIComponent(new URL(file, 'file:///manifests/').pathname.slice(1));
  // a catalog that is not ours wrote this: decoded, it must not name a place outside the catalog
  if (!isInside(path)) return undefined;
  let node: unknown = parse(await read(path), path);
  pointer
    .split('/')
    .filter(Boolean)
    .forEach((key) => {
      node = table(node)[decodeURIComponent(key.replaceAll('~1', '/').replaceAll('~0', '~'))];
    });
  return node;
}

async function docEntry(value: unknown, read: ManifestReader): Promise<DocEntry | undefined> {
  const entry = readAs(Entry, value);
  if (entry === undefined) return undefined;
  const mdx = readAs(PageModel, await deref(entry['mdx'], read));
  const page = { ...mdx, ...readAs(PageModel, entry) };
  return { ...page, id: entry.id, name: page.name ?? entry.id };
}

/** The keys that `DocgenModel` checks: a value that did not fit must not stay beside them. */
const UNCHECKED = {
  description: undefined,
  summary: undefined,
  import: undefined,
  apiDescription: undefined,
  jsDocTags: undefined,
  error: undefined,
};

/** The parts of a component's docgen that the tools print, checked. */
function described(value: Record<string, unknown>, name: string): Subcomponent {
  const docgen = readAs(DocgenModel, value);
  return { ...value, ...UNCHECKED, ...docgen, name: docgen?.name ?? name };
}

/** What to read of a catalog; everything by default. */
export type Want = {
  /** The stories of every component. */
  stories: boolean;
  /** The one entry to read whole; the others stay as they are in the lists. */
  entry?: string | undefined;
  /** A docs list that cannot be read counts as empty. */
  docsOptional?: boolean;
};

/** For the files that are not wanted: their values are missing. */
const skip: ManifestReader = () => Promise.resolve(undefined);

/** The reader for a docs page inside something read with `outer`. */
const readerOf = (
  page: unknown,
  outer: ManifestReader,
  reader: ManifestReader,
  want: Want | undefined,
): ManifestReader => (table(page)['id'] === want?.entry ? reader : outer);

async function component(
  value: unknown,
  reader: ManifestReader,
  want: Want | undefined,
): Promise<Component | undefined> {
  const entry = readAs(Entry, value);
  if (entry === undefined) return undefined;
  const { docgen, stories, docs, id, ...rest } = entry;
  const read = want === undefined || want.entry === id ? reader : skip;
  const [gen, storyDocs] = await Promise.all([
    deref(docgen, read),
    deref(stories, want?.stories === true ? reader : read),
  ]);
  const merged: Record<string, unknown> = { ...table(gen), ...rest };
  const storyFile = readAs(Table, storyDocs);
  const storyList = storyFile === undefined ? stories : storyFile['stories'];
  merged['import'] ??= storyFile?.['import'];
  const rawStories = Array.isArray(storyList) ? storyList : Object.values(table(storyList));
  const pages = await Promise.all(
    Object.values(table(docs)).map((d) => docEntry(d, readerOf(d, read, reader, want))),
  );
  const found = pages.filter((p) => p !== undefined);
  const subs = Object.entries(table(merged['subcomponents'])).map(
    ([k, v]) => [k, described(table(v), k)] as const,
  );
  const names = merged['subcomponentNames'];
  return {
    ...described(merged, id),
    id,
    subcomponentNames: names === undefined ? subs.map(([name]) => name) : readAs(Names, names),
    subcomponents: subs.length > 0 ? Object.fromEntries(subs) : undefined,
    stories: rawStories.map((s) => readAs(StoryModel, s)).filter((s) => s !== undefined),
    docs: found.length > 0 ? Object.fromEntries(found.map((d) => [d.id, d])) : undefined,
  };
}

/** The components and docs pages of a catalog, from its manifest files. */
export async function loadCatalog(read: ManifestReader, want?: Want): Promise<Catalog> {
  const [componentsText, docsText] = await Promise.all([
    read(COMPONENTS_MANIFEST),
    want?.docsOptional === true ? read(DOCS_MANIFEST).catch(() => undefined) : read(DOCS_MANIFEST),
  ]);
  const components = parse(componentsText, COMPONENTS_MANIFEST);
  const docs = parse(docsText, DOCS_MANIFEST);
  const page = want === undefined ? read : skip;
  const [c, d] = await Promise.all([
    Promise.all(
      Object.values(table(components?.['components'])).map((v) => component(v, read, want)),
    ),
    Promise.all(
      Object.values(table(docs?.['docs'])).map((v) => docEntry(v, readerOf(v, page, read, want))),
    ),
  ]);
  return {
    components: c.filter((x) => x !== undefined),
    docs: d.filter((x) => x !== undefined),
  };
}

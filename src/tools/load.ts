/**
 * Reads the manifest files (`manifests/components.json`, `manifests/docs.json`) into plain
 * components and docs pages, following their `$ref`s into `services/`. Takes the version-1 layout
 * Storybook 11 and soroe write, and the older inline one (no `$ref`s).
 */
import { isRecord } from '../guards';
import { COMPONENTS_MANIFEST, DOCS_MANIFEST } from '../manifest/paths';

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

const text = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

function parse(source: string | undefined, path: string): unknown {
  if (source === undefined) return undefined;
  try {
    return JSON.parse(source);
  } catch (error) {
    throw new Error(`${path} is not valid JSON`, { cause: error });
  }
}

/** A path that stays in the catalog's folder: no root, host or scheme, and no step up. */
const isInside = (path: string): boolean =>
  !/^[/\\]|^[a-z][a-z\d+.-]*:/iu.test(path) && !path.split(/[/\\]/u).includes('..');

/** Follows `{ $ref: '../services/x.json#/a/b' }` (relative to `manifests/`); other values as is. */
async function deref(value: unknown, read: ManifestReader): Promise<unknown> {
  if (!isRecord(value) || typeof value['$ref'] !== 'string') return value;
  const [file = '', pointer = ''] = value['$ref'].split('#');
  // the URL encodes what is not ASCII (`部品-button.json`); the reader takes the file's own name
  const path = decodeURIComponent(new URL(file, 'file:///manifests/').pathname.slice(1));
  // a catalog that is not ours wrote this: decoded, it must not name a place outside the catalog
  if (!isInside(path)) return undefined;
  let node = parse(await read(path), path);
  pointer
    .split('/')
    .filter(Boolean)
    .forEach((key) => {
      node = isRecord(node)
        ? node[decodeURIComponent(key.replaceAll('~1', '/').replaceAll('~0', '~'))]
        : undefined;
    });
  return node;
}

function story(value: unknown): Story | undefined {
  if (!isRecord(value) || typeof value['name'] !== 'string') return undefined;
  return {
    id: text(value['id']),
    name: value['name'],
    description: text(value['description']),
    summary: text(value['summary']),
    snippet: text(value['snippet']),
  };
}

async function docEntry(value: unknown, read: ManifestReader): Promise<DocEntry | undefined> {
  if (!isRecord(value) || typeof value['id'] !== 'string') return undefined;
  const mdx = await deref(value['mdx'], read);
  const merged = isRecord(mdx) ? { ...mdx, ...value } : value;
  return {
    id: value['id'],
    name: text(merged['name']) ?? value['id'],
    path: text(merged['path']),
    title: text(merged['title']),
    summary: text(merged['summary']),
    content: text(merged['content']) ?? (isRecord(mdx) ? text(mdx['content']) : undefined),
  };
}

function tags(value: unknown): Record<string, string[]> | undefined {
  if (!isRecord(value)) return undefined;
  const out: Record<string, string[]> = {};
  Object.entries(value).forEach(([k, v]) => {
    out[k] = Array.isArray(v) ? v.map(String) : [String(v)];
  });
  return out;
}

/** The parts of a component's docgen that the tools print, checked. */
function described(value: unknown, name: string): Subcomponent {
  const v = isRecord(value) ? value : {};
  const { error } = v;
  return {
    ...v,
    name: text(v['name']) ?? name,
    description: text(v['description']),
    summary: text(v['summary']),
    import: text(v['import']),
    apiDescription: text(v['apiDescription']),
    jsDocTags: tags(v['jsDocTags']),
    error:
      isRecord(error) && typeof error['message'] === 'string'
        ? { name: text(error['name']) ?? 'Error', message: error['message'] }
        : undefined,
  };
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
): ManifestReader => (isRecord(page) && page['id'] === want?.entry ? reader : outer);

async function component(
  value: unknown,
  reader: ManifestReader,
  want: Want | undefined,
): Promise<Component | undefined> {
  if (!isRecord(value) || typeof value['id'] !== 'string') return undefined;
  const { docgen, stories, docs, ...rest } = value;
  const read = want === undefined || want.entry === value['id'] ? reader : skip;
  const [gen, storyDocs] = await Promise.all([
    deref(docgen, read),
    deref(stories, want?.stories === true ? reader : read),
  ]);
  const merged: Record<string, unknown> = { ...(isRecord(gen) ? gen : {}), ...rest };
  const storyList =
    isRecord(storyDocs) && !Array.isArray(storyDocs) ? storyDocs['stories'] : stories;
  if (isRecord(storyDocs) && merged['import'] === undefined) merged['import'] = storyDocs['import'];
  const rawStories = Array.isArray(storyList)
    ? storyList
    : isRecord(storyList)
      ? Object.values(storyList)
      : [];
  const pages = isRecord(docs)
    ? await Promise.all(
        Object.values(docs).map((d) => docEntry(d, readerOf(d, read, reader, want))),
      )
    : [];
  const found = pages.filter((p) => p !== undefined);
  const subs = isRecord(merged['subcomponents'])
    ? Object.entries(merged['subcomponents']).map(([k, v]) => [k, described(v, k)] as const)
    : [];
  const names = merged['subcomponentNames'];
  return {
    ...described(merged, value['id']),
    id: value['id'],
    subcomponentNames: Array.isArray(names) ? names.map(String) : subs.map(([name]) => name),
    subcomponents: subs.length > 0 ? Object.fromEntries(subs) : undefined,
    stories: rawStories.map(story).filter((s) => s !== undefined),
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
  const componentMap = isRecord(components) ? components['components'] : undefined;
  const docMap = isRecord(docs) ? docs['docs'] : undefined;
  const page = want === undefined ? read : skip;
  const [c, d] = await Promise.all([
    Promise.all(
      Object.values(isRecord(componentMap) ? componentMap : {}).map((v) =>
        component(v, read, want),
      ),
    ),
    Promise.all(
      Object.values(isRecord(docMap) ? docMap : {}).map((v) =>
        docEntry(v, readerOf(v, page, read, want)),
      ),
    ),
  ]);
  return {
    components: c.filter((x) => x !== undefined),
    docs: d.filter((x) => x !== undefined),
  };
}

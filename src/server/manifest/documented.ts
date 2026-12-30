/** What each renderer's docgen says of the component a story file documents, and its snippets. */
import type { ElementFinder } from '../../compile/docgen/elements';
import { documentedComponent, type FileDocs } from '../../compile/docgen/sidecar';
import type { DocgenInfo, DocgenType } from '../../compile/docgen/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import type { ComponentDocs } from './build';
import { jsxSnippet, type StorySnippet } from './snippets';

type Kind = 'jsx' | 'vue' | 'svelte' | 'lit' | 'none';

/** Which snippets and docgen a renderer gets (as the build-time docgen decides, docgen/sidecar.ts). */
export function rendererKind(config: ResolvedConfig): Kind {
  const r = config.renderer;
  if (r === 'vue' || r.includes('/nuxt/')) return 'vue';
  if (r === 'svelte' || r.includes('/sveltekit/')) return 'svelte';
  if (r === 'lit') return 'lit';
  return r === 'vanilla' ? 'none' : 'jsx';
}

/** What a story file is read with: its text, and the component it documents. */
export type Reading = {
  config: ResolvedConfig;
  kind: Kind;
  file: string;
  code: string;
  /** The component's name in the story file, and where that name is imported from. */
  local: string | undefined;
  /** `local` is one of the meta's `subcomponents`, not the component the file is about. */
  sub?: boolean;
  spec: string | undefined;
  cache: Map<string, Promise<FileDocs>>;
  find: ElementFinder | undefined;
};

/** The component's part of the manifest, and how a story's snippet is made. */
export type Documented = {
  docs: Partial<ComponentDocs>;
  snippet: (exportName: string) => StorySnippet;
};

export const docgenMembers = (info: DocgenInfo): ComponentDocs['members'] =>
  [info.props, info.events ?? {}, info.slots ?? {}]
    .flatMap((rows) => Object.entries(rows))
    .map(([name, { description }]) => ({ name, description }));

/**
 * A type as react-docgen-typescript writes it: only an enum has `value` (its members), and a type that
 * is one of several is named by its text. Storybook's MCP library prints `value` as members.
 */
const asWritten = (type: DocgenType): DocgenType =>
  type.name === 'union' && type.raw !== undefined ? { name: type.raw, raw: type.raw } : type;

/** The docgen for the manifest (the props table reads the members of a union, the manifest does not). */
const writtenDocgen = (info: DocgenInfo): DocgenInfo => ({
  ...info,
  props: Object.fromEntries(
    Object.entries(info.props).map(([name, prop]) => [
      name,
      { ...prop, type: asWritten(prop.type) },
    ]),
  ),
});

async function jsxDocs(r: Reading): Promise<Documented> {
  const documented = r.config.docgen
    ? await documentedComponent(
        r.config.root,
        r.file,
        r.cache,
        r.sub === true ? r.local : undefined,
      )
    : undefined;
  const snippet = (exportName: string): StorySnippet => jsxSnippet(r.code, exportName, r.local);
  if (documented === undefined) return { docs: {}, snippet };
  const { info, jsDocTags } = documented.doc;
  return {
    docs: {
      name: info.displayName,
      reactDocgenTypescript: writtenDocgen(info),
      members: docgenMembers(info),
      jsDocTags: jsDocTags ?? {},
      ...(info.description === '' ? {} : { description: info.description }),
    },
    snippet,
  };
}

export async function documentedBy(r: Reading): Promise<Documented> {
  if (r.kind === 'jsx') return jsxDocs(r);
  if (r.kind === 'none') return { docs: {}, snippet: () => ({}) };
  // Read only by catalogs of these renderers
  const { litDocs, svelteDocs, vueDocs } = await import('./documentedOther');
  if (r.kind === 'vue') return vueDocs(r);
  return r.kind === 'svelte' ? svelteDocs(r) : litDocs(r);
}

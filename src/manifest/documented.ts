/** What each renderer's docgen says of the component a story file documents, and its snippets. */
import { basename, dirname, resolve } from 'node:path';

import type { ResolvedConfig } from '../config';
import { cemApiDescription } from '../docgen/cemApi';
import { cemArgTypes } from '../docgen/cemArgTypes';
import { readModule } from '../docgen/declarations';
import { storyTags, type ElementFinder } from '../docgen/elements';
import { documentedComponent, type FileDocs } from '../docgen/sidecar';
import { svelteDocgen } from '../docgen/svelte';
import { svelteApiDescription, svelteArgTypes } from '../docgen/svelteInfo';
import type { DocgenInfo } from '../docgen/types';
import { vueDocgen } from '../docgen/vue';
import type { ArgTypes } from '../types';
import type { ComponentDocs } from './build';
import { litSnippet } from './litSnippet';
import { jsxSnippet, vueSnippet, type StorySnippet } from './snippets';
import { svelteSnippet } from './svelteSnippet';
import { vueApiDescription } from './text';

type Kind = 'jsx' | 'vue' | 'svelte' | 'lit' | 'none';

/** Which snippets and docgen a renderer gets (as the build-time docgen decides, docgen/sidecar.ts). */
export function rendererKind(config: ResolvedConfig): Kind {
  const r = config.renderer;
  if (r === 'vue' || r.includes('/nuxt/')) return 'vue';
  if (r === 'svelte' || r.includes('/sveltekit/')) return 'svelte';
  if (r === 'lit') return 'lit';
  return r === 'vanilla' ? 'none' : 'jsx';
}

const SCRIPT_SETUP = /<script\b[^>]*\bsetup\b[^>]*>(?<body>[\s\S]*?)<\/script>/u;

async function vueComponentDocgen(file: string): Promise<DocgenInfo | undefined> {
  const src = await Bun.file(file).text();
  const body = SCRIPT_SETUP.exec(src)?.groups?.['body'];
  return body === undefined ? undefined : vueDocgen(body, file, basename(file, '.vue'));
}

/** What a story file is read with: its text, and the component it documents. */
export type Reading = {
  config: ResolvedConfig;
  kind: Kind;
  file: string;
  code: string;
  /** The component's name in the story file, and where that name is imported from. */
  local: string | undefined;
  spec: string | undefined;
  cache: Map<string, Promise<FileDocs>>;
  find: ElementFinder | undefined;
};

/** The component's part of the manifest, and how a story's snippet is made. */
type Documented = {
  docs: Partial<ComponentDocs>;
  snippet: (exportName: string) => StorySnippet;
};

const docgenMembers = ({ props, events = {} }: DocgenInfo): ComponentDocs['members'] =>
  [...Object.entries(props), ...Object.entries(events)].map(([name, { description }]) => ({
    name,
    description,
  }));

const argTypeMembers = (argTypes: ArgTypes): ComponentDocs['members'] =>
  Object.entries(argTypes).map(([key, { name = key, description = '' }]) => ({
    name,
    description,
  }));

async function jsxDocs(r: Reading): Promise<Documented> {
  const documented = r.config.docgen
    ? await documentedComponent(r.config.root, r.file, r.cache)
    : undefined;
  const snippet = (exportName: string): StorySnippet => jsxSnippet(r.code, exportName, r.local);
  if (documented === undefined) return { docs: {}, snippet };
  const { info, jsDocTags } = documented.doc;
  return {
    docs: {
      name: info.displayName,
      reactDocgenTypescript: info,
      members: docgenMembers(info),
      jsDocTags: jsDocTags ?? {},
      ...(info.description === '' ? {} : { description: info.description }),
    },
    snippet,
  };
}

async function vueDocs({ code, file, local, spec }: Reading): Promise<Documented> {
  const info =
    spec?.endsWith('.vue') === true
      ? await vueComponentDocgen(resolve(dirname(file), spec)).catch(() => undefined)
      : undefined;
  return {
    docs:
      info === undefined
        ? {}
        : {
            apiDescription: vueApiDescription(local ?? info.displayName, info),
            renderer: 'vue3',
            members: docgenMembers(info),
          },
    snippet: (exportName) =>
      vueSnippet(
        code,
        exportName,
        local === undefined || spec === undefined ? undefined : { name: local, from: spec },
      ),
  };
}

/** A component's summary and tags, for the renderers whose docgen reads them from its comment. */
const commentDocs = (
  d: { description?: string | undefined },
  tags: Record<string, string[]>,
): Partial<ComponentDocs> => ({
  jsDocTags: tags,
  ...(d.description === undefined || d.description === '' ? {} : { description: d.description }),
});

function svelteDocs({ config, code, file, local, spec }: Reading): Documented {
  const source =
    config.docgen && spec?.endsWith('.svelte') === true ? readModule(file, spec) : undefined;
  const snippet = (exportName: string): StorySnippet => svelteSnippet(code, exportName, local);
  if (source === undefined) return { docs: {}, snippet };
  const info = svelteDocgen(source.src, source.path, basename(source.path, '.svelte'));
  return {
    docs: {
      ...commentDocs(info, info.tags),
      apiDescription: svelteApiDescription(info),
      renderer: 'svelte',
      members: argTypeMembers(svelteArgTypes(info)),
    },
    snippet,
  };
}

function litDocs({ code, file, find }: Reading): Documented {
  const tag = storyTags(code).component;
  const element = tag === undefined ? undefined : find?.(tag, file);
  return {
    docs: {
      ...(tag === undefined ? {} : { name: tag }),
      ...(element === undefined
        ? {}
        : {
            ...commentDocs(
              element,
              element.summary === undefined ? {} : { summary: [element.summary] },
            ),
            apiDescription: cemApiDescription(element),
            renderer: 'web-components',
            members: argTypeMembers(cemArgTypes(element)),
          }),
    },
    snippet: (exportName) => litSnippet(code, exportName, tag, element),
  };
}

export function documentedBy(r: Reading): Documented | Promise<Documented> {
  if (r.kind === 'jsx') return jsxDocs(r);
  if (r.kind === 'vue') return vueDocs(r);
  if (r.kind === 'svelte') return svelteDocs(r);
  return r.kind === 'lit' ? litDocs(r) : { docs: {}, snippet: () => ({}) };
}

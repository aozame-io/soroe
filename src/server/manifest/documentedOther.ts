/** `documentedBy` for Vue, Svelte and Lit components (documented.ts loads it when a catalog has them). */
import { basename, dirname, resolve } from 'node:path';

import { cemApiDescription } from '../../compile/docgen/cemApi';
import { readModule } from '../../compile/docgen/declarations';
import { storyTags } from '../../compile/docgen/elements';
import { svelteDocgen } from '../../compile/docgen/svelte';
import { svelteApiDescription, svelteArgTypes } from '../../compile/docgen/svelteInfo';
import type { DocgenInfo } from '../../compile/docgen/types';
import { vueDocgen } from '../../compile/docgen/vue';
import { cemArgTypes } from '../../shared/docgen/cemArgTypes';
import type { ArgTypes } from '../../shared/types';
import type { ComponentDocs } from './build';
import { docgenMembers, type Documented, type Reading } from './documented';
import { litSnippet } from './litSnippet';
import { vueSnippet, type StorySnippet } from './snippets';
import { svelteSnippet } from './svelteSnippet';
import { vueApiDescription } from './text';

const TEMPLATE = /<template\b[^>]*>(?<body>[\s\S]*)<\/template>/u;
const SCRIPT_SETUP = /<script\b[^>]*\bsetup\b[^>]*>(?<body>[\s\S]*?)<\/script>/u;

async function vueComponentDocgen(file: string): Promise<DocgenInfo | undefined> {
  const src = await Bun.file(file).text();
  const body = SCRIPT_SETUP.exec(src)?.groups?.['body'];
  if (body === undefined) return undefined;
  const template = TEMPLATE.exec(src)?.groups?.['body'];
  return vueDocgen(body, file, basename(file, '.vue'), template);
}

const argTypeMembers = (argTypes: ArgTypes): ComponentDocs['members'] =>
  Object.entries(argTypes).map(([key, { name = key, description = '' }]) => ({
    name,
    description,
  }));

export async function vueDocs({ code, file, local, spec }: Reading): Promise<Documented> {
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

export function svelteDocs({ config, code, file, local, spec }: Reading): Documented {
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

export function litDocs({ code, file, find, local, sub }: Reading): Documented {
  const tag = sub === true ? local : storyTags(code).component;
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

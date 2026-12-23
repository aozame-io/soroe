/**
 * The `docs` toolset: `docs list`, `docs show`, `docs show-story`. Same tools, arguments and
 * output as Storybook 11's (`storybook tools docs …`, and `docs-list`… in `@storybook/mcp`).
 */
import {
  docsSources,
  listAll,
  LOCAL,
  lookUp,
  type DocsSource,
  type Entry,
  type Listing,
} from './docsSources';
import { formatComponent, formatDoc, formatList, formatSources, formatStory } from './format';
import type { Catalog, Component } from './load';
import { suggest, type Named } from './suggest';
import type { Tool, ToolContext, Toolset } from './toolset';

const SOURCE_ARG = {
  storybookId: {
    type: 'string',
    description:
      'Which catalog to read when this one composes others: a source id that docs list prints (e.g. "design-system"). Default: "local", this catalog.',
  },
} as const satisfies Tool['composedArgs'];

const isAny = (): boolean => true;
const isComponent = (e: Entry): boolean => e.kind === 'component';

/** The entries of every source by name, and the sources that could not be read. */
async function allNames(
  sources: DocsSource[],
): Promise<{ names: Named[]; unreadable: { storybookId: string; error: string }[] }> {
  const several = sources.length > 1;
  const listings = several
    ? await listAll(sources, false)
    : await Promise.all(sources.map(async (s) => ({ source: s, catalog: await s.list(false) })));
  const names = listings.flatMap((listing): Named[] => {
    if (!('catalog' in listing)) return [];
    const { components, docs } = listing.catalog;
    const source = several ? listing.source.id : undefined;
    return [
      ...components.map(({ id, name, subcomponentNames }) => ({
        id,
        name,
        source,
        parts: subcomponentNames,
      })),
      ...docs.map((d) => ({ id: d.id, name: d.title ?? d.name, source })),
    ];
  });
  const unreadable = listings.flatMap((listing: Listing) => {
    if ('catalog' in listing) return [];
    const error =
      'error' in listing
        ? (listing.error.split('\n')[0] ?? '')
        : `private, read it through its own MCP endpoint: ${listing.privateAt}`;
    return [{ storybookId: listing.source.id, error }];
  });
  return { names, unreadable };
}

/** Says that an entry came from another source than the asked one; nothing when it did not. */
function elsewhereNote(id: string, from: string, at: string | undefined, ctx: ToolContext): string {
  if (at === undefined) return '';
  const scope = ctx.transport === 'cli' ? `--storybookId ${at}` : `storybookId "${at}"`;
  return `> "${id}" is not in source "${from}"; showing it from source "${at}". Pass ${scope} on follow-up calls for this source.\n\n`;
}

const listed = (catalog: Catalog, withIds: boolean): Record<string, unknown> => {
  const strip = (c: Component): Record<string, unknown> => ({
    id: c.id,
    name: c.name,
    description: c.description,
    summary: c.summary,
    subcomponentNames: c.subcomponentNames?.length === 0 ? undefined : c.subcomponentNames,
    stories: withIds ? c.stories.map((s) => ({ id: s.id, name: s.name })) : undefined,
  });
  return {
    componentManifest: {
      v: 1,
      components: Object.fromEntries(catalog.components.map((c) => [c.id, strip(c)])),
    },
    docsManifest: {
      v: 1,
      docs: Object.fromEntries(
        catalog.docs.map((d) => [
          d.id,
          { id: d.id, name: d.name, title: d.title, summary: d.summary },
        ]),
      ),
    },
  };
};

const optionalString = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

export const docsToolset: Toolset = {
  id: 'docs',
  description: 'Documentation of the components and docs pages in the catalog.',
  tools: [
    {
      name: 'list',
      title: 'List All Documentation',
      description: (ref) =>
        `List the UI components and docs pages of the catalog with their ids, which the other docs tools take. Run it first for any UI work: check what the catalog already has and reuse it instead of writing a new component, and look up ids here instead of reading component source. Then read entries with ${ref('docs', 'show')}, using only ids listed here. Pass withStoryIds: true only when you need the story ids of many components; ${ref('docs', 'show')} already lists those of one component.`,
      args: {
        withStoryIds: {
          type: 'boolean',
          description:
            "Also list each component's stories with their story ids. Makes the list much longer: leave it off to look up components.",
        },
      },
      run: async ({ withStoryIds }, ctx) => {
        const withIds = withStoryIds === true;
        const sources = await docsSources(ctx);
        if (sources.length === 1) {
          const catalog = await ctx.catalog({ stories: withIds });
          const data = { withStoryIds: withIds, manifests: listed(catalog, withIds) };
          return { ok: true, markdown: formatList(catalog, withIds), data };
        }
        const listings = await listAll(sources, withIds);
        const data = listings.map((l) =>
          'catalog' in l ? { source: l.source, manifests: listed(l.catalog, withIds) } : l,
        );
        return {
          ok: true,
          markdown: formatSources(listings, withIds),
          data: { withStoryIds: withIds, sources: data },
        };
      },
    },
    {
      name: 'show',
      title: 'Get Documentation',
      description: (ref) =>
        `Show the documentation of one component or docs page: for a component its TypeScript props and its first 3 stories with code (and story ids), so you use real prop names, types and combinations instead of guessing them. Use it, not the component source, to answer questions about props, API or usage. For a story it does not show in full, run ${ref('docs', 'show-story')} with its story id.`,
      args: {
        id: {
          type: 'string',
          required: true,
          description:
            'The id of the component or docs page, as docs list prints it (e.g. "button").',
        },
      },
      composedArgs: SOURCE_ARG,
      run: async ({ id, storybookId = LOCAL }, ctx) => {
        const sources = await docsSources(ctx);
        const [wanted, from] = [String(id), String(storybookId)];
        const list = ctx.ref('docs', 'list');
        const found = await lookUp(sources, wanted, from, isAny, list);
        if (found.kind === 'failed' || found.kind === 'private') {
          const data = { id: wanted, storybookId: from, message: found.message };
          return { ok: found.kind === 'private', markdown: found.message, data };
        }
        if (found.kind === 'found') {
          const { entry, elsewhere } = found;
          const markdown =
            entry.kind === 'doc'
              ? formatDoc(entry.doc)
              : formatComponent(entry.component, ctx.ref('docs', 'show-story'));
          return {
            ok: true,
            markdown: `${elsewhereNote(wanted, from, elsewhere, ctx)}${markdown}`,
            data: { id: wanted, entry, resolvedStorybookId: elsewhere },
          };
        }
        const { names, unreadable } = await allNames(sources);
        const close = suggest(
          wanted,
          names.filter((n) => n.id !== wanted || (n.source ?? LOCAL) !== from),
        );
        const at = sources.length > 1 ? ` in source "${from}"` : '';
        const missing = `Component or Docs Entry not found: "${wanted}"${at}.`;
        const hint = `Use the ${list} tool to see available components and documentation entries.`;
        const calls = close.map(
          (c) =>
            `- ${c.name}${c.part === undefined ? '' : ` (with ${c.part})`}: ${ctx.call('docs', 'show', { id: c.id, ...(c.source === undefined ? {} : { storybookId: c.source }) })}`,
        );
        const broken = unreadable.map((u) => `- ${u.storybookId}: ${u.error}`);
        const markdown =
          calls.length + broken.length === 0
            ? `${missing} ${hint}`
            : [
                missing,
                ...(calls.length === 0 ? [] : ['', 'Closest matches:', ...calls]),
                ...(broken.length === 0 ? [] : ['', 'Sources that could not be read:', ...broken]),
                '',
                hint,
              ].join('\n');
        return { ok: false, markdown, data: { id: wanted, suggestions: close } };
      },
    },
    {
      name: 'show-story',
      title: 'Get Documentation for Story',
      description: () =>
        'Show the code of one story of a component, for more usage examples than docs show gives. Pick the story by its story id (preferred), or by componentId and storyName.',
      args: {
        storyId: {
          type: 'string',
          description:
            'The story id, as docs list (withStoryIds: true) and docs show print it (e.g. "button--primary"). Prefer it to componentId + storyName.',
        },
        componentId: {
          type: 'string',
          description:
            'The component id (e.g. "button"), with storyName, when you have no story id.',
        },
        storyName: {
          type: 'string',
          description: 'The name of the story (e.g. "Primary"), with componentId.',
        },
      },
      composedArgs: SOURCE_ARG,
      run: async (input, ctx) => {
        const from = optionalString(input['storybookId']) ?? LOCAL;
        const storyId = optionalString(input['storyId']);
        const componentId = optionalString(input['componentId']);
        const storyName = optionalString(input['storyName']);
        const list = ctx.ref('docs', 'list');
        const fail = (markdown: string): { ok: false; markdown: string; data: unknown } => ({
          ok: false,
          markdown,
          data: { storyId, componentId, storyName },
        });
        const owner = storyId === undefined ? componentId : storyId.split('--')[0];
        if (owner === undefined || (storyId === undefined && storyName === undefined))
          return fail(
            `Provide either \`storyId\`, or both \`componentId\` and \`storyName\`. Story ids are listed by the ${list} tool with \`withStoryIds: true\` and in ${ctx.ref('docs', 'show')} output.`,
          );
        const found = await lookUp(await docsSources(ctx), owner, from, isComponent, list);
        if (found.kind === 'failed') return fail(found.message);
        if (found.kind === 'private') return { ...fail(found.message), ok: true };
        const component =
          found.kind === 'found' && found.entry.kind === 'component'
            ? found.entry.component
            : undefined;
        if (component === undefined)
          return fail(
            storyId === undefined
              ? `Component not found: "${owner}". Use the ${list} tool to see available components.`
              : `Story not found: "${storyId}". Use the ${list} tool with \`withStoryIds: true\` to see available stories and their ids.`,
          );
        const story = component.stories.find((s) =>
          storyId === undefined ? s.name === storyName : s.id === storyId,
        );
        if (story === undefined) {
          const available =
            component.stories
              .map((s) => (s.id === undefined ? s.name : `${s.name} (${s.id})`))
              .join(', ') || 'none';
          return fail(
            storyId === undefined
              ? `Story "${String(storyName)}" not found for component "${owner}". Available stories: ${available}`
              : `Story not found: "${storyId}" for component "${owner}". Available stories: ${available}`,
          );
        }
        const { id, name } = component;
        const elsewhere = found.kind === 'found' ? found.elsewhere : undefined;
        return {
          ok: true,
          markdown: `${elsewhereNote(id, from, elsewhere, ctx)}${formatStory(component, story)}`,
          data: {
            resolvedStorybookId: elsewhere,
            storyId,
            componentId,
            storyName,
            entry: {
              kind: 'component',
              component: { id, name, import: component.import, stories: [story] },
            },
          },
        };
      },
    },
  ],
};

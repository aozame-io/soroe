/**
 * The `docs` toolset: `docs list`, `docs show`, `docs show-story`. Same tools, arguments and
 * output as Storybook 11's (`storybook tools docs …`, and `docs-list`… in `@storybook/mcp`).
 */
import { formatComponent, formatDoc, formatList, formatStory } from './format';
import type { Catalog, Component, DocEntry } from './load';
import type { Toolset } from './toolset';

/** At most this many close ids are suggested for an id that does not exist. */
const SUGGESTIONS = 5;

/** Lower-case words of an id or name, and every run of up to 5 of them joined (`text-field`). */
function tokens(value: string): Set<string> {
  const words = value
    .replaceAll(/([a-z0-9])([A-Z])/gu, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/u)
    .filter(Boolean);
  const runs = new Set<string>();
  for (let start = 0; start < words.length; start += 1)
    for (let end = start + 1; end <= Math.min(words.length, start + 5); end += 1)
      runs.add(words.slice(start, end).join(''));
  return runs;
}

type Named = { id: string; name: string };

/** Entries close to an id that was not found: same component id first, then shared rare words. */
function suggest(id: string, entries: Named[]): Named[] {
  const componentId = id.split('--')[0] ?? id;
  const wanted = tokens(componentId);
  const seen = new Map<string, number>();
  for (const e of entries) for (const t of tokens(e.id)) seen.set(t, (seen.get(t) ?? 0) + 1);
  const rare = [...wanted].filter((t) => (seen.get(t) ?? 0) <= Math.max(2, entries.length / 4));
  const score = (e: Named): number => {
    const own = new Set([...tokens(e.id), ...tokens(e.name)]);
    const joined = e.name.toLowerCase().replaceAll(/[^a-z0-9]/gu, '');
    return rare.filter((t) => own.has(t)).length + (wanted.has(joined) ? 2 : 0);
  };
  const tier = (e: Named): number => (e.id === id ? 0 : e.id === componentId ? 1 : 2);
  return entries
    .map((e) => ({ e, tier: tier(e), score: score(e) }))
    .filter((x) => x.tier < 2 || x.score > 0)
    .toSorted((a, b) => a.tier - b.tier || b.score - a.score || a.e.id.localeCompare(b.e.id))
    .slice(0, SUGGESTIONS)
    .map((x) => x.e);
}

function names(catalog: Catalog): Named[] {
  return [
    ...catalog.components.map(({ id, name }) => ({ id, name })),
    ...catalog.docs.map((d) => ({ id: d.id, name: d.title ?? d.name })),
  ];
}

type Found = { kind: 'component'; component: Component } | { kind: 'doc'; doc: DocEntry };

function find(catalog: Catalog, id: string): Found | undefined {
  const component = catalog.components.find((c) => c.id === id);
  if (component !== undefined) return { kind: 'component', component };
  const doc =
    catalog.docs.find((d) => d.id === id) ??
    catalog.components.flatMap((c) => Object.values(c.docs ?? {})).find((d) => d.id === id);
  return doc === undefined ? undefined : { kind: 'doc', doc };
}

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
        const catalog = await ctx.catalog();
        const withIds = withStoryIds === true;
        const strip = (c: Component): Record<string, unknown> => ({
          id: c.id,
          name: c.name,
          description: c.description,
          summary: c.summary,
          stories: withIds ? c.stories.map((s) => ({ id: s.id, name: s.name })) : undefined,
        });
        return {
          ok: true,
          markdown: formatList(catalog, withIds),
          data: {
            withStoryIds: withIds,
            manifests: {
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
            },
          },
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
      run: async ({ id }, ctx) => {
        const catalog = await ctx.catalog();
        const wanted = String(id);
        const entry = find(catalog, wanted);
        if (entry !== undefined) {
          const markdown =
            entry.kind === 'doc'
              ? formatDoc(entry.doc)
              : formatComponent(entry.component, ctx.ref('docs', 'show-story'));
          return { ok: true, markdown, data: { id: wanted, entry } };
        }
        const close = suggest(wanted, names(catalog));
        const missing = `Component or Docs Entry not found: "${wanted}".`;
        const hint = `Use the ${ctx.ref('docs', 'list')} tool to see available components and documentation entries.`;
        const markdown =
          close.length === 0
            ? `${missing} ${hint}`
            : [
                missing,
                '',
                'Closest matches:',
                ...close.map((c) => `- ${c.name}: ${ctx.call('docs', 'show', { id: c.id })}`),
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
      run: async (input, ctx) => {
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
        const catalog = await ctx.catalog();
        const component = catalog.components.find((c) => c.id === owner);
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
        return {
          ok: true,
          markdown: formatStory(component, story),
          data: {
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

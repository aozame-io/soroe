/**
 * The tools that only the server of a published catalog has (./published.ts): a search in the
 * catalog's texts, and links to its stories. soroe's own; Storybook has neither.
 */
import { literal, object } from '#vendor/valibot.js';

import { buildArgsParam } from '../../shared/csf/urlArgs';
import { tableOf } from '../../shared/model/lists';
import { StoryId } from '../../shared/model/names';
import { readJson } from '../../shared/model/read';
import { nearest, text as limited } from '../../shared/model/text';
import type { ManifestReader } from '../../shared/published/load';
import { compose, fold, SEARCH_FILE, type SearchPart } from '../../shared/search/parts';
import { SearchModel } from '../../shared/search/partsModel';
import { PublishedInputs } from './args';
import { defineTool, type Tool, type ToolContext } from './toolset';

export type PublishedFiles = { read: ManifestReader; url?: string | undefined };

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const EXCERPT = 160;
const MAX_SUGGESTIONS = 3;
/** A match in the name counts more than one in the text, and a component more than one of its parts. */
const NAME_SCORE = 4;
const KIND_SCORE: Record<SearchPart['kind'], number> = { component: 3, page: 2, prop: 1, story: 1 };

const normal = (text: string): string => fold(compose(text));

/** The text around the first word found, on one line. */
function excerpt(text: string, words: string[]): string {
  const folded = normal(text);
  const at = Math.min(...words.map((w) => folded.indexOf(w)).filter((i) => i >= 0), text.length);
  const near = Math.max(0, at - EXCERPT / 4);
  // from the start of a word, where the text has spaces
  const space = near === 0 ? -1 : text.lastIndexOf(' ', near);
  const from = space < 0 || near - space > EXCERPT / 4 ? near : space + 1;
  const piece = text.slice(from, from + EXCERPT).trim();
  return `${from > 0 ? '…' : ''}${piece}${from + EXCERPT < text.length ? '…' : ''}`;
}

type Hit = { part: SearchPart; score: number };

/** The parts that have every word, best first; in the file's order among equals. */
function search(parts: SearchPart[], words: string[]): Hit[] {
  return parts
    .flatMap((part): Hit[] => {
      const name = normal(part.name);
      const all = `${name} ${normal(part.id)} ${normal(part.text)}`;
      if (!words.every((w) => all.includes(w))) return [];
      const inName = words.filter((w) => name.includes(w)).length;
      return [{ part, score: inName * NAME_SCORE + KIND_SCORE[part.kind] }];
    })
    .toSorted((a, b) => b.score - a.score);
}

const componentOf = (id: string): string => id.split('--')[0] ?? id;

function line(
  { kind, id, name, text }: SearchPart,
  words: string[],
  call: ToolContext['call'],
): string {
  const about = text === '' ? '' : `\n  ${excerpt(text, words)}`;
  const read =
    kind === 'story' ? call('docs', 'show-story', { storyId: id }) : call('docs', 'show', { id });
  const label =
    kind === 'prop'
      ? `prop \`${name}\` of ${id}`
      : `${kind} ${name === '' ? id : `${name} (${id})`}`;
  return `- ${label}: ${read}${about}`;
}

export const searchTool = ({ read }: PublishedFiles): Tool =>
  defineTool({
    name: 'search',
    title: 'Search Documentation',
    description: (ref) =>
      `Search the catalog's texts: the names and descriptions of components, their props and stories, and the text of docs pages. Use it to find a component by what it does ("pick a date") or the page that explains a topic, when ${ref('docs', 'list')} does not name it. Every word must occur; case does not matter. Then read a result with ${ref('docs', 'show')}.`,
    args: {
      query: {
        type: 'string',
        required: true,
        model: limited('SearchQuery', { min: 0, max: 1000 }),
        description: 'Words to look for (e.g. "date range").',
      },
      limit: {
        type: 'integer',
        model: nearest('SearchLimit', { min: 1, max: MAX_LIMIT, or: DEFAULT_LIMIT }),
        description: `How many results to return at most (default ${String(DEFAULT_LIMIT)}, at most ${String(MAX_LIMIT)}).`,
      },
    },
    run: async ({ query, limit = DEFAULT_LIMIT }, ctx) => {
      const asked = query.trim();
      const words = normal(asked).split(/\s+/u).filter(Boolean);
      const fail = (markdown: string) => ({ ok: false, markdown, data: { query: asked } });
      if (words.length === 0) return fail('`query` is empty: pass one or more words.');
      const source = await read(SEARCH_FILE);
      if (source === undefined)
        return fail(
          `This catalog publishes no search texts (${SEARCH_FILE}). Use the ${ctx.ref('docs', 'list')} tool instead.`,
        );
      // the search file also has what is kept out of the manifests (`!manifest`): the docs tools cannot show it
      const { components, docs } = await ctx.catalog({ stories: false });
      const shows = new Set(docs.map((d) => d.id));
      components.forEach((c) => {
        shows.add(c.id);
        Object.keys(c.docs ?? {}).forEach((page) => {
          shows.add(page);
        });
      });
      const known = (readJson(SearchModel, source)?.parts ?? []).filter((p) =>
        p.kind === 'page' ? shows.has(p.id) : shows.has(componentOf(p.id)),
      );
      const hits = search(known, words);
      const shown = hits.slice(0, limit).map((h) => h.part);
      if (shown.length === 0)
        return {
          ok: true,
          markdown: `No results for "${asked}". Try fewer or other words, or the ${ctx.ref('docs', 'list')} tool.`,
          data: { query: asked, results: [] },
        };
      const more =
        hits.length > shown.length
          ? `\n\n${String(hits.length - shown.length)} more: narrow the query.`
          : '';
      return {
        ok: true,
        markdown: `# Results for "${asked}"\n\n${shown.map((p) => line(p, words, ctx.call)).join('\n')}${more}`,
        data: { query: asked, results: shown },
      };
    },
  });

/** The stories (not the docs pages) of `index.json`; the rest of an entry is not needed here. */
const Index = object({
  entries: tableOf(StoryId, object({ type: literal('story'), id: StoryId })),
});

export const publishedPreviewTool = ({ read, url = '' }: PublishedFiles): Tool =>
  defineTool({
    name: 'preview',
    title: 'Get story preview URLs',
    description: () =>
      'Get links to stories in the published catalog, to show the user a component in a given state. The catalog is the published one: it does not show changes on your machine.',
    args: {
      stories: {
        type: 'array',
        required: true,
        model: PublishedInputs,
        description:
          'Stories to link: `{ "storyId": "…" }` with ids from the docs tools. Each can add `props` (args to show the story with) and `globals` (such as `{ "theme": "dark" }`).',
      },
    },
    run: async ({ stories }) => {
      const source = await read('index.json');
      const ids = Object.values(
        (source === undefined ? undefined : readJson(Index, source))?.entries ?? {},
      ).map(({ id }) => id);
      const base = url.endsWith('/') ? url : `${url}/`;
      const results = stories.map((input) => {
        const { storyId: id, props = {}, globals: asked = {} } = input;
        if (id === undefined)
          return {
            input,
            error: 'Pass `storyId`: a published catalog has no story files to look in.',
          };
        if (!ids.some((i) => i === id)) {
          const close = ids
            .filter((i) => componentOf(i) === componentOf(id))
            .slice(0, MAX_SUGGESTIONS);
          const hint =
            close.length === 0 ? '' : `. Did you mean ${close.map((i) => `"${i}"`).join(', ')}?`;
          return { input, error: `No story found for story ID "${id}"${hint}` };
        }
        let previewUrl = `${base}?path=/story/${id}`;
        const args = buildArgsParam({}, props);
        if (args !== '') previewUrl += `&args=${args}`;
        const globals = buildArgsParam({}, asked);
        if (globals !== '') previewUrl += `&globals=${globals}`;
        return { storyId: id, previewUrl };
      });
      const markdown = results.map((r) => ('error' in r ? r.error : r.previewUrl)).join('\n\n');
      // as in the dev server's tool, a story that is not found does not fail the call
      return { ok: true, markdown, data: { stories: results } };
    },
  });

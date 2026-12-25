import { buildArgsParam } from '../csf/urlArgs';
/**
 * The tools that only the server of a published catalog has (./published.ts): a search in the
 * catalog's texts, and links to its stories. soroe's own; Storybook has neither.
 */
import { isRecord } from '../guards';
import { compose, fold, SEARCH_FILE, toParts, type SearchPart } from '../search/parts';
import type { ManifestReader } from './load';
import type { Tool, ToolContext } from './toolset';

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

export const searchTool = ({ read }: PublishedFiles): Tool => ({
  name: 'search',
  title: 'Search Documentation',
  description: (ref) =>
    `Search the catalog's texts: the names and descriptions of components, their props and stories, and the text of docs pages. Use it to find a component by what it does ("pick a date") or the page that explains a topic, when ${ref('docs', 'list')} does not name it. Every word must occur; case does not matter. Then read a result with ${ref('docs', 'show')}.`,
  args: {
    query: {
      type: 'string',
      required: true,
      description: 'Words to look for (e.g. "date range").',
    },
    limit: {
      type: 'integer',
      description: `How many results to return at most (default ${String(DEFAULT_LIMIT)}, at most ${String(MAX_LIMIT)}).`,
    },
  },
  run: async ({ query, limit }, ctx) => {
    const asked = String(query).trim();
    const words = normal(asked).split(/\s+/u).filter(Boolean);
    const fail = (markdown: string) => ({ ok: false, markdown, data: { query: asked } });
    if (words.length === 0) return fail('`query` is empty: pass one or more words.');
    const source = await read(SEARCH_FILE);
    if (source === undefined)
      return fail(
        `This catalog publishes no search texts (${SEARCH_FILE}). Use the ${ctx.ref('docs', 'list')} tool instead.`,
      );
    const data: unknown = JSON.parse(source);
    // the search file also has what is kept out of the manifests (`!manifest`): the docs tools cannot show it
    const { components, docs } = await ctx.catalog({ stories: false });
    const shows = new Set(docs.map((d) => d.id));
    components.forEach((c) => {
      shows.add(c.id);
      Object.keys(c.docs ?? {}).forEach((page) => {
        shows.add(page);
      });
    });
    const known = toParts(data).filter((p) =>
      p.kind === 'page' ? shows.has(p.id) : shows.has(componentOf(p.id)),
    );
    const hits = search(known, words);
    const max = Math.min(typeof limit === 'number' && limit > 0 ? limit : DEFAULT_LIMIT, MAX_LIMIT);
    const shown = hits.slice(0, max).map((h) => h.part);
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

const plain = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

/** The ids of the stories (not docs pages) in a story index, in its order. */
function storyIds(index: unknown): string[] {
  const entries = isRecord(index) && isRecord(index['entries']) ? index['entries'] : {};
  return Object.values(entries).flatMap((e) =>
    isRecord(e) && e['type'] === 'story' && typeof e['id'] === 'string' ? [e['id']] : [],
  );
}

export const publishedPreviewTool = ({ read, url = '' }: PublishedFiles): Tool => ({
  name: 'preview',
  title: 'Get story preview URLs',
  description: () =>
    'Get links to stories in the published catalog, to show the user a component in a given state. The catalog is the published one: it does not show changes on your machine.',
  args: {
    stories: {
      type: 'array',
      required: true,
      description:
        'Stories to link: `{ "storyId": "…" }` with ids from the docs tools. Each can add `props` (args to show the story with) and `globals` (such as `{ "theme": "dark" }`).',
    },
  },
  run: async ({ stories }) => {
    const source = await read('index.json');
    const ids = storyIds(source === undefined ? undefined : JSON.parse(source));
    const base = url.endsWith('/') ? url : `${url}/`;
    const results = (Array.isArray(stories) ? stories : []).map((input: unknown) => {
      const id = plain(input)['storyId'];
      if (typeof id !== 'string')
        return {
          input,
          error: 'Pass `storyId`: a published catalog has no story files to look in.',
        };
      if (!ids.includes(id)) {
        const close = ids
          .filter((i) => componentOf(i) === componentOf(id))
          .slice(0, MAX_SUGGESTIONS);
        const hint =
          close.length === 0 ? '' : `. Did you mean ${close.map((i) => `"${i}"`).join(', ')}?`;
        return { input, error: `No story found for story ID "${id}"${hint}` };
      }
      let previewUrl = `${base}?path=/story/${id}`;
      const args = buildArgsParam({}, plain(plain(input)['props']));
      if (args !== '') previewUrl += `&args=${args}`;
      const globals = buildArgsParam({}, plain(plain(input)['globals']));
      if (globals !== '') previewUrl += `&globals=${globals}`;
      return { storyId: id, previewUrl };
    });
    const markdown = results.map((r) => ('error' in r ? r.error : r.previewUrl)).join('\n\n');
    // as in the dev server's tool, a story that is not found does not fail the call
    return { ok: true, markdown, data: { stories: results } };
  },
});

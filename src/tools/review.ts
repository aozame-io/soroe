/**
 * `review create`: publish a curated review to the running dev server, where the manager shows it
 * on its review page (`?path=/review/`). Same arguments and output as Storybook 11's.
 */
import { object } from '#vendor/valibot.js';

import { listOf } from '../model/lists';
import { StoryId } from '../model/names';
import { readBody } from '../model/read';
import { readReview, type NewReview } from '../options/reviews';
import { REVIEW_ENDPOINT } from '../review/routes';
import type { Tool, ToolContext, Toolset } from './toolset';

const REVIEW_PAGE_PATH = '/review/';

const noun = (n: number): string => (n === 1 ? 'story' : 'stories');

function describe(ref: ToolContext['ref']): string {
  return `Create a curated review on soroe's review page, so the user can spot-check what a change looks like. Each call replaces the review that is shown; call it again when the user iterates.

## When to call
- The user or the project's agent instructions ask for a review of a visual change (components, CSS, themes, tokens, translations). A shared file (a token, a style, a helper) has no stories of its own: review the stories of what uses it. Skip changes that cannot change what anything looks like. Start from ${ref('stories', 'changed')}; use ${ref('stories', 'find-by-component')} only for a file it leaves out. Pass changedFiles.
- A review shows the stories as they were when it was made: after another edit, make a new one. End your answer with the three lines it returns.
- The user asks to see something ("show me the Badge component"): find it with ${ref('stories', 'find-by-component')} or ${ref('docs', 'list')}, show exactly that, and pass changedFiles: [].

## Rules
1. Take every storyId from those tools, never from file paths, story names or memory.
2. Include every story you wrote, play-function stories too. Curate by grouping, never by leaving stories out.
3. Prefer 2-5 collections when the change reaches that many layers (one for a new component nothing uses yet). Avoid collections of one story unless it really stands alone, and never add stories the change cannot reach.
4. In a follow-up review, keep the order of the collections and stories.
5. Keep to each field's format; no em-dashes in field values.
6. Don't tell the user what to do unless they ask for guidance.
7. Say "group of stories" to the user, not "collection", unless they said it.

## Curating a visual change
Follow the change up the imports to the pages, one collection per layer (the changed component, then what imports it, then the pages). Add stories where the change should not show, as a check. Theme tokens, shared styles and layout components need page-level stories even for a one-file edit. For a larger feature: the main page first, then its parts, then where it is used.`;
}

function instructions(reviewUrl: string, count: number, browse: boolean): string {
  const lines = browse
    ? `## 👀 See the stories\nThe review shows the ${String(count)} ${noun(count)} you asked to see.`
    : `## 👀 Review your changes\nThe review shows the ${String(count)} ${noun(count)} most relevant for you to review right now.`;
  return `End your final response with these three lines, copied unchanged:

${lines} Because this is AI-curated, results may be inaccurate or incomplete.
👉 [Open the review page](${reviewUrl})

Above these three lines, first answer the user's request, such as what you changed or the stories they asked to see. Your final response ends with the three lines, with nothing after them.`;
}

function unknownIdsMessage(ids: string[], ctx: ToolContext): string {
  const head = `Refusing to create review: ${String(ids.length)} story ${ids.length === 1 ? 'ID is' : 'IDs are'} not backed by a story entry in the live story index (docs entries cannot be review slots):`;
  if (ctx.transport === 'cli') return `${head}\n${ids.map((id) => `- ${id}`).join('\n')}`;
  return `${head}\n${ids.map((id) => `- \`${id}\``).join('\n')}\n\nThis usually means the IDs were inferred from file paths or naming conventions rather than returned by a tool. Resolve real IDs by calling \`${ctx.ref('stories', 'find-by-component')}\` (for components you've edited or want covered) or \`${ctx.ref('docs', 'list')}\` (to browse the index), then retry \`${ctx.ref('review', 'create')}\` with the verified IDs. Do not invent IDs to satisfy this check.`;
}

type Result = Awaited<ReturnType<Tool['run']>>;
const failed = (markdown: string): Result => ({ ok: false, markdown, data: { error: markdown } });

/** The dev server's answer when it does not know some of the stories. */
const Refused = object({ unknownIds: listOf(StoryId) });

async function publish(origin: string, review: NewReview): Promise<Response | undefined> {
  try {
    return await fetch(`${origin}${REVIEW_ENDPOINT}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(review),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return undefined;
  }
}

const create: Tool = {
  name: 'create',
  title: 'Create review',
  devServer: true,
  description: describe,
  args: {
    title: {
      type: 'string',
      required: true,
      description:
        'Short, readable title of the review: what is it about? No typographic marks or CamelCase. Plain text, no Markdown.',
    },
    description: {
      type: 'string',
      required: true,
      description:
        'What the review covers, why it matters and what to look for, in one or two sentences (at most 2 paragraphs when it spans several topics). Markdown only for **bold**, _italic_ and `code`: emphasis for the key **what** and _why_, backticks for names from the code, such as components or tokens.',
    },
    collections: {
      type: 'array',
      required: true,
      description:
        'Groups of stories, most relevant first, each `{ "title", "rationale", "storyIds" }`: the title says **what** the group is, as a person would say it (plain text); the rationale says **why** it matters to the user, in one or two sentences (plain text); storyIds are the stories it shows, in order. Prefer 2-5 groups.',
    },
    changedFiles: {
      type: 'array',
      required: true,
      description:
        'Paths of the files you changed, most central first. Pass `[]` only when no code changed (the user only asked to see stories).',
    },
  },
  run: async (input, ctx) => {
    const sent = readReview(input);
    if (sent.kind === 'problems')
      return failed(
        `Invalid arguments for \`${ctx.ref('review', 'create')}\`:\n\n${sent.problems.join('\n')}`,
      );
    const { review } = sent;
    const project = await ctx.project();
    const origin = (ctx.origin ?? `http://localhost:${String(project.port)}`).replace(/\/$/u, '');
    const res = await publish(origin, review);
    if (res === undefined)
      return failed(
        `\`${ctx.ref('review', 'create')}\` requires a running soroe dev server, and none was found for this project. Start it first with \`bunx soroe dev\`, then re-run this command.`,
      );
    const refused = await readBody(Refused, res);
    const unknownIds = refused?.unknownIds ?? [];
    if (unknownIds.length > 0) return failed(unknownIdsMessage(unknownIds, ctx));
    if (!res.ok)
      return failed(`The dev server did not take the review (HTTP ${String(res.status)}).`);
    const { collections, changedFiles } = review;
    const storyCount = collections.reduce((n, c) => n + c.storyIds.length, 0);
    const browse = changedFiles.length === 0;
    const reviewUrl = `${origin}/?path=${REVIEW_PAGE_PATH}`;
    const data = {
      reviewUrl,
      collectionCount: collections.length,
      storyCount,
      instructions: instructions(reviewUrl, storyCount, browse),
    };
    const markdown = `Review applied: ${String(data.collectionCount)} collection${data.collectionCount === 1 ? '' : 's'}, ${String(storyCount)} ${noun(storyCount)}. ${data.instructions}`;
    return { ok: true, markdown, data };
  },
};

export const reviewToolset: Toolset = {
  id: 'review',
  description: 'Create a curated review of stories in the running dev server.',
  tools: [create],
};

import { buildArgsParam } from '../csf/urlArgs';
/**
 * `stories preview`: links that open stories in the running dev server, with args and globals in
 * the URL. Same arguments and output as Storybook 11's.
 */
import { isRecord } from '../guards';
import { findStoryIds, isStoryInput } from './storyIds';
import type { Tool, ToolContext } from './toolset';

type Preview =
  | { title: string; name: string; previewUrl: string }
  | { input: unknown; error: string };

/** Whether a dev server answers at `origin`. */
async function running(origin: string): Promise<boolean> {
  try {
    const res = await fetch(`${origin}/index.json`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch {
    return false;
  }
}

const plain = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

export const previewTool: Tool = {
  name: 'preview',
  title: 'Get story preview URLs',
  devServer: true,
  description: (ref) =>
    `Get links to stories in the running soroe dev server, while you work on a story or when the user asks for a link to one. Needs \`bunx soroe dev\` to be running.\nDo not end a browse request or a requested review with these links: create a review with ${ref('review', 'create')} instead (with changedFiles: [] when no code changed) and link that.`,
  args: {
    stories: {
      type: 'array',
      required: true,
      description:
        'Stories to link: `{ "storyId": "…" }` with ids from the docs or stories tools, or `{ "absoluteStoryPath": "…", "exportName": "…" }` when you are editing that story file. Each can add `props` (args to show the story with) and `globals` (such as `{ "theme": "dark" }`).',
    },
  },
  run: async ({ stories }, ctx: ToolContext) => {
    const project = await ctx.project();
    const origin = ctx.origin ?? `http://localhost:${String(project.port)}`;
    if (ctx.transport === 'cli' && !(await running(origin))) {
      const message = `\`${ctx.ref('stories', 'preview')}\` requires a running soroe dev server, and none was found for this project. Start it first with \`bunx soroe dev\`, then re-run this command.`;
      return { ok: false, markdown: message, data: { error: message } };
    }
    const inputs = (Array.isArray(stories) ? stories : []).filter((s) => isStoryInput(s));
    const found = findStoryIds(project.root, Object.values(project.index.entries), inputs);
    const results = found.map((f, i): Preview => {
      const input: unknown = inputs[i];
      if ('errorMessage' in f) return { input, error: f.errorMessage };
      let previewUrl = `${origin}/?path=/story/${f.entry.id}`;
      const args = buildArgsParam({}, plain(plain(input)['props']));
      if (args !== '') previewUrl += `&args=${args}`;
      const globals = buildArgsParam({}, plain(plain(input)['globals']));
      if (globals !== '') previewUrl += `&globals=${globals}`;
      return { title: f.entry.title, name: f.entry.name, previewUrl };
    });
    const review = ctx.ref('review', 'create');
    // where a review is the better answer, the links say so (as in Storybook)
    const instructions = results.some((r) => 'previewUrl' in r)
      ? `These preview links are for iterating or sharing a specific story — they are not how a browse request or a requested review ends. The ${review} tool is available in this session: when the user (or the agent instructions of the project) asked for a review, or the user asked to see a set of stories, create the review with **${review}** and link that instead.`
      : undefined;
    const blocks = results.map((r) => ('error' in r ? r.error : r.previewUrl));
    const markdown = [...blocks, ...(instructions === undefined ? [] : [instructions])].join(
      '\n\n',
    );
    // as in Storybook, a story that is not found does not fail the call
    return { ok: true, markdown, data: { stories: results, instructions } };
  },
};

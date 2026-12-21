/**
 * `stories preview`: links that open stories in the running dev server, with args and globals in
 * the URL. Same arguments and output as Storybook 11's.
 */
import { isRecord } from '../guards';
import { buildArgsParam } from '../urlArgs';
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
  description: () =>
    'Get links to stories in the running soroe dev server, while you work on a story or when the user asks for a link to one. Needs `bunx soroe dev` to be running.',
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
    const origin = ctx.origin ?? `http://127.0.0.1:${String(project.port)}`;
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
    const markdown = results.map((r) => ('error' in r ? r.error : r.previewUrl)).join('\n\n');
    // as in Storybook, a story that is not found does not fail the call
    return { ok: true, markdown, data: { stories: results } };
  },
};

/** `soroe tools stories preview`: links to stories in the running dev server. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { runTools } from '../../src/server/tools/cli';
import { mcpResponse } from '../../src/server/tools/mcp';
import { toolSources } from '../../src/server/tools/sources';
import { pick } from '../support/helpers';

const root = await mkdtemp(join(tmpdir(), 'soroe-preview-'));
await Bun.write(join(root, 'soroe.config.js'), "export default { renderer: 'vanilla' };\n");
await Bun.write(
  join(root, 'src/Button.stories.js'),
  "export default { title: 'Button' };\nexport const Primary = {};\nexport const Large = { name: 'Big one' };\n",
);
// stands in for the dev server: only whether it answers matters
const server = Bun.serve({ port: 0, fetch: () => Response.json({ v: 5, entries: {} }) });
afterAll(async () => {
  await server.stop(true);
  await rm(root, { recursive: true, force: true });
});

let calls = 0;
async function tools(...args: string[]): Promise<{ code: number; out: string }> {
  calls += 1;
  const output = join(root, '.out', `${String(calls)}.txt`);
  const code = await runTools([...args, '--cwd', root, '-o', output]);
  const text = await Bun.file(output).text();
  return { code, out: text.trimEnd() };
}

const nudge = (review: string): string =>
  `These preview links are for iterating or sharing a specific story — they are not how a browse request or a requested review ends. The ${review} tool is available in this session: when the user (or the agent instructions of the project) asked for a review, or the user asked to see a set of stories, create the review with **${review}** and link that instead.`;

const STORIES = JSON.stringify([
  { storyId: 'button--primary' },
  { storyId: 'button--primry' },
  {
    absoluteStoryPath: join(root, 'src/Button.stories.js'),
    exportName: 'Large',
    props: { label: 'Hi there', disabled: true, count: 3, obj: { a: 'b c' } },
    globals: { theme: 'dark', backgrounds: { value: '#000' } },
  },
]);

test('links with args and globals, and the closest ids for an unknown one', async () => {
  const port = String(server.port);
  expect(await tools('-p', port, 'stories', 'preview', '--stories', STORIES)).toEqual({
    code: 0,
    out: [
      `http://localhost:${port}/?path=/story/button--primary`,
      'No story found for story ID "button--primry". Did you mean "button--primary", "button--large"?',
      `http://localhost:${port}/?path=/story/button--large&args=label:Hi+there;disabled:!true;count:3;obj.a:b+c&globals=theme:dark;backgrounds.value:!hex(000)`,
      nudge('bunx soroe tools review create'),
    ].join('\n\n'),
  });
});

test('without a running dev server', async () => {
  const none = await tools('--port', '1', 'stories', 'preview', '--stories', '[]');
  expect(none).toEqual({
    code: 1,
    out: '`bunx soroe tools stories preview` requires a running soroe dev server, and none was found for this project. Start it first with `bunx soroe dev`, then re-run this command.',
  });
});

test('over MCP, links point where the client reached the dev server', async () => {
  const sources = toolSources(async () => {
    const config = await loadConfig(root);
    const { index } = await buildIndex(config);
    return { config, index };
  });
  const req = new Request('http://example.test:7000/mcp', {
    method: 'POST',
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'stories-preview', arguments: { stories: [{ storyId: 'button--primary' }] } },
    }),
  });
  const res = await mcpResponse(req, sources);
  const content = pick(await res.json(), 'result', 'content');
  expect(Array.isArray(content) ? pick(content[0], 'text') : undefined).toBe(
    `http://example.test:7000/?path=/story/button--primary\n\n${nudge('review-create')}`,
  );
});

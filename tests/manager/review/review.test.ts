/** `soroe tools review create` against a real dev server, and the review it keeps. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../../../src/server/dev/server';
import { createReviewStore } from '../../../src/server/review/store';
import { runTools } from '../../../src/server/tools/cli';
import { readReview, type NewReview } from '../../../src/shared/options/reviews';
import { pick } from '../../support/helpers';

function review(title: string, storyIds: string[], changedFiles = ['src/Button.ts']): NewReview {
  const collections = [{ title: 'Buttons', rationale: 'The changed component.', storyIds }];
  const description = 'The **primary** `Button`.';
  const sent = readReview({ title, description, collections, changedFiles });
  if (sent.kind === 'problems') throw new Error(sent.problems.join('\n'));
  return sent.review;
}

describe('the review store', () => {
  test('the first review shows at once, a newer one waits until it is taken', () => {
    let now = 100;
    const store = createReviewStore(() => now);
    expect(store.state()).toEqual({ current: null, pending: null });
    store.publish(review('One', ['a--b']));
    now = 200;
    store.publish(review('Two', ['a--c']));
    expect(store.state().current).toMatchObject({ title: 'One' });
    expect(store.state().pending).toMatchObject({ title: 'Two', createdAt: 200 });
    store.accept();
    expect(store.state()).toMatchObject({ current: { title: 'Two' }, pending: null });
    // nothing waiting: taking it again changes nothing
    store.accept();
    expect(store.state().current).toMatchObject({ title: 'Two' });
  });

  test('files changed after a review mark it stale, once', () => {
    const store = createReviewStore(() => 100);
    store.publish(review('One', ['a--b']));
    expect(store.markStale(100)).toBe(false);
    expect(store.markStale(150)).toBe(true);
    expect(store.markStale(160)).toBe(false);
    expect(store.state().current?.stale).toBe(true);
    store.dismiss();
    expect(store.state()).toEqual({ current: null, pending: null });
  });

  test('the state is a copy', () => {
    const store = createReviewStore();
    store.publish(review('One', ['a--b']));
    store.state().current?.collections[0]?.storyIds.pop();
    expect(store.state().current).toMatchObject({ collections: [{ storyIds: ['a--b'] }] });
  });

  test('what is wrong with a review, one line each', () => {
    expect(readReview('x')).toEqual({
      kind: 'problems',
      problems: ['- the review must be an object'],
    });
    expect(readReview({ title: 1, collections: [{ title: 'a' }] })).toEqual({
      kind: 'problems',
      problems: [
        '- `title`: expected string of 1 to 500 characters',
        '- `description`: expected string of up to 20000 characters',
        '- `collections`: expected an array of `{ title, rationale, storyIds }` (title: 1 to 500 characters, rationale: up to 5000 characters)',
        '- `changedFiles`: expected an array of strings of 1 to 4096 characters',
      ],
    });
    const long = { ...review('One', ['a--b']), title: 'x'.repeat(501) };
    expect(readReview(long)).toMatchObject({
      problems: ['- `title`: expected string of 1 to 500 characters'],
    });
  });
});

let dir: string;
let srv: DevServer;
let origin: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-review-'));
  await Bun.write(join(dir, 'soroe.config.js'), "export default { renderer: 'vanilla' };\n");
  await Bun.write(
    join(dir, 'src/Button.stories.js'),
    "export default { title: 'Button', tags: ['autodocs'] };\nexport const Primary = { render: () => '<button>Hi</button>' };\nexport const Large = { render: () => '<button>Big</button>' };\n",
  );
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_306 });
  origin = srv.url.replace(/\/$/u, '');
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

let calls = 0;
async function tools(...args: string[]): Promise<{ code: number; out: string }> {
  calls += 1;
  const output = join(dir, '.out', `${String(calls)}.txt`);
  const code = await runTools([...args, '--cwd', dir, '-o', output]);
  const text = await Bun.file(output).text();
  return { code, out: text.trimEnd() };
}

async function state(): Promise<unknown> {
  const res = await fetch(`${origin}/__soroe/review`);
  return res.json();
}
const status = async (url: string, method: string): Promise<number> => {
  const res = await fetch(url, { method });
  return res.status;
};

describe('review create', () => {
  test('publishes the review and says how to end the answer', async () => {
    const { port } = new URL(origin);
    const input = JSON.stringify(review('Buttons', ['button--primary', 'button--large']));
    const { code, out } = await tools('-p', port, 'review', 'create', '--input', input);
    expect(code).toBe(0);
    expect(out)
      .toBe(`Review applied: 1 collection, 2 stories. End your final response with these three lines, copied unchanged:

## 👀 Review your changes
The review shows the 2 stories most relevant for you to review right now. Because this is AI-curated, results may be inaccurate or incomplete.
👉 [Open the review page](http://localhost:${port}/?path=/review/)

Above these three lines, first answer the user's request, such as what you changed or the stories they asked to see. Your final response ends with the three lines, with nothing after them.`);
    expect(await state()).toMatchObject({ current: { title: 'Buttons' }, pending: null });
  });

  test('a browse request (no changed files) and a newer review waiting to be taken', async () => {
    const ws = new WebSocket(`${origin.replace('http', 'ws')}/__soroe/ws`);
    const opened = Promise.withResolvers<undefined>();
    ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
    await opened.promise;
    const pushed = Promise.withResolvers<unknown>();
    ws.addEventListener('message', (e) => {
      const msg: unknown = JSON.parse(String(e.data));
      if (pick(msg, 'type') === 'review') pushed.resolve(msg);
    });
    const { port } = new URL(origin);
    const input = JSON.stringify(review('Just one', ['button--large'], []));
    const { code, out } = await tools('-p', port, 'review', 'create', '--input', input);
    expect(code).toBe(0);
    expect(out).toContain(
      '## 👀 See the stories\nThe review shows the 1 story you asked to see. Because',
    );
    expect(await pushed.promise).toMatchObject({
      review: { current: { title: 'Buttons' }, pending: { title: 'Just one' } },
    });
    ws.close();
    const accepted = await fetch(`${origin}/__soroe/review/accept`, { method: 'POST' });
    expect(await accepted.json()).toMatchObject({ current: { title: 'Just one' }, pending: null });
  });

  test('refuses ids that are not stories of the index (docs pages too)', async () => {
    const { port } = new URL(origin);
    const input = JSON.stringify(review('Bad', ['button--docs', 'button--primry']));
    expect(await tools('-p', port, 'review', 'create', '--input', input)).toEqual({
      code: 1,
      out: 'Refusing to create review: 2 story IDs are not backed by a story entry in the live story index (docs entries cannot be review slots):\n- button--docs\n- button--primry',
    });
    expect(await state()).toMatchObject({ current: { title: 'Just one' } });
  });

  test('over MCP: links where the client reached the server, and how to find real ids', async () => {
    const call = async (args: unknown): Promise<string> => {
      // the dev server's own /mcp endpoint
      const res = await fetch(`${origin}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'review-create', arguments: args },
        }),
      });
      const content = pick(await res.json(), 'result', 'content');
      return String(Array.isArray(content) ? pick(content[0], 'text') : '');
    };
    expect(await call(review('Via MCP', ['button--primary']))).toContain(
      `👉 [Open the review page](${origin}/?path=/review/)`,
    );
    const refused = await call(review('Bad', ['button--nope']));
    expect(refused).toContain('- `button--nope`\n\nThis usually means the IDs were inferred');
    expect(refused).toContain('`stories-find-by-component`');
  });

  test('bad arguments, a broken body and other methods', async () => {
    const { port } = new URL(origin);
    const bad = await tools('-p', port, 'review', 'create', '--input', '{"title":"x"}');
    expect(bad.code).toBe(1);
    expect(bad.out).toStartWith('Invalid arguments for `bunx soroe tools review create`:');
    expect(bad.out).toContain('`description`: required');
    const json = { 'content-type': 'application/json' };
    const res = await fetch(`${origin}/__soroe/review`, {
      method: 'POST',
      headers: json,
      body: '{',
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ problems: ['- the review must be an object'] });
    expect(await status(`${origin}/__soroe/review`, 'PUT')).toBe(405);
    expect(await status(`${origin}/__soroe/review/nope`, 'POST')).toBe(404);
  });

  test('a website cannot publish, take or dismiss a review', async () => {
    const before = await state();
    const post = async (
      path: string,
      headers: Record<string, string>,
      body?: string,
    ): Promise<number> => {
      const res = await fetch(`${origin}/__soroe/review${path}`, {
        method: 'POST',
        headers,
        body: body ?? null,
      });
      return res.status;
    };
    const text = JSON.stringify({
      title: 't',
      description: 'd',
      collections: [],
      changedFiles: [],
    });
    // a form of another site: it cannot send JSON, and it says where it comes from
    expect(await post('', { 'content-type': 'text/plain' }, text)).toBe(403);
    expect(
      await post('', { 'content-type': 'application/json', origin: 'https://evil.example' }, text),
    ).toBe(403);
    expect(await post('/accept', { origin: 'https://evil.example' })).toBe(403);
    expect(await post('/dismiss', { origin: 'https://evil.example' })).toBe(403);
    expect(await post('/dismiss', { origin: 'null' })).toBe(403);
    expect(await state()).toEqual(before);
  });

  test('a file change marks the review stale; dismissing clears it', async () => {
    await Bun.sleep(5);
    const rebuilt = srv.rebuild();
    await Bun.write(join(dir, 'src/Other.js'), 'export const x = 1;\n');
    await rebuilt;
    expect(pick(await state(), 'current', 'stale')).toBe(true);
    const dismissed = await fetch(`${origin}/__soroe/review/dismiss`, { method: 'POST' });
    expect(await dismissed.json()).toEqual({ current: null, pending: null });
  });

  test('without a running dev server', async () => {
    const input = JSON.stringify(review('x', ['button--primary']));
    expect(await tools('-p', '1', 'review', 'create', '--input', input)).toEqual({
      code: 1,
      out: '`bunx soroe tools review create` requires a running soroe dev server, and none was found for this project. Start it first with `bunx soroe dev`, then re-run this command.',
    });
  });

  test('the help says it needs the dev server', async () => {
    const { out } = await tools('review', 'create', '--help');
    expect(out.split('\n').slice(0, 3)).toEqual([
      'Usage: bunx soroe tools review create [--key value ...]',
      '',
      'Execution: requires a running soroe dev server; start it first.',
    ]);
  });
});

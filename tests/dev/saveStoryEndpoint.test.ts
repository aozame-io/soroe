/** `POST /__soroe/save-story`: どのファイルを書き、何を断るか。 */
import { beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../../src/config/config';
import { isRecord } from '../../src/guards';
import { buildIndex } from '../../src/indexer/indexer';
import { SAVE_STORY_ENDPOINT, saveStoryHandler } from '../../src/saveStory/endpoint';

const TARGET = `http://localhost:6006${SAVE_STORY_ENDPOINT}`;
const SOURCE = `export default { title: 'Button' };
export const Primary = { args: { label: 'Hi' } };
export const Shared = { args: Primary.args };
`;

let root = '';
let file = '';
let handler: (req: Request) => Promise<Response>;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'soroe-save-'));
  file = join(root, 'src/Button.stories.ts');
  await mkdir(join(root, 'src'));
  await Bun.write(file, SOURCE);
  const config = await loadConfig(root, { renderer: 'vanilla' });
  const { index } = await buildIndex(config);
  handler = saveStoryHandler(async () => ({ root, index }));
});

const post = (body: unknown, headers: Record<string, string> = {}): Request =>
  new Request(TARGET, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

async function send(body: unknown): Promise<[number, unknown]> {
  const res = await handler(post(body));
  const answer: unknown = await res.json();
  return [res.status, isRecord(answer) ? (answer['payload'] ?? answer['error']) : answer];
}
const saved = (): Promise<string> => Bun.file(file).text();

describe('save story endpoint', () => {
  test('writes changed args, dates included', async () => {
    const args = { label: 'Bye', at: { __date: '2026-01-02T00:00:00.000Z' }, list: [1] };
    expect(await send({ csfId: 'button--primary', args })).toEqual([
      200,
      { sourceStoryName: 'Primary' },
    ]);
    expect(await saved()).toContain(
      "label: 'Bye',\n  at: new Date('2026-01-02T00:00:00.000Z'),\n  list: [1],\n",
    );
  });

  test('adds a new story and keeps CRLF line endings', async () => {
    await Bun.write(file, SOURCE.replaceAll('\n', '\r\n'));
    const body = { csfId: 'button--primary', name: 'MyStory', args: { label: 'x' }, unchanged: {} };
    expect(await send(body)).toEqual([
      200,
      { sourceStoryName: 'Primary', newStoryName: 'My Story', newStoryId: 'button--my-story' },
    ]);
    const text = await saved();
    expect(text).toContain("export const MyStory = {\r\n  args: {\r\n    label: 'x',\r\n");
    expect(text.replaceAll('\r\n', '')).not.toContain('\n');
  });

  test('formats the file with the Prettier the project has and configures', async () => {
    const dir = join(root, 'node_modules/prettier');
    await Bun.write(join(dir, 'package.json'), '{"name":"prettier","main":"index.js"}');
    const prettier = (config: string): Promise<number> =>
      Bun.write(
        join(dir, 'index.js'),
        `exports.resolveConfig = async (f, o) => (${config});
         exports.format = async (code, o) => '// ' + JSON.stringify({ ...o, filepath: 0 }) + '\\n' + code;`,
      );
    await prettier('o ? { semi: true, tabWidth: 2 } : { semi: true }');
    await send({ csfId: 'button--primary', args: { label: 'x' } });
    expect(await saved()).toStartWith('// {"semi":true,"tabWidth":2,"filepath":0}\n');
  });

  test('answers why a story cannot be saved and leaves the file alone', async () => {
    const primary = { csfId: 'button--primary', args: {} };
    const cases: [unknown, number, RegExp][] = [
      [{ csfId: 'button--nope', args: {} }, 422, /not found/u],
      [{ csfId: 'button--shared', args: { a: 1 } }, 422, /not an object written/u],
      [{ ...primary, name: 'Shared' }, 422, /already exists/u],
      [{ ...primary, name: 'primary' }, 422, /already exists/u],
      [{ ...primary, name: 'a-b' }, 422, /Invalid story name/u],
      [{ ...primary, name: 'class' }, 422, /Invalid story name/u],
      [{ ...primary, name: 1 }, 400, /Invalid request/u],
      [{ args: {} }, 400, /Invalid request/u],
    ];
    // oxlint-disable-next-line no-restricted-syntax -- 同じファイルを相手にするので順番に
    for (const [body, status, message] of cases) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      expect(await send(body)).toEqual([status, expect.stringMatching(message)]);
    }
    expect(await saved()).toBe(SOURCE);
  });

  test('refuses other methods and cross-site requests', async () => {
    const body = { csfId: 'button--primary', args: { label: 'x' } };
    const statuses = await Promise.all(
      [
        new Request(TARGET),
        new Request(TARGET, { method: 'POST', body: JSON.stringify(body) }),
        post(body, { origin: 'https://evil.example' }),
      ].map(async (req) => {
        const res = await handler(req);
        return res.status;
      }),
    );
    expect(statuses).toEqual([405, 403, 403]);
    expect(await saved()).toBe(SOURCE);
  });

  test('reports an unexpected failure without its details', async () => {
    const logged = spyOn(console, 'error').mockImplementation(() => undefined);
    const broken = saveStoryHandler(() => Promise.reject(new Error('secret')));
    const res = await broken(post({ csfId: 'a--b' }));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain('secret');
    logged.mockRestore();
  });
});

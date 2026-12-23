/**
 * `POST /__soroe/save-story` of the dev server: writes args changed in the Controls panel to the
 * story's file, as Storybook's "Update story" / "Create new story" do.
 *
 * Only story files of the index are written, and only for a JSON request from the catalog's own page.
 */
import { extname, resolve } from 'node:path';

import { storyNameFromExport, toId } from '../csf/csf';
import { isRecord } from '../guards';
import { log } from '../log';
import { isOwnJsonRequest, type HostRules } from '../request/hosts';
import type { Args, IndexEntry, StoryIndex } from '../types';
import { duplicateStory } from './duplicate';
import { updateArgs } from './edit';
import { SaveStoryError } from './error';
import { formatLikeProject } from './format';

export const SAVE_STORY_ENDPOINT = '/__soroe/save-story';

/** What the manager sends; `date` values travel as `{ __date: ISO string }`. */
type Payload = { csfId: string; name: string | undefined; args: Args; unchanged: Args };

type SavedStory = {
  sourceStoryName: string;
  newStoryId?: string | undefined;
  newStoryName?: string | undefined;
};

function reviveDates(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((v: unknown) => reviveDates(v));
  if (!isRecord(value)) return value;
  if (typeof value['__date'] === 'string') return new Date(value['__date']);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, reviveDates(v)]));
}

const toArgs = (value: unknown): Args => {
  const revived = reviveDates(value);
  return isRecord(revived) ? revived : {};
};

function readPayload(body: unknown): Payload | undefined {
  if (!isRecord(body) || typeof body['csfId'] !== 'string') return undefined;
  const { csfId, name } = body;
  if (name !== undefined && typeof name !== 'string') return undefined;
  return { csfId, name, args: toArgs(body['args']), unchanged: toArgs(body['unchanged']) };
}

const LOADERS: Record<string, 'js' | 'ts' | 'tsx' | 'jsx'> = {
  '.js': 'jsx',
  '.mjs': 'jsx',
  '.jsx': 'jsx',
  '.ts': 'ts',
  '.mts': 'ts',
  '.tsx': 'tsx',
};

function exportsOf(code: string, file: string): string[] {
  return new Bun.Transpiler({ loader: LOADERS[extname(file)] ?? 'tsx' }).scan(code).exports;
}

const sorted = (names: string[]): string => names.toSorted((a, b) => (a < b ? -1 : 1)).join('\n');

/** An edit is only written when the file still parses and has the exports it should have. */
function assertValid(before: string, after: string, file: string, added: string[]): void {
  let exports: string[] | undefined;
  try {
    exports = exportsOf(after, file);
  } catch {
    exports = undefined;
  }
  if (exports === undefined || sorted(exports) !== sorted([...exportsOf(before, file), ...added]))
    throw new SaveStoryError('Cannot save the story: the result would not be a valid story file.');
}

/** `name` can be the variable of a new export. */
function isExportName(name: string): boolean {
  if (!/^[A-Za-z_$][\w$]*$/u.test(name)) return false;
  try {
    return exportsOf(`export const ${name} = {};`, 'name.ts').includes(name);
  } catch {
    return false;
  }
}

function sourceOf(index: StoryIndex, { csfId }: Payload): IndexEntry {
  const entry = index.entries[csfId];
  if (
    entry?.type !== 'story' ||
    entry.subtype === 'test' ||
    !(extname(entry.importPath) in LOADERS)
  )
    throw new SaveStoryError('Source story not found.');
  return entry;
}

async function save(root: string, index: StoryIndex, payload: Payload): Promise<SavedStory> {
  const { csfId, name, args, unchanged } = payload;
  const entry = sourceOf(index, payload);
  const file = resolve(root, entry.importPath);
  const text = await Bun.file(file).text();
  const code = text.replaceAll('\r\n', '\n');
  const jsx = LOADERS[extname(file)] !== 'ts';
  const { exportName } = entry;
  const result: SavedStory = { sourceStoryName: storyNameFromExport(exportName) };
  let edited: string;
  if (name === undefined) {
    edited = updateArgs(code, exportName, args, jsx);
  } else {
    if (!isExportName(name))
      throw new SaveStoryError(`Invalid story name: ${JSON.stringify(name)}`);
    result.newStoryName = storyNameFromExport(name);
    result.newStoryId = toId(csfId.split('--')[0] ?? '', result.newStoryName);
    if (exportsOf(code, file).includes(name) || result.newStoryId in index.entries)
      throw new SaveStoryError('Story already exists.');
    edited = duplicateStory(code, exportName, { name, changed: args, unchanged }, jsx);
  }
  assertValid(code, edited, file, name === undefined ? [] : [name]);
  const formatted = await formatLikeProject(file, edited);
  await Bun.write(file, text === code ? formatted : formatted.replaceAll(/\r?\n/gu, '\r\n'));
  return result;
}

const failure = (error: string, status: number): Response =>
  Response.json({ success: false, error }, { status });

export function saveStoryHandler(
  current: () => Promise<{ root: string; index: StoryIndex }>,
  hosts?: () => HostRules,
): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== 'POST') return failure('Use POST', 405);
    if (!isOwnJsonRequest(req, hosts?.())) return failure('Forbidden', 403);
    const payload = readPayload(await req.json().catch(() => undefined));
    if (payload === undefined) return failure('Invalid request', 400);
    try {
      const { root, index } = await current();
      return Response.json({ success: true, payload: await save(root, index, payload) });
    } catch (error) {
      if (error instanceof SaveStoryError) return failure(error.message, 422);
      log.error(`Saving a story failed: ${String(error)}`);
      return failure('Unknown error. Check the output of the dev server.', 500);
    }
  };
}

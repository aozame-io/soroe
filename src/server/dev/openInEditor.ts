/**
 * `POST /__soroe/open-in-editor` of the dev server: opens a project file in the user's
 * editor with `Bun.openInEditor` (`$VISUAL` / `$EDITOR`, or `[debug] editor` in bunfig.toml), like
 * Storybook's "Open in editor".
 *
 * Only files inside the project open, and only for a JSON request from the catalog's own page.
 */
import { isAbsolute, join, relative, resolve } from 'node:path';

import { fallback, object, optional, type InferOutput } from '#vendor/valibot.js';

import { fieldsOf } from '../../shared/model/lists';
import { Path } from '../../shared/model/names';
import { readBody } from '../../shared/model/read';
import { readToml } from '../../shared/model/readToml';
import { amount } from '../../shared/model/text';
import { isOwnJsonRequest, type HostRules } from '../../shared/request/hosts';

export const OPEN_IN_EDITOR_ENDPOINT = '/__soroe/open-in-editor';

/** Counted from 1. One that is none is left out: the file opens at its start. */
const Position = fallback(
  optional(amount('Position', { min: 1, max: 1_000_000_000, whole: true })),
  undefined,
);
const Payload = object({ file: Path, line: Position, column: Position });
type Payload = InferOutput<typeof Payload>;

const Bunfig = fieldsOf({ debug: fieldsOf({ editor: Path }) });

/** GUI editors `Bun.openInEditor` finds on the PATH by itself. */
const KNOWN_EDITORS = [
  'code',
  'code-insiders',
  'codium',
  'cursor',
  'subl',
  'atom',
  'mate',
  'idea',
  'webstorm',
];

export const NO_EDITOR =
  'No editor found. Set $VISUAL or $EDITOR, or `[debug] editor` in bunfig.toml.';

export type EditorLookup = {
  env: Record<string, string | undefined>;
  which: (bin: string) => string | null;
};

const defaultLookup: EditorLookup = { env: process.env, which: (bin) => Bun.which(bin) };

async function bunfigEditor(root: string): Promise<boolean> {
  try {
    const bunfig = readToml(Bunfig, await Bun.file(join(root, 'bunfig.toml')).text());
    return bunfig?.debug?.editor !== undefined;
  } catch {
    return false;
  }
}

/**
 * Whether `Bun.openInEditor` has an editor to open. It does nothing, without an error, when it
 * finds none, so the catalog checks first and tells the user how to set one.
 */
export async function hasEditor(
  root: string,
  lookup: EditorLookup = defaultLookup,
): Promise<boolean> {
  if ((lookup.env['VISUAL'] ?? '') !== '' || (lookup.env['EDITOR'] ?? '') !== '') return true;
  if (await bunfigEditor(root)) return true;
  return KNOWN_EDITORS.some((bin) => lookup.which(bin) !== null);
}

const reply = (payload: Partial<Payload>, error: string | null, status = 200): Response =>
  Response.json({ ...payload, error }, { status });

export function openInEditorHandler(
  root: () => string,
  open: typeof Bun.openInEditor = Bun.openInEditor,
  lookup: EditorLookup = defaultLookup,
  hosts?: () => HostRules,
): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== 'POST') return reply({}, 'Use POST', 405);
    if (!isOwnJsonRequest(req, hosts?.())) return reply({}, 'Forbidden', 403);
    const payload = await readBody(Payload, req);
    if (payload === undefined) return reply({}, 'No file was provided to open', 400);
    const path = resolve(root(), payload.file);
    const rel = relative(root(), path);
    if (rel.startsWith('..') || isAbsolute(rel))
      return reply(payload, 'The file is outside the project', 403);
    if (!(await Bun.file(path).exists()))
      return reply(payload, `No such file: ${payload.file}`, 404);
    if (!(await hasEditor(root(), lookup))) return reply(payload, NO_EDITOR, 500);
    try {
      open(path, {
        ...(payload.line === undefined ? {} : { line: payload.line }),
        ...(payload.column === undefined ? {} : { column: payload.column }),
      });
      return reply(payload, null);
    } catch (error) {
      return reply(payload, error instanceof Error ? error.message : String(error), 500);
    }
  };
}

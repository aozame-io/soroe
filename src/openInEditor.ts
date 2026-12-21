/**
 * `POST /__web-catalog/open-in-editor` of the dev server: opens a project file in the user's
 * editor with `Bun.openInEditor` (`$VISUAL` / `$EDITOR`, or `[debug] editor` in bunfig.toml), like
 * Storybook's "Open in editor".
 *
 * Only files inside the project open, and only for a JSON request from the catalog's own page: a
 * cross-site page cannot send `content-type: application/json` without a CORS preflight, which
 * this endpoint never allows.
 */
import { isAbsolute, join, relative, resolve } from 'node:path';

import { isRecord } from './guards';

export const OPEN_IN_EDITOR_ENDPOINT = '/__web-catalog/open-in-editor';

type Payload = { file: string; line?: number | undefined; column?: number | undefined };

const optionalNumber = (v: unknown): number | undefined =>
  typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : undefined;

function readPayload(body: unknown): Payload | undefined {
  if (!isRecord(body) || typeof body['file'] !== 'string' || body['file'] === '') return undefined;
  return {
    file: body['file'],
    line: optionalNumber(body['line']),
    column: optionalNumber(body['column']),
  };
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  return origin === null || origin === new URL(req.url).origin;
}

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
    const parsed: unknown = Bun.TOML.parse(await Bun.file(join(root, 'bunfig.toml')).text());
    const debug = isRecord(parsed) ? parsed['debug'] : undefined;
    return isRecord(debug) && typeof debug['editor'] === 'string' && debug['editor'] !== '';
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
): (req: Request) => Promise<Response> {
  return async (req) => {
    if (req.method !== 'POST') return reply({}, 'Use POST', 405);
    if (!(req.headers.get('content-type') ?? '').startsWith('application/json') || !sameOrigin(req))
      return reply({}, 'Forbidden', 403);
    const payload = readPayload(await req.json().catch(() => undefined));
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

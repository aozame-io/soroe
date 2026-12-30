/**
 * `GET /__soroe/docgen` of the dev server: the docgen of a component a package exports. The
 * dev server doesn't read packages' type declarations when it starts; a story's docgen module asks
 * for them when the story is opened (production builds read them at build time).
 */
import { isAbsolute, relative, resolve } from 'node:path';

import { object, optional } from '#vendor/valibot.js';

import { Path, Word } from '../../shared/model/names';
import { read } from '../../shared/model/read';
import { text } from '../../shared/model/text';
import { packageComponentDoc } from './packages';

export const PACKAGE_DOCGEN_ENDPOINT = '/__soroe/docgen';

/** A package component: its import, export, static member and the story folder (from the root). */
export type PackageQuery = {
  spec: string;
  name: string;
  member?: string | undefined;
  from: string;
};

export function packageQueryUrl(q: PackageQuery): string {
  const params = new URLSearchParams({ spec: q.spec, name: q.name, from: q.from });
  if (q.member !== undefined) params.set('member', q.member);
  return `${PACKAGE_DOCGEN_ENDPOINT}?${params.toString()}`;
}

/** Docgen read so far, by query (packages don't change while the server runs). */
const docs = new Map<string, ReturnType<typeof packageComponentDoc>>();

const Query = object({
  spec: Path,
  name: Word,
  member: optional(Word),
  /** Empty: the root itself. */
  from: text('Folder', { min: 0, max: 4096 }),
});

function docFor(root: string, search: URLSearchParams): ReturnType<typeof packageComponentDoc> {
  const query = read(Query, Object.fromEntries(search));
  if (query === undefined) return undefined;
  const { spec, name, member, from } = query;
  const dir = resolve(root, from);
  // only folders of the project are looked up from
  const rel = relative(root, dir);
  if (rel.startsWith('..') || isAbsolute(rel)) return undefined;
  const key = JSON.stringify([spec, name, member, from]);
  if (!docs.has(key)) docs.set(key, packageComponentDoc(spec, name, dir, member));
  return docs.get(key);
}

const queue: { root: string; url: string }[] = [];
const PREWARM_AFTER_MS = 1000;

function next(): void {
  const job = queue.shift();
  if (job === undefined) return;
  docFor(job.root, new URL(job.url, 'http://x').searchParams);
  setTimeout(next, 0);
}

/**
 * Reads `q`'s docgen while the server is idle, one component per turn of the event loop, so the
 * story opened first rarely waits for it.
 */
export function prewarm(root: string, q: PackageQuery): void {
  queue.push({ root, url: packageQueryUrl(q) });
  // after the first story had the server to itself
  if (queue.length === 1) setTimeout(next, PREWARM_AFTER_MS);
}

/** How many components are still waiting to be read. */
export const pendingPrewarm = (): number => queue.length;

/** The handler: the docgen as JSON, or `null` when the component has none. */
export function packageDocgenHandler(root: () => string): (req: Request) => Response {
  return (req) => {
    const doc = docFor(root(), new URL(req.url).searchParams);
    return Response.json(doc?.info ?? null, { headers: { 'cache-control': 'no-store' } });
  };
}

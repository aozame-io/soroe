/**
 * `soroe figma pull`: saves the Figma frames that stories name (`parameters.design`) as SVG files
 * into a static folder. The Design panel then shows them and lays them over the story, in dev, in a
 * build and in a published catalog, and none of those needs the token.
 */
import { mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { FRAMES_DIR, FRAMES_FILE, type SavedFrames } from '../addons/design/shared';
import { UsageError } from '../bundler/buildError';
import { loadConfig, type ResolvedConfig } from '../config/config';
import { isRecord } from '../guards';
import { buildIndex } from '../indexer/indexer';
import { log } from '../log';
import { framesIn, pullFrames, type Fetch } from './frames';

/** The name Figma's own tools read the token from. */
export const TOKEN_ENV = 'FIGMA_ACCESS_TOKEN';

export type PullOptions = {
  cwd: string;
  configDir?: string | undefined;
  /** `-o`: the static folder to write into, when the first one served at the root is not it. */
  out?: string | undefined;
  token: string | undefined;
  fetch?: Fetch | undefined;
  now?: (() => Date) | undefined;
};

export type PullResult = { folder: string; saved: string[]; kept: string[]; problems: string[] };

/** The folder whose files the catalog serves at its root. */
function staticFolder(config: ResolvedConfig, out: string | undefined, cwd: string): string {
  if (out !== undefined) return resolve(cwd, out);
  const atRoot = config.staticDirs.find((dir) => dir.to === '/');
  if (atRoot !== undefined) return atRoot.from;
  // No `staticDirs` and no `public/` yet: `public/` is served once it exists
  if (config.defaultStaticDirs === true) return join(config.root, 'public');
  throw new UsageError(
    'No folder of `staticDirs` is served at the root of the catalog: add one, or name it with -o <dir>.',
  );
}

async function savedBefore(dir: string): Promise<SavedFrames['frames']> {
  const parsed: unknown = await Bun.file(join(dir, FRAMES_FILE))
    .json()
    .catch(() => undefined);
  const frames = isRecord(parsed) && isRecord(parsed['frames']) ? parsed['frames'] : {};
  return Object.fromEntries(
    Object.entries(frames).flatMap(([file, value]) =>
      isRecord(value) && typeof value['pulledAt'] === 'string'
        ? [[file, { pulledAt: value['pulledAt'] }]]
        : [],
    ),
  );
}

/** Frames no story names any more would stay in the catalog for good. */
async function removeOthers(dir: string, keep: Set<string>): Promise<void> {
  const all = await readdir(dir, { recursive: true, withFileTypes: true });
  await Promise.all(
    all
      .filter((entry) => entry.isFile() && entry.name.endsWith('.svg'))
      .map((entry) => join(entry.parentPath, entry.name))
      .filter((path) => !keep.has(relative(dir, path).split(sep).join('/')))
      .map((path) => rm(path)),
  );
}

async function sourcesOf(config: ResolvedConfig): Promise<string[]> {
  const { files, errors } = await buildIndex(config);
  errors.forEach((error) => {
    log.warn(error);
  });
  const read = [...files, ...(config.preview === undefined ? [] : [config.preview])];
  return Promise.all(read.map((file) => Bun.file(file).text()));
}

export async function pull(o: PullOptions): Promise<PullResult> {
  if (o.token === undefined || o.token === '')
    throw new UsageError(
      `Set ${TOKEN_ENV} to a Figma personal access token that may read the files (scope: file_content:read).`,
    );
  const config = await loadConfig(o.cwd, { configDir: o.configDir });
  const dir = join(staticFolder(config, o.out, o.cwd), FRAMES_DIR);
  const frames = framesIn(await sourcesOf(config));
  const before = await savedBefore(dir);
  if (frames.length === 0 && Object.keys(before).length === 0)
    return { folder: dir, saved: [], kept: [], problems: [] };

  const { svgs, problems } = await pullFrames(frames, o.token, o.fetch ?? fetch);
  const pulledAt = (o.now?.() ?? new Date()).toISOString();
  const list: SavedFrames = { frames: {} };
  // Not read this time: what was saved before stays, with its date
  const missed = frames.map((frame) => frame.file).filter((file) => !svgs.has(file));
  const there = await Promise.all(missed.map((file) => Bun.file(join(dir, file)).exists()));
  const kept = missed.filter((file, i) => before[file] !== undefined && there[i] === true);
  frames.forEach(({ file }) => {
    const old = before[file];
    if (svgs.has(file)) list.frames[file] = { pulledAt };
    else if (old !== undefined && kept.includes(file)) list.frames[file] = old;
  });
  await mkdir(dir, { recursive: true });
  await Promise.all(
    [...svgs].map(async ([file, svg]) => {
      await mkdir(dirname(join(dir, file)), { recursive: true });
      await Bun.write(join(dir, file), svg);
    }),
  );
  await Bun.write(join(dir, FRAMES_FILE), `${JSON.stringify(list, null, 2)}\n`);
  await removeOthers(dir, new Set(Object.keys(list.frames)));
  return { folder: dir, saved: [...svgs.keys()].toSorted(), kept, problems };
}

/** The command: prints what happened. False when a frame is missing. */
export async function runPull(o: PullOptions): Promise<boolean> {
  const { folder, saved, kept, problems } = await pull(o);
  const where = relative(o.cwd, folder) || '.';
  problems.forEach((problem) => {
    log.warn(problem);
  });
  if (saved.length === 0 && problems.length === 0) {
    log.info(
      'no Figma frame found: stories name one with `parameters.design.url`, an address of figma.com with `node-id`',
    );
    return true;
  }
  const stayed = kept.length === 0 ? '' : `, ${String(kept.length)} kept from the last pull`;
  const frames = saved.length === 1 ? 'frame' : 'frames';
  log.info(`saved ${log.bold(String(saved.length))} Figma ${frames} → ${log.bold(where)}${stayed}`);
  return problems.length === 0;
}

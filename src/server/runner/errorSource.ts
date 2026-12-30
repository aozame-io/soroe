/**
 * Where an error of `soroe test` comes from: the page's stacks name the built scripts
 * (`http://127.0.0.1:1234/assets/iframe-1a2b.js:1:9876`); their source maps lead back to the project's files.
 */
import { realpath } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

import { PACKAGE_ROOT } from '../../shared/ownPaths';
import type { StoryResult } from '../../ui/preview/recorder';
import { readSourceMap, type DecodedMap } from '../coverage/sourceMap';

/** Lines kept of a stack: the innermost ones of the project. */
const MAX_FRAMES = 5;
const POSITION =
  /https?:\/\/[^/\s()]+\/(?<script>[^\s()?:]+\.js)(?:\?[^\s():]*)?:(?<line>\d+):(?<column>\d+)/u;
/** What `resolveAssetUrls` writes around an asset's name, after the map was made. */
const ASSET_URL = /new URL\((["'`])\.\/[^"'`/\\]+\1,import\.meta\.url\)\.href/gu;
const ASSET_URL_ADDS = 'new URL(,import.meta.url).href'.length;

type Script = { code: string; starts: number[]; map: DecodedMap };

/** soroe's own code, which is in every stack. */
const OWN = [join(PACKAGE_ROOT, 'src'), join(PACKAGE_ROOT, 'vendor')];

/**
 * `src/Button.tsx` for a source of a map, unless it is of an installed package or soroe itself.
 * Bun names files by their real path, so `roots` is the project's folder and where it really is.
 */
function projectFile(roots: readonly string[], source: string): string | undefined {
  // Bun writes the sources relative to the working directory of the build (this process)
  const path = resolve(source);
  const foreign =
    source === '' ||
    /[/\\](?:node_modules|\.soroe)[/\\]/u.test(path) ||
    OWN.some((dir) => path.startsWith(dir + sep));
  // (a component of another package of the workspace is `../ui/Button.tsx`)
  if (foreign) return undefined;
  // The way from the root that is spelled like the file is the shorter one
  const [file] = roots.map((root) => relative(root, path)).toSorted((a, b) => a.length - b.length);
  return file?.replaceAll('\\', '/');
}

export type ErrorSource = {
  /** The lines of a stack that are in the project's files (`at src/Button.tsx:12`), innermost first. */
  frames: (stack: string) => Promise<string | undefined>;
  /** A message that quotes stacks (unhandled errors), its lines pointing at the project's files. */
  message: (text: string) => Promise<string>;
};

/** Reads the scripts of the build in `outDir`, each when a stack first names it. */
export function errorSource(outDir: string, root: string): ErrorSource {
  const scripts = new Map<string, Promise<Script | undefined>>();
  const read = async (name: string): Promise<Script | undefined> => {
    const [file, mapFile] = [Bun.file(join(outDir, name)), Bun.file(join(outDir, `${name}.map`))];
    if (!(await file.exists()) || !(await mapFile.exists())) return undefined;
    const code = await file.text();
    const map = readSourceMap(await mapFile.text(), code);
    if (map === undefined) return undefined;
    const starts = [0];
    // oxlint-disable-next-line no-restricted-syntax -- speed: jumps from line break to line break without cutting the bundle into lines
    for (let i = code.indexOf('\n'); i !== -1; i = code.indexOf('\n', i + 1)) starts.push(i + 1);
    return { code, starts, map };
  };
  const scriptOf = (name: string): Promise<Script | undefined> => {
    let found = scripts.get(name);
    if (found === undefined) {
      found = read(name);
      scripts.set(name, found);
    }
    return found;
  };

  /** `src/Button.tsx:12` for a line that names a position in a script. */
  const locate = async (line: string): Promise<string | undefined> => {
    const at = POSITION.exec(line)?.groups;
    if (at === undefined) return undefined;
    const script = await scriptOf(at['script'] ?? '');
    const start = script?.starts[Number(at['line']) - 1];
    if (script === undefined || start === undefined) return undefined;
    const column = Number(at['column']) - 1;
    const added = script.code.slice(start, start + column).match(ASSET_URL)?.length ?? 0;
    const offset = start + column - added * ASSET_URL_ADDS;
    const point = script.map.points.findLast((p) => p.offset <= offset);
    const roots = [root, await realpath(root)];
    const file = point && projectFile(roots, script.map.sources[point.source] ?? '');
    return file === undefined ? undefined : `${file}:${String(point?.line)}`;
  };

  return {
    frames: async (stack) => {
      const found = await Promise.all(stack.split('\n').map((line) => locate(line)));
      const own = [...new Set(found.filter((f) => f !== undefined))].slice(0, MAX_FRAMES);
      return own.length === 0 ? undefined : own.map((f) => `at ${f}`).join('\n');
    },
    message: async (text) => {
      if (!POSITION.test(text)) return text;
      const lines = await Promise.all(
        text.split('\n').map(async (line) => {
          const found = await locate(line);
          // the frame of a library says nothing
          if (/^\s+at\s/u.test(line)) return found === undefined ? undefined : `    at ${found}`;
          return line.replace(POSITION, found ?? '$<script>');
        }),
      );
      return lines.filter((line) => line !== undefined).join('\n');
    },
  };
}

/** Characters kept of a message on the console. */
const MAX_CONSOLE = 1000;

/** The result with its error at the lines of the project's files, not of the built scripts. */
export async function located(result: StoryResult, source: ErrorSource): Promise<StoryResult> {
  const error = result.error === undefined ? undefined : await source.message(result.error);
  const stack = result.stack === undefined ? undefined : await source.frames(result.stack);
  const written = await Promise.all(
    (result.console ?? []).map(async ({ level, text }) => {
      const full = await source.message(text);
      return { level, text: full.length > MAX_CONSOLE ? `${full.slice(0, MAX_CONSOLE)}…` : full };
    }),
  );
  return {
    ...result,
    error,
    // an unhandled error quotes its own
    stack:
      stack !== undefined && error?.includes(stack.split('\n')[0] ?? '') === true
        ? undefined
        : stack,
    // React also logs the error that failed the story
    console: written.filter((o) => error === undefined || !o.text.includes(error)),
  };
}

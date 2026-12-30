/**
 * Hot updates for story files in Bun's dev server.
 *
 * The preview entry accepts updates of the story files it imports (`import.meta.hot.accept([...])`).
 * Bun applies such an accept only to the file that changed itself: when a component that a story
 * imports changes (`Button.ts` → `Button.stories.ts` → entry), the update reaches the entry through
 * the story file, Bun finds no accept for `Button.ts` and reloads the whole page (~200 ms, all
 * dependencies run again). React components escape this through Fast Refresh; plain modules,
 * `.vue` and `.svelte` files do not.
 *
 * So in dev every story file accepts its own updates, as Storybook's Vite builder does: Bun then
 * runs the story file again with the new component and hands the new module to the preview, which
 * renders it in place. The plugin is added to the bunfig that `soroe dev` starts the server
 * with (`servePlugin.ts`), after the project's own plugins: a plugin that compiles story files
 * itself (Nuxt's auto-imports) calls {@link hotStory} on its output instead.
 */
import { relative } from 'node:path';

import type { BunPlugin } from 'bun';

import { HOT_HOOK } from '../../story/run/hookNames';
import { withStorySources } from './storySources';

/** What closes an extglob group (`@(a|b)`, `?(…)`, `*(…)`, `+(…)`, `!(…)`) in the expression. */
const EXT_CLOSE: Partial<Record<string, string>> = {
  '@': ')',
  '?': ')?',
  '*': ')*',
  '+': ')+',
  // Anything: the filter only narrows the files the plugin sees, which checks each against the glob.
  '!': '|[^/]*)',
};

/** Regular expression source for one path segment of a glob (`*.stories.{ts,@(js|jsx)}`). */
function segmentPattern(segment: string): string {
  let out = '';
  const groups: string[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: a sign can take the bracket behind it with it
  for (let i = 0; i < segment.length; i += 1) {
    const ch = segment.charAt(i);
    const ext = segment.charAt(i + 1) === '(' ? EXT_CLOSE[ch] : undefined;
    if (ext !== undefined) {
      groups.push(ext);
      out += '(?:';
      i += 1;
    } else if (ch === '*') out += '[^/]*';
    else if (ch === '?') out += '[^/]';
    else if (ch === '{') {
      groups.push(')');
      out += '(?:';
    } else if ((ch === '}' || ch === ')') && groups.length > 0) out += groups.pop() ?? ')';
    else if ((ch === ',' || ch === '|') && groups.length > 0) out += '|';
    else out += /[$()+.[\\\]^|{}]/u.test(ch) ? `\\${ch}` : ch;
  }
  return out;
}

/**
 * Bundler filter for files that could be story files: the last segment of each glob. A filter
 * keeps every other module out of JS (the plugin is not called for it at all).
 */
export function storyFilter(globs: string[]): RegExp {
  const tails = globs.map((g) => segmentPattern(g.split('/').at(-1) ?? g));
  return new RegExp(`(?:^|/)(?:${tails.join('|') || '(?!)'})$`, 'u');
}

/** `code` with the self-accept appended (line numbers stay as they are). */
export function withSelfAccept(code: string, path: string): string {
  return `${code}\n;if (import.meta.hot) import.meta.hot.accept((mod) => globalThis[Symbol.for(${JSON.stringify(HOT_HOOK)})]?.(${JSON.stringify(path)}, mod));\n`;
}

type Matcher = (path: string) => boolean;
let isStory: Matcher = () => false;
let storyRoot = '';
let hotMode = false;

/**
 * For plugins that load story files themselves: their output, with what our story plugin would
 * have added when `path` is a story file: the self-accept (dev) and, given the file's own text
 * (`original`), the registration of its stories' source (src/compile/indexer/storySources.ts).
 */
export function hotStory(code: string, path: string, original?: string): string {
  if (!isStory(path)) return code;
  const hot = hotMode ? withSelfAccept(code, path) : code;
  return original === undefined ? hot : withStorySources(hot, path, storyRoot, original);
}

const LOADERS: Partial<Record<string, 'js' | 'jsx' | 'ts' | 'tsx'>> = {
  js: 'js',
  jsx: 'jsx',
  ts: 'ts',
  tsx: 'tsx',
};

/**
 * Story files of `root` (matched by the config's globs) register their stories' source and, with
 * `hot` (the dev server), accept their own hot updates.
 */
export function storyHotPlugin(root: string, globs: string[], hot = true): BunPlugin {
  storyRoot = root;
  hotMode = hot;
  const patterns = globs.map((g) => new Bun.Glob(g.replace(/^\.\//u, '')));
  isStory = (path) => {
    const rel = relative(root, path).replaceAll('\\', '/');
    return patterns.some((p) => p.match(rel));
  };
  return {
    name: 'soroe:story-hot',
    setup(build) {
      build.onLoad({ filter: storyFilter(globs) }, async ({ path }) => {
        const ext = /\.[cm]?(?<ext>[jt]sx?)$/u.exec(path)?.groups?.['ext'];
        const loader = ext === undefined ? undefined : LOADERS[ext];
        if (loader === undefined || !isStory(path)) return undefined;
        const original = await Bun.file(path).text();
        const contents = hot ? withSelfAccept(original, path) : original;
        return { contents: withStorySources(contents, path, root, original), loader };
      });
    },
  };
}

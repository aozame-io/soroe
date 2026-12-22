/**
 * `manifests/baseline.json`: the Baseline data the canvas checks a story with, and the web APIs that
 * the project's own files use. Packages in node_modules are left out: what they do about older
 * browsers is their own decision, and shows in no source file of the project.
 */
import { extname, isAbsolute, relative, resolve } from 'node:path';

import { importGraph } from '@soroe/soroe/core-server';
import { features as webFeatures } from 'web-features';

import { compatKeys, usedKeys } from './keys';
import { scanScript } from './scanScript';
import type { ApiUse, BaselineManifest, Entry } from './shared';

type StoryEntry = { type: string; importPath: string };
export type Options = { index: { entries: Record<string, StoryEntry> }; root: string };

const SCRIPT = /\.[cm]?[jt]sx?$/u;
const COMPONENT = /\.(?:vue|svelte|astro)$/u;
const SCRIPT_TAG = /<script\b[^>]*>(?<code>[\s\S]*?)<\/script>/gu;

const transpiler = (loader: 'ts' | 'tsx' | 'jsx'): Bun.Transpiler =>
  new Bun.Transpiler({ loader, target: 'browser', deadCodeElimination: false });

/** The JavaScript of a file, without types and JSX. */
async function scriptOf(file: string): Promise<string> {
  const source = await Bun.file(file).text();
  if (COMPONENT.test(file)) {
    const parts = [...source.matchAll(SCRIPT_TAG)].map((m) => m.groups?.['code'] ?? '');
    const code = await Promise.all(parts.map((part) => transpiler('ts').transform(part)));
    return code.join('\n');
  }
  const ext = extname(file);
  const loader = ext.endsWith('ts') ? 'ts' : ext.endsWith('tsx') ? 'tsx' : 'jsx';
  return transpiler(loader).transform(source);
}

async function usesOf(file: string, keys: Record<string, Entry>): Promise<ApiUse[]> {
  if (!SCRIPT.test(file) && !COMPONENT.test(file)) return [];
  try {
    return scanScript(await scriptOf(file), keys);
  } catch {
    // Not readable as JavaScript: the bundler tells about that
    return [];
  }
}

export async function baselineManifest({ index, root }: Options): Promise<BaselineManifest> {
  const { features, keys } = compatKeys(webFeatures);
  const pathOf = (file: string): string => relative(root, file).replaceAll('\\', '/');
  const importPaths = [
    ...new Set(
      Object.values(index.entries)
        .filter((e) => e.type === 'story')
        .map((e) => e.importPath),
    ),
  ];
  const storyFiles = new Map(importPaths.map((path) => [resolve(root, path), path]));
  const graph = await importGraph([...storyFiles.keys()].filter((f) => isAbsolute(f)));
  const files: BaselineManifest['files'] = {};
  const stories: BaselineManifest['stories'] = {};
  await Promise.all(
    [...graph].map(async ([file, hits]) => {
      // The story files themselves are not shipped to users
      if (storyFiles.has(file)) return;
      const uses = await usesOf(file, keys);
      if (uses.length === 0) return;
      files[pathOf(file)] = uses;
      for (const story of hits.keys())
        (stories[storyFiles.get(story) ?? story] ??= []).push(pathOf(file));
    }),
  );
  const used = new Set(Object.values(files).flatMap((uses) => uses.map(([key]) => key)));
  return { v: 1, features, keys: usedKeys(keys, used), files, stories };
}

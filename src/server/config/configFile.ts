/** The files of a catalog's config: where they are, reading one, and telling what was wrong in it. */
import { join } from 'node:path';

import { log } from '../../shared/log';
import { noting } from '../../shared/model/notes';

export const CONFIG_FILES = [
  'soroe.config.ts',
  'soroe.config.tsx',
  'soroe.config.js',
  'soroe.config.mjs',
];
export const MANAGER_FILES = [
  '.soroe/manager.ts',
  '.soroe/manager.tsx',
  '.soroe/manager.js',
  'catalog.manager.ts',
];
export const PREVIEW_FILES = [
  '.soroe/preview.ts',
  '.soroe/preview.tsx',
  'catalog.preview.ts',
  'catalog.preview.tsx',
];

export async function firstExisting(root: string, names: string[]): Promise<string | undefined> {
  const found = await Promise.all(
    names.map(async (n) => ((await Bun.file(join(root, n)).exists()) ? n : undefined)),
  );
  const name = found.find((n) => n !== undefined);
  return name === undefined ? undefined : join(root, name);
}

/** File names in a `--config-dir`, as in Storybook's `.storybook`. */
export const inDir = (name: string): string[] =>
  ['ts', 'tsx', 'js', 'mjs'].map((e) => `${name}.${e}`);

let reads = 0;

/** The module of the config file, unchecked. Without a file, one that says nothing. */
export async function importConfig(file: string | undefined): Promise<unknown> {
  if (file === undefined) return {};
  // cache-bust so that `dev` can reload the config. Counted, not timed: two reads in one millisecond
  // would get the same module, and the second would miss what was written in between
  reads += 1;
  const mod: unknown = await import(`${file}?t=${String(reads)}`);
  return mod;
}

/** Runs checks (`noted`) and keeps what they tell, under the name of the file. */
export function notesOf(file: string): { notes: string[]; noted: <T>(check: () => T) => T } {
  const notes: string[] = [];
  return {
    notes,
    noted: (check) => {
      const { result, notes: found } = noting(check);
      notes.push(...found.map((note) => `${file}: ${note}`));
      return result;
    },
  };
}

/** Tells what the models changed in the config: once for each command, however often it is read. */
export function tellNotes({ notes }: { notes: readonly string[] }): void {
  notes.forEach((text) => {
    log.warn(text);
  });
}

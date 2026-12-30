/** Loads axe-core. In soroe's dev server and builds axeFile.ts takes this file's place (src/server/build/axeFilePlugin.ts of soroe). */
import type axe from 'axe-core';

export async function loadAxe(): Promise<typeof axe> {
  const { default: loaded } = await import('axe-core');
  return loaded;
}

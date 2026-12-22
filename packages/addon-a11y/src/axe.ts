/** Loads axe-core. In `soroe dev` axeFile.ts takes this file's place (src/axeFilePlugin.ts of soroe). */
import type axe from 'axe-core';

export async function loadAxe(): Promise<typeof axe> {
  const { default: loaded } = await import('axe-core');
  return loaded;
}

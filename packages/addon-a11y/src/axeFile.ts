/**
 * axe-core as a file of its own, for soroe's dev server and builds. Bun's dev server puts lazily
 * imported modules into the page's one script too, so the ~1.6 MB of axe-core were read on every load
 * and full reload, also with the Accessibility panel closed. A build copies the file instead of
 * parsing and minifying it again each time. Elsewhere (portable stories, Vitest) axe.ts is used.
 */
import type axeCore from 'axe-core';
import file from 'axe-core/axe.min.js' with { type: 'file' };

/** What the file leaves on the page. Not a `declare global`: that would reach the types of projects. */
const isAxe = (value: unknown): value is typeof axeCore =>
  typeof value === 'object' && value !== null && 'run' in value;

let loading: Promise<void> | undefined;

const load = (): Promise<void> =>
  new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = file;
    script.addEventListener('load', () => {
      script.remove();
      resolve();
    });
    script.addEventListener('error', () => {
      script.remove();
      reject(new Error('axe-core could not be loaded'));
    });
    document.head.append(script);
  });

export async function loadAxe(): Promise<typeof axeCore> {
  loading ??= load();
  try {
    await loading;
  } catch (error) {
    loading = undefined; // the next check asks again
    throw error;
  }
  const axe: unknown = Reflect.get(globalThis, 'axe');
  if (!isAxe(axe)) throw new Error('axe-core did not start');
  return axe;
}

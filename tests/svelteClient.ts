/**
 * Svelte components in `bun test`. `import 'svelte'` picks Svelte's server build outside a browser,
 * and Bun's test runner has no per-file export conditions, so the bare specifiers the renderer uses
 * are pointed at the client build, and `.svelte` / `.svelte.ts` files are compiled by our plugin.
 */
import { mock } from 'bun:test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { setupSvelte } from '../src/plugins/svelte';

const svelteDir = join(import.meta.dir, '../node_modules/svelte/src');
const REGISTERED = Symbol.for('soroe.tests.svelte');

export async function useSvelteClient(): Promise<void> {
  const client: unknown = await import(join(svelteDir, 'index-client.js'));
  const reactivity: unknown = await import(join(svelteDir, 'reactivity/index-client.js'));
  await mock.module('svelte', () => client as Record<string, unknown>);
  await mock.module('svelte/reactivity', () => reactivity as Record<string, unknown>);
  // Compiled components import `svelte/internal/init-operations`, whose server build does nothing.
  await import(join(svelteDir, 'internal/init-operations.js'));
  // Plugins stay registered for the whole run: register it once.
  if (Reflect.get(globalThis, REGISTERED) === true) return;
  Reflect.set(globalThis, REGISTERED, true);
  // A fresh compile cache, so every run compiles (and covers the compiler calls)
  const cache = mkdtempSync(join(tmpdir(), 'soroe-svelte-cache-'));
  Bun.plugin({ name: 'svelte (tests)', setup: (build) => setupSvelte(build, cache) });
}

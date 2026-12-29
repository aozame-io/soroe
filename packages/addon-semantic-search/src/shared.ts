/** What the manager, the worker and the build agree on. No DOM, no Bun. */
import type { Finding } from './findings';

/** Where soroe puts the files of `experimental_searchFiles`, next to `index.json`. */
export const FOLDER = 'soroe-search/';
export const WORKER_FILE = 'worker.js';

/** To the worker. */
export type Ask = { id: number; query: string };
/** From the worker. */
export type Answer = { id: number; findings: Finding[] } | { id: number; error: string };

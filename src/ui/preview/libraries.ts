/**
 * The libraries that a page asks for late or never, each as a file of its own. Bun's dev server puts
 * the modules of `import('…')` into the page's one script too, so every page read them: Sucrase, for
 * an edit in the Code tab, and marked, for a `<Markdown>`. A file is only copied, by the dev server
 * and by a build (vendor/ has these two minified already).
 */
import type { Marked } from '#vendor/markdown.js';
import type { transform } from '#vendor/sucrase.js';
// oxlint-disable-next-line import/default -- a file: its URL (types/assets.d.ts)
import markdown from '#vendorFile/markdown.js' with { type: 'file' };
// oxlint-disable-next-line import/default -- a file: its URL (types/assets.d.ts)
import sucrase from '#vendorFile/sucrase.js' with { type: 'file' };

export const loadMarkdown = (): Promise<{ Marked: typeof Marked }> => import(markdown);

export const loadSucrase = (): Promise<{ transform: typeof transform }> => import(sucrase);

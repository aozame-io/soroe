/**
 * Code and changes to read in the look of Soroe UI, for Preact, React and hono/jsx. One source; `build.ts` compiles
 * it for each. highlight.js reads the languages: its parts are in this package, each fetched when needed.
 */
export { codeFiles } from './codeFiles';
export { CodeStyles, type CodeStylesProps } from './codeStyles';
export { CodeViewer, type CodePlace, type CodeViewerProps } from './codeViewer';
export { DiffViewer, type DiffPlace, type DiffView, type DiffViewerProps } from './diffViewer';
export { languageOf } from './languages';
export type { LineRange } from './lines';

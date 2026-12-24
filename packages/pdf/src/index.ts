/**
 * A PDF viewer in the look of Soroe UI, for Preact, React and hono/jsx. One source; `build.ts` compiles
 * it for each. pdf.js reads the files: the app installs `pdfjs-dist` beside this package.
 */
export type { PdfPlace } from './commentPlaces';
export {
  PdfError,
  type PdfEngine,
  type PdfErrorKind,
  type PdfFile,
  type PdfOpenOptions,
  type PdfPage,
  type PdfSource,
  type PdfTask,
} from './engine';
export type { PdfZoom } from './layout';
export { PdfStyles, type PdfStylesProps } from './pdfStyles';
export { PdfViewer, type PdfViewerProps } from './pdfViewer';
export type { PdfOwnWords, PdfWords } from './words';

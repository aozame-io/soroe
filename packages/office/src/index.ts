/**
 * Viewers for Excel and Word files in the look of Soroe UI, for Preact, React and hono/jsx. One source;
 * `build.ts` compiles it for each. The files are read here, without another library.
 */
export type { DocxPlace } from './docxPlaces';
export { DocxViewer, type DocxViewerProps } from './docxViewer';
export { OfficeError, type OfficeErrorKind } from './errors';
export type { OfficeSource } from './load';
export { docxFiles, xlsxFiles } from './officeFiles';
export { OfficeStyles, type OfficeStylesProps } from './officeStyles';
export type { OfficeViewerProps } from './viewerFrame';
export type { OfficeOwnWords, OfficeWords } from './words';
export { XlsxViewer, type XlsxViewerProps } from './xlsxViewer';
export type { XlsxPlace } from './xlsxPlaces';

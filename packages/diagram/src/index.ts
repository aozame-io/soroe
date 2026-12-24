/**
 * An editor for diagrams in the look of Soroe UI, for Preact, React and hono/jsx, that opens and saves `.drawio`
 * files. One source; `build.ts` compiles it for each.
 */
export { DiagramEditor, type DiagramEditorProps } from './diagramEditor';
export { DiagramStyles, type DiagramStylesProps } from './diagramStyles';
export { drawSvg, type SvgOptions } from './draw/svg';
export type { Font, Measure } from './draw/text';
export { DiagramError, readDrawio } from './file/read';
export { readLibrary, writeLibrary, type OwnShape } from './file/library';
export { writeDrawio } from './file/write';
export {
  newDiagram,
  type Arrow,
  type Diagram,
  type End,
  type Layer,
  type Line,
  type Look,
  type Page,
  type RichText,
  type Run,
  type Shape,
  type TextLook,
  type Thing,
} from './model';
export type { DiagramOwnWords, DiagramWords } from './words';

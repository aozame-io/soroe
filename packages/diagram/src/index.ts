/**
 * An editor for diagrams in the look of Soroe UI, for Preact, React and hono/jsx, with files of its own and `.drawio`
 * files. One source; `build.ts` compiles it for each.
 */
export { DiagramEditor } from './diagramEditor';
export type { DiagramEditorProps } from './diagramEditorProps';
export { DiagramStyles, type DiagramStylesProps } from './diagramStyles';
export { drawSvg, type SvgOptions } from './draw/svg';
export type { Formula, FormulaKind, Formulas } from './draw/formulas';
export type { Font, Measure } from './draw/text';
export { drawPng, type PngOptions } from './draw/png';
export { diagramFromText, type FromTextOptions } from './written/written';
export { DiagramError } from './file/error';
export { DIAGRAM_FILES, formatOf, readDiagram, writeDiagram } from './file/open';
export { readDrawio } from './file/read';
export { readLibrary, writeLibrary, type OwnShape } from './file/library';
export { writeDrawio } from './file/write';
export {
  newDiagram,
  type About,
  type Arrow,
  type Datum,
  type Diagram,
  type DiagramFormat,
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
export type { MatchRule, Rule, RuleSign, ScaleRule } from './rule';
export type { DiagramOwnWords, DiagramWords } from './words';

/** The words of the editor. `words` of the editor replaces any of them. */
import type { ColorName } from './swatches';
import { ja } from './wordsJa';
import { zh } from './wordsZh';

/** The names of the shapes in the list, by the name of the form. */
type ShapeWords = Readonly<Record<string, string>>;
/** The names of what can stand at the end of a line. */
type ArrowWords = Readonly<Record<string, string>>;

export type DiagramWords = {
  /** The name of the bar of buttons. */
  tools: string;
  select: string;
  hand: string;
  line: string;
  undo: string;
  redo: string;
  remove: string;
  duplicate: string;
  /** The menu that puts things before or behind others. */
  arrange: string;
  forward: string;
  backward: string;
  toFront: string;
  toBack: string;
  zoomIn: string;
  zoomOut: string;
  fit: string;
  /** The button with the scale on it, which goes back to 100%. */
  actualSize: string;
  file: string;
  open: string;
  save: string;
  downloadFile: string;
  downloadSvg: string;
  /** The name of the list of shapes, and of the button that shows it. */
  shapes: string;
  /** The name of the panel with the look, and of the button that shows it. */
  format: string;
  /** The name of the drawing itself for screen readers, before what is chosen. */
  canvas: string;
  /** Said once when the keyboard comes to the drawing. */
  canvasHelp: string;
  typing: string;
  newText: string;
  pages: string;
  addPage: string;
  renamePage: string;
  removePage: string;
  pageName: (number: number) => string;
  fill: string;
  stroke: string;
  strokeWidth: string;
  dash: string;
  dashes: { solid: string; dashed: string; dotted: string };
  rounded: string;
  shadow: string;
  opacity: string;
  look: string;
  text: string;
  textColor: string;
  fontSize: string;
  bold: string;
  italic: string;
  underline: string;
  align: string;
  aligns: { left: string; center: string; right: string };
  valign: string;
  valigns: { top: string; middle: string; bottom: string };
  place: string;
  x: string;
  y: string;
  width: string;
  height: string;
  rotation: string;
  route: string;
  routes: { straight: string; orthogonal: string; curved: string };
  lineStart: string;
  lineEnd: string;
  page: string;
  grid: string;
  gridSize: string;
  background: string;
  swatches: string;
  /** What is chosen: `Rectangle “Login”, 2 of 5`. */
  chosen: (what: { name: string; text: string; at: number; count: number }) => string;
  chosenMany: (count: number) => string;
  nothingChosen: string;
  connector: string;
  otherShape: string;
  shapeNames: ShapeWords;
  colorNames: Readonly<Record<ColorName, string>>;
  arrowNames: ArrowWords;
  /** The chosen file could not be read. */
  notOpened: string;
};

const en: DiagramWords = {
  tools: 'Diagram tools',
  select: 'Select',
  hand: 'Move the view',
  line: 'Draw a line',
  undo: 'Undo',
  redo: 'Redo',
  remove: 'Delete',
  duplicate: 'Duplicate',
  arrange: 'Order',
  forward: 'Bring forward',
  backward: 'Send backward',
  toFront: 'Bring to front',
  toBack: 'Send to back',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Show everything',
  actualSize: 'Zoom to 100%',
  file: 'File',
  open: 'Open…',
  save: 'Save',
  downloadFile: 'Download .drawio',
  downloadSvg: 'Download SVG',
  shapes: 'Shapes',
  format: 'Format',
  canvas: 'Drawing',
  canvasHelp:
    'Enter chooses the first shape, Tab the next. Arrow keys move it, Enter edits its text, Alt+Shift+arrow adds a connected shape.',
  typing: 'Text',
  newText: 'Text',
  pages: 'Pages',
  addPage: 'Add a page',
  renamePage: 'Name of the page',
  removePage: 'Delete this page',
  pageName: (number) => `Page ${number}`,
  fill: 'Fill',
  stroke: 'Line',
  strokeWidth: 'Line width',
  dash: 'Dashes',
  dashes: { solid: 'Solid', dashed: 'Dashed', dotted: 'Dotted' },
  rounded: 'Rounded corners',
  shadow: 'Shadow',
  opacity: 'Opacity',
  look: 'Look',
  text: 'Text',
  textColor: 'Text color',
  fontSize: 'Text size',
  bold: 'Bold',
  italic: 'Italic',
  underline: 'Underline',
  align: 'Horizontal',
  aligns: { left: 'Left', center: 'Center', right: 'Right' },
  valign: 'Vertical',
  valigns: { top: 'Top', middle: 'Middle', bottom: 'Bottom' },
  place: 'Position and size',
  x: 'X',
  y: 'Y',
  width: 'Width',
  height: 'Height',
  rotation: 'Rotation',
  route: 'Route',
  routes: { straight: 'Straight', orthogonal: 'Right angles', curved: 'Curved' },
  lineStart: 'Start',
  lineEnd: 'End',
  page: 'Page',
  grid: 'Grid',
  gridSize: 'Grid size',
  background: 'Background',
  swatches: 'Common colors',
  chosen: ({ name, text, at, count }) =>
    `${name}${text === '' ? '' : ` “${text}”`}, ${at} of ${count}`,
  chosenMany: (count) => `${count} selected`,
  nothingChosen: 'Nothing selected',
  connector: 'Line',
  otherShape: 'Shape',
  shapeNames: {
    rectangle: 'Rectangle',
    ellipse: 'Ellipse',
    rhombus: 'Diamond',
    triangle: 'Triangle',
    text: 'Text',
    line: 'Rule',
    cylinder: 'Cylinder',
    cloud: 'Cloud',
    document: 'Document',
    process: 'Subprocess',
    parallelogram: 'Parallelogram',
    trapezoid: 'Trapezoid',
    hexagon: 'Hexagon',
    step: 'Step',
    delay: 'Delay',
    manualInput: 'Manual input',
    offPageConnector: 'Off-page connector',
    internalStorage: 'Internal storage',
    dataStorage: 'Stored data',
    tape: 'Tape',
    card: 'Card',
    note: 'Note',
    cube: 'Cube',
    callout: 'Callout',
    person: 'Person',
    doubleEllipse: 'Double ellipse',
    swimlane: 'Container',
    group: 'Group',
    image: 'Image',
  },
  colorNames: {
    white: 'White',
    lightGray: 'Light gray',
    lightOrange: 'Light orange',
    lightYellow: 'Light yellow',
    lightGreen: 'Light green',
    lightBlue: 'Light blue',
    lightPurple: 'Light purple',
    lightRed: 'Light red',
    black: 'Black',
    gray: 'Gray',
    orange: 'Orange',
    yellow: 'Yellow',
    green: 'Green',
    blue: 'Blue',
    purple: 'Purple',
    red: 'Red',
  },
  arrowNames: {
    none: 'None',
    classic: 'Arrow',
    open: 'Open arrow',
    block: 'Triangle',
    blockHollow: 'Hollow triangle',
    oval: 'Dot',
    diamond: 'Diamond',
    diamondHollow: 'Hollow diamond',
    ERone: 'One',
    ERmandOne: 'Exactly one',
    ERmany: 'Many',
    ERoneToMany: 'One or more',
    ERzeroToOne: 'Zero or one',
    ERzeroToMany: 'Zero or more',
  },
  notOpened: 'This file could not be opened. It is damaged, or it is not a diagram.',
};

/** Words of the app's own: any of ours, and any of those in a group. */
export type DiagramOwnWords = {
  readonly [Key in keyof DiagramWords]?: Key extends 'shapeNames' | 'arrowNames'
    ? DiagramWords[Key]
    : DiagramWords[Key] extends Readonly<Record<string, string>>
      ? Partial<DiagramWords[Key]>
      : DiagramWords[Key];
};

const KNOWN: Readonly<Record<string, DiagramWords>> = { en, ja, zh };

/** The words for a locale such as `ja-JP`, with the app's own in place of ours. English for what we do not know. */
export function wordsOf(locale: string, own: DiagramOwnWords | undefined): DiagramWords {
  const words = KNOWN[locale.split('-')[0]?.toLowerCase() ?? ''] ?? en;
  if (own === undefined) return words;
  return {
    ...words,
    ...own,
    dashes: { ...words.dashes, ...own.dashes },
    aligns: { ...words.aligns, ...own.aligns },
    valigns: { ...words.valigns, ...own.valigns },
    routes: { ...words.routes, ...own.routes },
    shapeNames: { ...words.shapeNames, ...own.shapeNames },
    colorNames: { ...words.colorNames, ...own.colorNames },
    arrowNames: { ...words.arrowNames, ...own.arrowNames },
  };
}

/** A scale as people read it: `125%`. */
export function percentOf(scale: number, locale: string): string {
  const options = { style: 'percent', maximumFractionDigits: 0 } as const;
  try {
    return new Intl.NumberFormat(locale, options).format(scale);
  } catch {
    // A locale that `Intl` does not take
    return new Intl.NumberFormat('en', options).format(scale);
  }
}

/** The words of the editor. `words` of the editor replaces any of them. */
import type { AboutWords } from './aboutWords';
import type { AlignIconName } from './alignIcon';
import type { BpmnWords } from './bpmnWords';
import type { DownloadKind } from './downloads';
import type { EffectWords } from './effectWords';
import type { FromTemplateWords } from './fromTemplateWords';
import type { FromTextWords } from './fromTextWords';
import type { LayoutWords } from './layoutWords';
import type { RuleWords } from './ruleWords';
import type { ColorName } from './swatches';
import type { TableWords } from './tableWords';
import type { Language } from './templates/template';
import { en } from './wordsEn';
import { ja } from './wordsJa';
import { zh } from './wordsZh';

/** The names of the shapes in the list, by the name of the form. */
export type ShapeWords = Readonly<Record<string, string>>;
/** The names of what can stand at the end of a line. */
type ArrowWords = Readonly<Record<string, string>>;

export type DiagramWords = AboutWords &
  BpmnWords &
  EffectWords &
  FromTemplateWords &
  FromTextWords &
  LayoutWords &
  RuleWords &
  TableWords & {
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
    group: string;
    ungroup: string;
    lock: string;
    unlockAll: string;
    /** The title over the buttons that align, and each of them. */
    lineUp: string;
    lineUps: Readonly<Record<AlignIconName, string>>;
    zoomIn: string;
    zoomOut: string;
    fit: string;
    /** The button with the scale on it, which goes back to 100%. */
    actualSize: string;
    map: string;
    search: string;
    /** Which of the found ones is shown; 0 of 0 when there is none. */
    found: (at: number, count: number) => string;
    previous: string;
    next: string;
    closeSearch: string;
    file: string;
    open: string;
    save: string;
    /** By what comes out: the drawing, a picture of the page, or a picture that carries the drawing. */
    downloads: Readonly<Record<DownloadKind, string>>;
    /** Opens the browser's window for printing, which also makes a PDF. */
    print: string;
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
    routes: { straight: string; orthogonal: string; around: string; curved: string };
    lineStart: string;
    lineEnd: string;
    way: string;
    corner: (number: number) => string;
    addCorner: string;
    removeCorner: (number: number) => string;
    straighten: string;
    turnAround: string;
    textAlong: string;
    textBeside: string;
    page: string;
    grid: string;
    gridSize: string;
    background: string;
    /** The check mark that keeps the paper white in the dark theme. */
    whitePaper: string;
    /** Whether the formulas on the page are drawn. */
    formulas: string;
    /** The title over what is about shapes that hold others. */
    container: string;
    /** Before the name of the container that the chosen shapes are in. */
    isIn: string;
    noContainer: string;
    /** What a container without a title is called. */
    containerName: (number: number) => string;
    /** Whether shapes can be put into this one. */
    holds: string;
    fold: string;
    unfold: string;
    /** Where the title of a container is. */
    titleAt: string;
    titleSides: { top: string; left: string };
    titleSize: string;
    /** The color below the title. */
    body: string;
    picture: string;
    /** None of the files that were pasted or let go is a picture. */
    noPicture: string;
    noFormulas: string;
    ownShapes: string;
    keepShape: string;
    /** What a shape of one's own without a text is called. */
    ownShapeName: (number: number) => string;
    removeShape: (name: string) => string;
    ownShapesMenu: string;
    openLibrary: string;
    downloadLibrary: string;
    /** In place of the list while there are none. */
    noOwnShapes: string;
    layers: string;
    layer: string;
    /** What a layer without a name is called. */
    layerName: (number: number) => string;
    hideLayer: (name: string) => string;
    lockLayer: (name: string) => string;
    addLayer: string;
    removeLayer: string;
    layerUp: string;
    layerDown: string;
    name: string;
    swatches: string;
    /** What is chosen: `Rectangle “Login”, 2 of 5`. */
    chosen: (what: { name: string; text: string; at: number; count: number }) => string;
    chosenMany: (count: number) => string;
    nothingChosen: string;
    connector: string;
    otherShape: string;
    shapeNames: ShapeWords;
    /** Other words that a shape is found by, such as what it stands for. */
    shapeUses: ShapeWords;
    /** The titles in the list of shapes. */
    shapeKinds: Readonly<
      Record<'general' | 'containers' | 'flowchart' | 'uml' | 'bpmn' | 'network' | 'arrows', string>
    >;
    /** The field to look for a shape in, and what stands there when there is none. */
    findShape: string;
    noShape: string;
    colorNames: Readonly<Record<ColorName, string>>;
    arrowNames: ArrowWords;
    /** The chosen file could not be read. */
    notOpened: string;
    /** It was made by a later version of the editor. */
    tooNew: string;
    /** The browser made no picture of the page. */
    notMade: string;
  };

/** Words of the app's own: any of ours, and any of those in a group. */
export type DiagramOwnWords = {
  readonly [Key in keyof DiagramWords]?: Key extends 'shapeNames' | 'shapeUses' | 'arrowNames'
    ? DiagramWords[Key]
    : DiagramWords[Key] extends Readonly<Record<string, string>>
      ? Partial<DiagramWords[Key]>
      : DiagramWords[Key];
};

const KNOWN = { en, ja, zh } as const;
/** Of the languages that there are words for, the one of a locale such as `ja-JP`. */
export function languageOf(locale: string): Language {
  const language = locale.split('-')[0]?.toLowerCase();
  return language === 'ja' || language === 'zh' ? language : 'en';
}

/** The words for a locale such as `ja-JP`, with the app's own in place of ours. English for what we do not know. */
export function wordsOf(locale: string, own: DiagramOwnWords | undefined): DiagramWords {
  const words = KNOWN[languageOf(locale)];
  if (own === undefined) return words;
  return {
    ...words,
    ...own,
    downloads: { ...words.downloads, ...own.downloads },
    dashes: { ...words.dashes, ...own.dashes },
    lineUps: { ...words.lineUps, ...own.lineUps },
    tableActions: { ...words.tableActions, ...own.tableActions },
    templateKinds: { ...words.templateKinds, ...own.templateKinds },
    layouts: { ...words.layouts, ...own.layouts },
    aligns: { ...words.aligns, ...own.aligns },
    valigns: { ...words.valigns, ...own.valigns },
    sketchFills: { ...words.sketchFills, ...own.sketchFills },
    eventsAt: { ...words.eventsAt, ...own.eventsAt },
    eventSigns: { ...words.eventSigns, ...own.eventSigns },
    taskKinds: { ...words.taskKinds, ...own.taskKinds },
    taskEdges: { ...words.taskEdges, ...own.taskEdges },
    taskMarks: { ...words.taskMarks, ...own.taskMarks },
    gatewayKinds: { ...words.gatewayKinds, ...own.gatewayKinds },
    dataWays: { ...words.dataWays, ...own.dataWays },
    flows: { ...words.flows, ...own.flows },
    ruleSigns: { ...words.ruleSigns, ...own.ruleSigns },
    routes: { ...words.routes, ...own.routes },
    titleSides: { ...words.titleSides, ...own.titleSides },
    shapeNames: { ...words.shapeNames, ...own.shapeNames },
    shapeUses: { ...words.shapeUses, ...own.shapeUses },
    shapeKinds: { ...words.shapeKinds, ...own.shapeKinds },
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

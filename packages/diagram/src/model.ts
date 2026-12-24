/**
 * What a drawing is made of. These are values: nothing in them ever changes, and an edit makes a new
 * page that shares everything else with the old one. The form is our own; file/ reads `.drawio` files
 * into it and writes it back.
 */
import type { Box, Point } from './canvas/geometry';
import type { XmlElement } from './file/xml';
import type { Rule } from './rule';

/** A piece of a text with one look. What is left out is as the whole text is. */
export type Run = {
  readonly text: string;
  readonly bold?: boolean | undefined;
  readonly italic?: boolean | undefined;
  readonly underline?: boolean | undefined;
  readonly strike?: boolean | undefined;
  readonly color?: string | undefined;
  readonly size?: number | undefined;
};
/** A text with its line breaks (`\n`) in it. */
export type RichText = readonly Run[];

/** How the inside of a thing drawn by hand is filled. */
export const SKETCH_FILLS = [
  'hachure',
  'cross-hatch',
  'zigzag',
  'zigzag-line',
  'dashed',
  'dots',
  'solid',
] as const;
export type SketchFill = (typeof SKETCH_FILLS)[number];
export type Sketch = {
  readonly fill: SketchFill;
  /** From one line of the filling to the next. Left out, it goes by the width of the outline, as `weight` does. */
  readonly gap?: number | undefined;
  /** In degrees, clockwise. Left out, the lines rise to the right. */
  readonly angle?: number | undefined;
  /** How wide the lines of the filling are. */
  readonly weight?: number | undefined;
  /** How much the hand shakes: 1 is as usual. */
  readonly jiggle?: number | undefined;
};

export type Look = {
  /** A CSS color, or nothing for no fill. */
  readonly fill: string | undefined;
  /** A second color that the fill runs into. */
  readonly gradient: string | undefined;
  readonly gradientTo: 'north' | 'east' | 'south' | 'west';
  /** The color of a lane below its title; nothing lets the paper be seen. */
  readonly body: string | undefined;
  readonly stroke: string | undefined;
  readonly strokeWidth: number;
  /** The lengths of the dashes and the gaps, for a line of width 1; none for a whole line. */
  readonly dash: readonly number[];
  /** From 0 to 1. */
  readonly opacity: number;
  readonly rounded: boolean;
  readonly shadow: boolean;
  /** Drawn as if by hand. */
  readonly sketch: Sketch | undefined;
};

export type TextLook = {
  readonly size: number;
  readonly family: string;
  readonly color: string;
  readonly bold: boolean;
  readonly italic: boolean;
  readonly underline: boolean;
  readonly strike: boolean;
  readonly align: 'left' | 'center' | 'right';
  readonly valign: 'top' | 'middle' | 'bottom';
  /** Whether long lines go on below; else they run over the edge. */
  readonly wraps: boolean;
  /** Written from the bottom to the top. */
  readonly sideways: boolean;
  /** A color behind the letters. */
  readonly back: string | undefined;
  /** Beside, above or below the shape rather than on it: -1, 0 or 1 on each axis. */
  readonly beside: Point;
  readonly inset: {
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
};

/** What was read from a file, so that writing changes only what was edited. */
export type Kept = {
  readonly cell: XmlElement;
  /** `object` or `UserObject`, which carries data around the cell. */
  readonly around: XmlElement | undefined;
};

/** One thing that is known about a thing: `owner`, `Mika`. */
export type Datum = { readonly name: string; readonly value: string };
/** What is kept with a thing beside its text and its look. */
export type About = {
  /** Where a click leads: an address, or a page of the drawing. */
  readonly link?: string | undefined;
  /** Shown while the pointer rests on it. */
  readonly tooltip?: string | undefined;
  /** Each name once. */
  readonly data?: readonly Datum[] | undefined;
  /** Whether `%name%` in the text is filled in with the data of that name. */
  readonly placeholders?: boolean | undefined;
};

type Common = About & {
  readonly id: string;
  /** What it lies in: a layer, or another shape. */
  readonly parent: string | undefined;
  readonly text: RichText;
  readonly hidden: boolean;
  readonly locked: boolean;
  /** Whether the rules of the page leave it as it is. */
  readonly unruled?: boolean | undefined;
  readonly kept: Kept | undefined;
};
export type Layer = Common & { readonly kind: 'layer' };

export type Shape = Common & {
  readonly kind: 'shape';
  /** The name of the form: `rectangle`, `ellipse`… One we do not know is drawn as a rectangle. */
  readonly shape: string;
  /** Its place in what it lies in. */
  readonly box: Box;
  /** In degrees, clockwise around the middle. */
  readonly rotation: number;
  readonly flipX: boolean;
  readonly flipY: boolean;
  /** The numbers that bend the form: how far a corner is cut, how high a lid is. */
  readonly params: Readonly<Record<string, number>>;
  /** A picture, as a `data:` address. */
  readonly image: string | undefined;
  /** Whether other shapes can be put into it. */
  readonly container: boolean;
  /** Folded: only its title is seen, and nothing that lies in it. */
  readonly collapsed: boolean;
  /** Whether it can be folded by its sign. */
  readonly foldable: boolean;
  /** The size it takes when it is folded next, or opened again. */
  readonly otherSize: { readonly width: number; readonly height: number } | undefined;
  /**
   * For what stays at a place of the thing it lies in: on a line from -1 to 1 along it, and how far beside
   * it; on a shape as parts of its width and height. `x` and `y` of the box are then a shift from there.
   */
  readonly placed: Point | undefined;
  readonly look: Look;
  readonly textLook: TextLook;
};

/** Where a line begins or ends: at a thing, or at a free point. */
export type End = {
  readonly thing: string | undefined;
  /** A fixed place on the thing, as parts of its width and height; else the side that suits the way. */
  readonly at: Point | undefined;
  /** A place on the sheet, used when there is no thing. */
  readonly point: Point | undefined;
};
export type Arrow = { readonly head: string; readonly size: number; readonly filled: boolean };
/** What moves along a line, to show which way something goes. */
export type Flow = {
  readonly as: 'dash' | 'dot' | 'ring';
  readonly reverse: boolean;
  /** In milliseconds: for the dashes the time for 16 units of the way, and for the others that for the whole way. */
  readonly time?: number | undefined;
  /** How many dots or rings are on their way at once, and how wide they are. */
  readonly count?: number | undefined;
  readonly size?: number | undefined;
};
/** `around` has right angles too, and goes around the shapes in between. */
type Route = 'straight' | 'orthogonal' | 'around';

export type Line = Common & {
  readonly kind: 'line';
  readonly from: End;
  readonly to: End;
  /** The points it goes through on its way. */
  readonly via: readonly Point[];
  readonly route: Route;
  readonly curved: boolean;
  readonly start: Arrow;
  readonly end: Arrow;
  readonly flow?: Flow | undefined;
  /** Where its text stands along it, from -1 to 1, and how far beside; and how far that is moved. */
  readonly textAt: Point;
  readonly textBy: Point;
  readonly look: Look;
  readonly textLook: TextLook;
};
export type Thing = Layer | Shape | Line;

export type Page = {
  readonly id: string;
  readonly name: string;
  /** From the back to the front. */
  readonly things: readonly Thing[];
  readonly grid: boolean;
  readonly gridSize: number;
  /** The color of the paper. */
  readonly background: string | undefined;
  /** Whether formulas in the texts are drawn: `$$…$$`, `\\(…\\)` and AsciiMath between backticks. */
  readonly math?: boolean | undefined;
  /** What changes the look of things by their data. The first rule that sets something wins. */
  readonly rules?: readonly Rule[] | undefined;
  readonly kept:
    | {
        readonly page: XmlElement;
        readonly model: XmlElement;
        readonly root: XmlElement | undefined;
      }
    | undefined;
};
/** `json` is the form of our own, and `drawio` that of diagrams.net. */
export type DiagramFormat = 'json' | 'drawio';
export type Diagram = {
  readonly pages: readonly Page[];
  /** The form of the file it came from, in which it is saved again. Left out, it is `json`. */
  readonly format?: DiagramFormat | undefined;
  readonly kept: XmlElement | undefined;
};

export const LOOK: Look = {
  fill: '#ffffff',
  gradient: undefined,
  gradientTo: 'south',
  body: undefined,
  stroke: '#000000',
  strokeWidth: 1,
  dash: [],
  opacity: 1,
  rounded: false,
  shadow: false,
  sketch: undefined,
};
export const TEXT_LOOK: TextLook = {
  size: 12,
  family: 'Helvetica',
  color: '#000000',
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  align: 'center',
  valign: 'middle',
  wraps: true,
  sideways: false,
  back: undefined,
  beside: { x: 0, y: 0 },
  inset: { top: 2, right: 2, bottom: 2, left: 2 },
};
export const NO_ARROW: Arrow = { head: 'none', size: 6, filled: true };

const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** An id that no other drawing has, so that things can be pasted from one into another. */
export const newId = (): string =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (byte) => LETTERS[byte % LETTERS.length] ?? 'a',
  ).join('');

export const plain = (text: RichText): string => text.map((run) => run.text).join('');
export const richOf = (text: string): RichText => (text === '' ? [] : [{ text }]);

const COMMON = { text: [], hidden: false, locked: false, kept: undefined } as const;

export function newLayer(id: string = newId()): Layer {
  return { ...COMMON, kind: 'layer', id, parent: undefined };
}
export const endAt = (thing: string, at?: Point): End => ({ thing, at, point: undefined });
export const endOn = (point: Point): End => ({ thing: undefined, at: undefined, point });

export function newPage(name: string): Page {
  return {
    id: newId(),
    name,
    things: [newLayer()],
    grid: true,
    gridSize: 10,
    background: undefined,
    kept: undefined,
  };
}
/** An empty drawing with one page. */
export const newDiagram = (name = 'Page-1'): Diagram => ({
  pages: [newPage(name)],
  kept: undefined,
});

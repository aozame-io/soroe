/** The text of a shape or a line as marks. */
import type { Box, Point } from '../canvas/geometry';
import { mark, tidy, type Mark } from '../canvas/marks';
import type { RichText, Run, TextLook } from '../model';
import { broken, familyOf, heightOf, type Measure, type TextLine } from './text';

const ANCHORS = { left: 'start', center: 'middle', right: 'end' } as const;

const decoration = (run: Run, look: TextLook): string | undefined => {
  const lines = [
    (run.underline ?? look.underline) ? 'underline' : '',
    (run.strike ?? look.strike) ? 'line-through' : '',
  ].filter((name) => name !== '');
  return lines.length === 0 ? undefined : lines.join(' ');
};

const pieceMark = (run: Run, text: string, look: TextLook): Mark =>
  mark(
    'tspan',
    {
      'font-size': run.size,
      'font-weight': run.bold === undefined ? undefined : run.bold ? 'bold' : 'normal',
      'font-style': run.italic === undefined ? undefined : run.italic ? 'italic' : 'normal',
      fill: run.color,
      'text-decoration': decoration(run, look),
    },
    [text],
  );

/** How the letters of a text are drawn, unless a piece says it otherwise. */
const lettersOf = (look: TextLook): Mark['attrs'] => ({
  'font-family': familyOf(look.family),
  'font-size': look.size,
  'font-weight': look.bold ? 'bold' : undefined,
  'font-style': look.italic ? 'italic' : undefined,
  fill: look.color,
  'xml:space': 'preserve',
});

/** A line with formulas in it: each piece has a place of its own, as we know how wide they are. */
function piecesMarks({ pieces }: TextLine, look: TextLook, left: number, base: number): Mark[] {
  let x = left;
  return pieces.map(({ run, text, width, size, formula }) => {
    const at = x;
    x += width;
    if (formula === undefined)
      return mark('text', { x: at, y: base, ...lettersOf(look) }, [pieceMark(run, text, look)]);
    const color = run.color ?? look.color;
    return mark(
      'g',
      {
        transform: `translate(${String(tidy(at))} ${String(tidy(base))}) scale(${String(size / 1000)})`,
        fill: color,
        stroke: color,
        'stroke-width': 0,
        role: 'img',
        'aria-label': text,
      },
      formula.marks,
    );
  });
}

function linesMarks(lines: readonly TextLine[], look: TextLook, x: number, top: number): Mark[] {
  let y = top;
  return lines.flatMap((line) => {
    const base = y + line.base;
    y += line.height;
    if (line.pieces.some(({ formula }) => formula !== undefined)) {
      const before = { left: 0, center: line.width / 2, right: line.width }[look.align];
      return piecesMarks(line, look, x - before, base);
    }
    return [
      mark(
        'text',
        { x, y: base, 'text-anchor': ANCHORS[look.align], ...lettersOf(look) },
        line.pieces.map((piece) => pieceMark(piece.run, piece.text, look)),
      ),
    ];
  });
}

type TextArea = {
  /** Where the first letter of the text may stand, from the corner of the shape. */
  readonly area: Box;
  readonly lines: readonly TextLine[];
  /** The box around the lines themselves. */
  readonly around: Box;
};

/** Where the text of a box goes, and how it is broken. */
function textArea(text: RichText, look: TextLook, box: Box, measure: Measure): TextArea {
  const { inset, sideways } = look;
  const [wide, high] = sideways ? [box.height, box.width] : [box.width, box.height];
  const area = {
    x: box.x + inset.left,
    y: box.y + inset.top,
    width: Math.max(0, wide - inset.left - inset.right),
    height: Math.max(0, high - inset.top - inset.bottom),
  };
  const lines = broken(
    text,
    look,
    measure,
    look.wraps ? Math.max(area.width, look.size) : undefined,
  );
  const height = heightOf(lines);
  const width = Math.max(0, ...lines.map((line) => line.width));
  const y = {
    top: area.y,
    middle: area.y + (area.height - height) / 2,
    bottom: area.y + area.height - height,
  }[look.valign];
  const x = {
    left: area.x,
    center: area.x + (area.width - width) / 2,
    right: area.x + area.width - width,
  }[look.align];
  return { area, lines, around: { x, y, width, height } };
}

/** The box a text beside a shape is written in: as large as the shape, and next to it. */
const besideBox = (box: Box, beside: Point): Box => ({
  ...box,
  x: box.x + beside.x * box.width,
  y: box.y + beside.y * box.height,
});

/** The box around the text of a shape, where it is written the usual way. */
export const textAround = (text: RichText, look: TextLook, box: Box, measure: Measure): Box =>
  textArea(text, look, besideBox(box, look.beside), measure).around;

export function boxText(text: RichText, look: TextLook, box: Box, measure: Measure): Mark[] {
  if (text.length === 0) return [];
  const outer = besideBox(box, look.beside);
  const { area, lines, around } = textArea(text, look, outer, measure);
  const x = { left: area.x, center: area.x + area.width / 2, right: area.x + area.width }[
    look.align
  ];
  const marks = [
    ...(look.back === undefined || around.width === 0 ? [] : [backMark(around, look.back)]),
    ...linesMarks(lines, look, x, around.y),
  ];
  if (!look.sideways) return marks;
  // Written in a box that lies on its side, around the same corner, and turned up from there
  return [
    mark(
      'g',
      {
        transform: `translate(${String(outer.x)} ${String(outer.y + outer.height)}) rotate(-90) translate(${String(-outer.x)} ${String(-outer.y)})`,
      },
      marks,
    ),
  ];
}
const backMark = ({ x, y, width, height }: Box, fill: string): Mark =>
  mark('rect', { x, y, width, height, fill });

/** The text of a line, around a point on it. */
export function lineText(text: RichText, look: TextLook, at: Point, measure: Measure): Mark[] {
  if (text.length === 0) return [];
  const lines = broken(text, look, measure);
  const width = Math.max(0, ...lines.map((line) => line.width));
  const height = heightOf(lines);
  const shift = { left: 1, center: 0, right: -1 }[look.align];
  const box = { x: at.x - width / 2 + (shift * width) / 2, y: at.y - height / 2, width, height };
  const x = { left: box.x, center: box.x + width / 2, right: box.x + width }[look.align];
  return [
    ...(look.back === undefined ? [] : [backMark(box, look.back)]),
    ...linesMarks(lines, look, x, box.y),
  ];
}

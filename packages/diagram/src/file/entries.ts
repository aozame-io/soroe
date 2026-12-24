/** The keys of a style that say how a thing looks. The other way of readCell.ts: what that reads, this writes. */
import { tidy } from '../canvas/marks';
import type { Arrow, Line, Look, Shape, TextLook } from '../model';
import { wordFor } from '../shapes/bpmnWords';
import { CELL_LINES } from '../shapes/tables';
import { TAB_ON_RIGHT } from '../shapes/umlForms';
import { flowIn, sketchIn } from './effects';
import { AROUND, TURNS } from './names';

export type Entries = Record<string, string | undefined>;

const bit = (on: boolean): string => (on ? '1' : '0');
const numbered = (value: number): string => String(tidy(value));

const looks = (look: Look): Entries => ({
  fillColor: look.fill ?? 'none',
  gradientColor: look.gradient ?? 'none',
  gradientDirection: look.gradientTo,
  swimlaneFillColor: look.body ?? 'none',
  strokeColor: look.stroke ?? 'none',
  strokeWidth: numbered(look.strokeWidth),
  dashed: bit(look.dash.length > 0),
  dashPattern: look.dash.length > 0 ? look.dash.join(' ') : undefined,
  opacity: numbered(look.opacity * 100),
  rounded: bit(look.rounded),
  shadow: bit(look.shadow),
  ...sketchIn(look.sketch),
});

const texts = (look: TextLook): Entries => ({
  fontSize: numbered(look.size),
  fontFamily: look.family,
  fontColor: look.color,
  fontStyle: String(
    Number(look.bold) +
      2 * Number(look.italic) +
      4 * Number(look.underline) +
      8 * Number(look.strike),
  ),
  align: look.align,
  verticalAlign: look.valign,
  whiteSpace: look.wraps ? 'wrap' : 'nowrap',
  horizontal: bit(!look.sideways),
  labelBackgroundColor: look.back ?? 'none',
  labelPosition: ['left', 'center', 'right'][look.beside.x + 1],
  verticalLabelPosition: ['top', 'middle', 'bottom'][look.beside.y + 1],
});

const arrows = ({ head, size, filled }: Arrow, side: 'start' | 'end'): Entries => ({
  [`${side}Arrow`]: head,
  [`${side}Size`]: numbered(size),
  [`${side}Fill`]: bit(filled),
});

/** In a style the address stands without its `;base64`, because `;` ends the value there. */
const imageIn = (image: string | undefined): string | undefined =>
  image?.replace(';base64,', ',').replaceAll(';', '%3B');

export const entriesOf = (thing: Shape | Line): Entries => ({
  ...looks(thing.look),
  ...texts(thing.textLook),
  ...(thing.locked ? { locked: '1' } : {}),
  ...(thing.unruled === true ? { styleRules: '0' } : {}),
  ...(thing.kind === 'shape'
    ? {
        ...Object.fromEntries(
          Object.entries(thing.params).map(([name, value]) => {
            if (name === 'turns') return ['direction', TURNS[value]];
            if (name === CELL_LINES) return ['tableRender', 'collapsed'];
            if (name === TAB_ON_RIGHT) return ['tabPosition', 'right'];
            return [name, wordFor(name, value) ?? numbered(value)];
          }),
        ),
        rotation: numbered(thing.rotation),
        flipH: bit(thing.flipX),
        flipV: bit(thing.flipY),
        image: imageIn(thing.image),
        container: bit(thing.container),
        collapsible: bit(thing.foldable),
        // A lane takes things in without being told, so it has to be told not to
        dropTarget: thing.container ? undefined : '0',
      }
    : {
        edgeStyle: thing.route === 'straight' ? 'none' : 'orthogonalEdgeStyle',
        // A word of our own: diagrams.net keeps it, and draws a line with right angles
        [AROUND]: thing.route === 'around' ? '1' : undefined,
        curved: bit(thing.curved),
        ...arrows(thing.start, 'start'),
        ...arrows(thing.end, 'end'),
        ...flowIn(thing.flow),
        exitX: thing.from.at === undefined ? undefined : numbered(thing.from.at.x),
        exitY: thing.from.at === undefined ? undefined : numbered(thing.from.at.y),
        entryX: thing.to.at === undefined ? undefined : numbered(thing.to.at.x),
        entryY: thing.to.at === undefined ? undefined : numbered(thing.to.at.y),
      }),
});

/** What has to change in a style that says `before` for it to say `after`. */
export const changesOf = (before: Entries, after: Entries): Entries =>
  Object.fromEntries(
    [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter((key) => before[key] !== after[key])
      .map((key) => [key, after[key]]),
  );

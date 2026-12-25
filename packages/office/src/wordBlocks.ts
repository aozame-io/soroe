/** Reads the paragraphs, lists and tables of a Word file, in their order. */
import { hexColor } from './colors';
import { inlinesOf, type InlineContext } from './wordInline';
import type { Block, Paragraph, Table, TableCell, TextLook } from './wordModel';
import type { Numbers } from './wordNumbers';
import { linedBy, paragraphOf } from './wordStyles';
import { deep, elements, flag, inside, numberOf, type XmlNode } from './xml';

export type BlockContext = Omit<InlineContext, 'box' | 'fit' | 'place'> & {
  numbers: Numbers;
  /** The bookmarks of a paragraph. */
  places: (names: readonly string[]) => void;
  /** Counts the blocks. It says `false` once there are more than the viewer draws. */
  more: () => boolean;
  /** Counts the cells of the tables in the same way. */
  cell: () => boolean;
  /** How many tables and boxes this one is in. */
  depth?: number;
  /** Something was more than the page can draw. */
  leftOut: () => void;
};

const MOST_COLUMNS = 200;
/** Tables in tables in tables: a browser takes longer for each one around them. */
const DEEPEST = 12;
/** Letters in one paragraph, as many as a hundred pages have. A browser lays all of them out at once. */
const LONGEST = 200_000;

/** Whether the text has a page end in it. One that is only the start of a new paragraph is `before`. */
const endsPage = (node: XmlNode): boolean =>
  deep(node, 'br').some(({ attrs }) => attrs['type'] === 'page');

function paragraphBlocks(node: XmlNode, inherited: TextLook, context: BlockContext): Block[] {
  const about = inside(node, 'pPr');
  const style = context.styles.get(inside(about, 'pStyle')?.attrs['val'], 'paragraph');
  const look = { ...style.paragraph, ...paragraphOf(about) };
  const boxes: Block[] = [];
  const places: string[] = [];
  let left = LONGEST;
  const children = inlinesOf(
    node,
    { ...inherited, ...style.text },
    {
      ...context,
      box: (content) => {
        boxes.push({ type: 'box', blocks: blocksOf(content, {}, context) });
      },
      fit: (text) => {
        if (text.length > left) context.leftOut();
        const kept = text.slice(0, left);
        left -= kept.length;
        return kept;
      },
      place: (name) => {
        if (name !== '') places.push(name);
      },
    },
  );
  context.places(places);
  const { numbering } = look;
  const number =
    numbering === undefined || numbering.list === '0'
      ? undefined
      : context.numbers.next(numbering.list, numbering.level);
  const outline = look.outline ?? 9;
  const heading = style.isTitle ? 1 : outline < 9 ? Math.min(outline + 1, 6) : undefined;
  const own = paragraphOf(about).indent;
  const paragraph: Paragraph = {
    type: 'paragraph',
    heading: children.length === 0 ? undefined : heading,
    mark: number?.mark,
    list: number === undefined || heading !== undefined ? undefined : numbering?.level,
    align: look.align,
    indent: own ?? number?.indent ?? look.indent,
    fill: look.fill,
    places,
    children,
  };
  const blocks: Block[] = [];
  if (flag(about, 'pageBreakBefore') === true) blocks.push({ type: 'page' });
  // An empty paragraph is a gap, unless it is only there to end the page or to hold a box
  const section = inside(about, 'sectPr');
  const isPage =
    endsPage(node) ||
    // A part of the file ends here, which mostly begins a new page
    (section !== undefined && inside(section, 'type')?.attrs['val'] !== 'continuous');
  if (children.length > 0 || places.length > 0 || (!isPage && boxes.length === 0))
    blocks.push(paragraph);
  blocks.push(...boxes);
  if (isPage) blocks.push({ type: 'page' });
  return blocks;
}

/** A whole number of columns. */
const countOf = (text: string | undefined, other: number): number =>
  Math.min(Math.max(Math.round(numberOf(text) ?? other), 0), MOST_COLUMNS);

type Placed = { cell: TableCell; column: number; goesOn: boolean };

/** The cells of a row with the columns they start in. */
function cellsOf(row: XmlNode, look: TextLook, context: BlockContext): Placed[] {
  let column = countOf(inside(row, 'trPr', 'gridBefore')?.attrs['val'], 0);
  const cells = elements(row).flatMap((node) =>
    node.name === 'sdt'
      ? elements(inside(node, 'sdtContent'), 'tc')
      : node.name === 'tc'
        ? [node]
        : [],
  );
  const drawn = cells.slice(0, MOST_COLUMNS).filter(() => context.cell());
  return drawn.flatMap((node) => {
    if (column >= MOST_COLUMNS) return [];
    const about = inside(node, 'tcPr');
    const columns = Math.min(
      Math.max(countOf(inside(about, 'gridSpan')?.attrs['val'], 1), 1),
      MOST_COLUMNS - column,
    );
    const merge = inside(about, 'vMerge');
    const goesOn = merge !== undefined && merge.attrs['val'] !== 'restart';
    const placed: Placed = {
      column,
      goesOn,
      cell: {
        columns,
        rows: 1,
        fill: hexColor(inside(about, 'shd')?.attrs['fill']),
        blocks: goesOn ? [] : blocksOf(node, look, context),
      },
    };
    column += columns;
    return placed;
  });
}

function tableOf(node: XmlNode, context: BlockContext): Table {
  const about = inside(node, 'tblPr');
  const style = context.styles.get(inside(about, 'tblStyle')?.attrs['val'], 'table');
  /** The cell that a column goes on with, for cells merged downwards. */
  const above = new Map<number, TableCell>();
  const rows = elements(node).flatMap((child) =>
    child.name === 'sdt'
      ? elements(inside(child, 'sdtContent'), 'tr')
      : child.name === 'tr'
        ? [child]
        : [],
  );
  const cellLines = (): boolean =>
    rows.some((row) =>
      elements(row, 'tc').some((cell) => linedBy(inside(cell, 'tcPr', 'tcBorders')) === true),
    );
  return {
    type: 'table',
    lined: linedBy(inside(about, 'tblBorders')) ?? style.lined ?? cellLines(),
    rows: rows.flatMap((row) => {
      const cells: TableCell[] = [];
      const placed = cellsOf(row, style.text, context);
      if (placed.length === 0) return [];
      placed.forEach(({ cell, column, goesOn }) => {
        const upper = goesOn ? above.get(column) : undefined;
        if (upper === undefined) {
          cells.push(cell);
          above.set(column, cell);
        } else upper.rows += 1;
      });
      return [{ isHead: flag(inside(row, 'trPr'), 'tblHeader') === true, cells }];
    }),
  };
}

/** The blocks in a part of the file: the body, a cell, a note or a box. */
export function blocksOf(
  parent: XmlNode | undefined,
  look: TextLook,
  around: BlockContext,
): Block[] {
  const blocks: Block[] = [];
  const depth = (around.depth ?? 0) + 1;
  if (depth > DEEPEST) {
    if (elements(parent).length > 0) around.leftOut();
    return blocks;
  }
  const context = { ...around, depth };
  const read = (node: XmlNode): void => {
    switch (node.name) {
      case 'p': {
        if (context.more()) blocks.push(...paragraphBlocks(node, look, context));
        break;
      }
      case 'tbl': {
        if (context.more()) blocks.push(tableOf(node, context));
        break;
      }
      // What stands around blocks without being one
      case 'sdt':
      case 'sdtContent':
      case 'customXml':
      case 'ins':
      case 'moveTo': {
        elements(node).forEach((child) => {
          read(child);
        });
        break;
      }
      case 'AlternateContent': {
        elements(inside(node, 'Choice') ?? inside(node, 'Fallback')).forEach((child) => {
          read(child);
        });
        break;
      }
      default:
    }
  };
  elements(parent).forEach((node) => {
    read(node);
  });
  return blocks;
}

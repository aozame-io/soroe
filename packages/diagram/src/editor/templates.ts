/** Shapes of the list that are made of several things. */
import type { Box } from '../canvas/geometry';
import { newShape } from '../file/fresh';
import { richOf, type Shape, type Thing } from '../model';
import { INHERIT } from '../shapes/tableEdges';
import { CELL, ROW, TABLE } from '../shapes/tables';
import type { Stamp } from './commands';

export const UML_CLASS = 'umlClass';
export const TITLED_TABLE = 'titledTable';
export const LANE_TABLE = 'laneTable';

const [WIDE, HIGH, GAP] = [160, 26, 8];

const box = (y: number, height: number): Box => ({ x: 0, y, width: WIDE, height });
function umlClass(title: string): Thing[] {
  const lane = newShape('swimlane', '', box(0, 3 * HIGH + GAP));
  const row = (y: number, text: string): Shape => {
    const shape = newShape('text', lane.id, box(y, HIGH));
    return {
      ...shape,
      text: richOf(text),
      textLook: {
        ...shape.textLook,
        align: 'left',
        valign: 'top',
        inset: { ...shape.textLook.inset, left: 6 },
      },
    };
  };
  const rule = newShape('line', lane.id, box(2 * HIGH, GAP));
  return [
    { ...lane, text: richOf(title), params: { ...lane.params, startSize: HIGH } },
    row(HIGH, '+ field: type'),
    { ...rule, look: { ...rule.look, strokeWidth: 1 } },
    row(2 * HIGH + GAP, '+ method(): type'),
  ];
}

type TableForm = {
  rows: number;
  columns: number;
  cell: { width: number; height: number };
  /** How high the titles are; 0 for none. */
  head: number;
  /** With titles on the left of the rows and at the top of the columns, and cells that others are put into. */
  lanes?: boolean;
};
const CELL_SIZE = { width: 60, height: 40 };
const TABLES: Readonly<Record<string, TableForm>> = {
  [TABLE]: { rows: 3, columns: 3, cell: CELL_SIZE, head: 0 },
  [TITLED_TABLE]: { rows: 3, columns: 3, cell: CELL_SIZE, head: 30 },
  [LANE_TABLE]: { rows: 2, columns: 2, cell: { width: 120, height: 100 }, head: 40, lanes: true },
};

const titled = (shape: Shape, startSize: number): Shape => ({
  ...shape,
  params: { ...shape.params, startSize },
});
function laneCell(row: string, at: Box, title: number): Shape {
  const lane = titled(newShape('swimlane', row, at), title);
  return {
    ...lane,
    foldable: false,
    look: { ...lane.look, fill: undefined, stroke: INHERIT },
    textLook: { ...lane.textLook, bold: false },
  };
}
/** A table with rows of cells, all empty. */
export function tableOf(
  title: string,
  { rows, columns, cell, head, lanes = false }: TableForm,
): Thing[] {
  const left = lanes ? head : 0;
  const width = left + columns * cell.width;
  const table = newShape(TABLE, '', { x: 0, y: 0, width, height: head + rows * cell.height });
  const parts = Array.from({ length: rows }, (_, i): Shape[] => {
    const at = { x: 0, y: head + i * cell.height, width, height: cell.height };
    const row = titled(newShape(ROW, table.id, at), left);
    const cells = Array.from({ length: columns }, (__, j): Shape => {
      const place = { ...cell, x: left + j * cell.width, y: 0 };
      return lanes ? laneCell(row.id, place, i === 0 ? head : 0) : newShape(CELL, row.id, place);
    });
    return [row, ...cells];
  });
  return [{ ...titled(table, head), text: richOf(head === 0 ? '' : title) }, ...parts.flat()];
}

/** What a shape of the list puts on the page: itself, or the things it is made of. */
export function stampOf(shape: string, name: string): Stamp {
  const table = TABLES[shape];
  if (table !== undefined) return tableOf(name, table);
  return shape === UML_CLASS ? umlClass(name) : shape;
}

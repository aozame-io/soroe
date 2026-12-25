/** The look of a cell as CSS. */
import { pixels } from './cellStyles';
import type { SheetData } from './sheet';
import type { Workbook } from './workbook';

/** A, B … Z, AA, as Excel names its columns. `column` counts from 0. */
export function columnName(column: number): string {
  let [left, name] = [column + 1, ''];
  // oxlint-disable-next-line no-restricted-syntax -- a digit at a time: how many there are is known when nothing is left
  while (left > 0) {
    name = String.fromCodePoint(65 + ((left - 1) % 26)) + name;
    left = Math.floor((left - 1) / 26);
  }
  return name;
}

const ALIGN: Readonly<Record<string, string>> = {
  left: 'start',
  right: 'end',
  center: 'center',
  centerContinuous: 'center',
  justify: 'justify',
  distributed: 'justify',
};
const VERTICAL: Readonly<Record<string, string>> = { top: 'start', center: 'center' };

/** 11 points, what Excel writes in unless told otherwise. Other sizes go by it. */
const USUAL = pixels(11);

/** Only what differs from a plain cell, as this runs for every cell in sight. */
export function cellStyle(
  book: Workbook,
  data: SheetData,
  row: number,
  column: number,
  locale: string,
): Record<string, string> | undefined {
  const cell = data.cell(row, column);
  if (cell === undefined) return undefined;
  const look = book.look(cell);
  const style: Record<string, string> = {};
  const { value } = cell;
  // Numbers stand at the end, and what is true, false or an error in the middle
  const plain =
    typeof value === 'number'
      ? 'end'
      : typeof value === 'boolean' || cell.isError === true
        ? 'center'
        : 'start';
  const align = ALIGN[look.align] ?? plain;
  if (align !== 'start') style['textAlign'] = align;
  style['alignItems'] = VERTICAL[look.valign] ?? 'end';
  style['whiteSpace'] = look.wrap ? 'pre-wrap' : 'nowrap';
  // As narrow as in Excel, whose widths leave no more room than this
  style['paddingInline'] = '4px';
  if (look.indent > 0)
    style[align === 'end' ? 'paddingInlineEnd' : 'paddingInlineStart'] = `${4 + look.indent * 9}px`;
  if (look.bold) style['fontWeight'] = '700';
  if (look.italic) style['fontStyle'] = 'italic';
  const lines = [look.underline ? 'underline' : '', look.strike ? 'line-through' : ''];
  const line = lines.join(' ').trim();
  if (line !== '') style['textDecoration'] = line;
  const color = book.shown(cell, locale).color ?? look.color;
  if (color !== undefined) style['color'] = color;
  if (look.size !== undefined && look.size !== USUAL)
    style['fontSize'] = `${Math.round((look.size / USUAL) * 100) / 100}em`;
  if (look.fill !== undefined) style['backgroundColor'] = look.fill;
  const { top, right, bottom, left } = look.lines;
  if (top !== undefined) style['borderTop'] = top;
  if (right !== undefined) style['borderRight'] = right;
  if (bottom !== undefined) style['borderBottom'] = bottom;
  if (left !== undefined) style['borderLeft'] = left;
  return style;
}

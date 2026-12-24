/** The shapes of the rows of a table with commas. They have no places yet. */
import { broken, heightOf, type Measure } from '../draw/text';
import { readCell } from '../file/readCell';
import { el, type XmlElement } from '../file/xml';
import { newId, type Shape, type Thing } from '../model';
import type { Csv, Row } from './csvText';
import { boxFor } from './sizes';

const STYLE = 'whiteSpace=wrap;html=1;';
const PARENT_STYLE = 'swimlane;whiteSpace=wrap;html=1;';
/** One with its name beside it is a picture or a sign. */
const SIGN = 50;

/** `%name%` stands for what the row has in that column. What is no column stays as it is. */
export const filled = (text: string, row: Row, values: ReadonlyMap<string, string>): string =>
  text.replaceAll(
    /%(?<name>[^%\s](?:[^%\n]*[^%\s])?)%/gu,
    (whole, name: string) => row.get(name) ?? values.get(name) ?? whole,
  );
export const listOf = (text = ''): string[] =>
  text.split(',').flatMap((name) => (name.trim() === '' ? [] : [name.trim()]));

/** Labels are HTML here, whatever the style says. */
export const withHtml = (style: string): string =>
  /(?:^|;)html=1(?:;|$)/u.test(style) ? style : `${style.replace(/;?$/u, ';')}html=1;`;

/** The columns that are kept with a shape. In a file their names have to be names of attributes. */
function dataOf(row: Row, ignored: ReadonlySet<string>): Record<string, string> {
  const kept = [...row].filter(([name, value]) => !ignored.has(name) && value !== '');
  return Object.fromEntries(
    kept.map(([name, value]) => [name.replaceAll(/^[^a-z_]|[^\w.-]/giu, '_'), value]),
  );
}

/** A cell as diagrams.net would make it, in the element with its columns. */
function carried(label: string, cell: XmlElement, data: Record<string, string>): Thing {
  const { label: _, id: __, ...others } = data;
  const thing = readCell({ cell, around: el('object', { ...others, label, id: '' }, [cell]) });
  return { ...thing, id: newId() };
}

/** Finds the row that a name stands for: what the column says, or the columns that rows are mostly named by. */
export function finder({ rows, columns }: Csv, wanted: readonly (string | undefined)[]) {
  const names = [...wanted.flatMap((name) => name ?? []), 'id', 'name', columns[0] ?? ''];
  const indexes = names.map((column) => {
    const index = new Map<string, number>();
    for (const [i, row] of rows.entries()) {
      const value = row.get(column);
      if (value !== undefined && value !== '' && !index.has(value)) index.set(value, i);
    }
    return index;
  });
  return (value: string): number | undefined =>
    indexes.map((index) => index.get(value)).find((at) => at !== undefined);
}

export function sizesOf(shape: Shape, row: Row, { said }: Csv, measure: Measure) {
  const lines = broken(shape.text, shape.textLook, measure);
  const text = {
    width: Math.max(0, ...lines.map((line) => line.width)),
    height: heightOf(lines),
  };
  const { beside } = shape.textLook;
  const isBeside = beside.x !== 0 || beside.y !== 0;
  const padding = 2 * (Number(said('padding')) || 0);
  const auto = isBeside
    ? { width: SIGN, height: SIGN }
    : boxFor(shape.shape, { width: text.width + padding, height: text.height + padding });
  const sideOf = (key: 'width' | 'height'): number => {
    const value = said(key) ?? 'auto';
    const long = Number(value.startsWith('@') ? row.get(value.slice(1)) : value);
    return long > 0 && long < 10_000 ? long : auto[key];
  };
  const size = { width: sideOf('width'), height: sideOf('height') };
  // Room for the name as well
  const room = {
    width:
      beside.x === 0
        ? Math.max(size.width, isBeside ? text.width : 0)
        : size.width + 2 * text.width,
    height: beside.y === 0 ? size.height : size.height + 2 * text.height,
  };
  return { size, room };
}

type RowShapes = {
  readonly shapes: readonly Shape[];
  /** The number of the row that each lies in. */
  readonly parents: readonly (number | undefined)[];
  /** The rows that others lie in. */
  readonly holders: ReadonlySet<number>;
};
export function shapesOf(csv: Csv, layer: string): RowShapes {
  const { rows, said, named } = csv;
  const find = finder(csv, [said('identity')]);
  const parentColumn = said('parent');
  // One can only lie in another that comes before it, so none lies in itself
  const parents = rows.map((row, i) => {
    const at = parentColumn === undefined ? undefined : find(row.get(parentColumn) ?? '');
    return at !== undefined && at < i ? at : undefined;
  });
  const holders = new Set(parents.filter((one) => one !== undefined));
  const values = named('vars');
  const ignored = new Set(listOf(said('ignore')));
  const [byStyle, byLabel] = [said('stylename'), said('labelname')];
  const label =
    said('label') ?? (csv.columns.includes('name') ? '%name%' : `%${csv.columns[0] ?? ''}%`);
  const styleFor = (row: Row): string => {
    const own = byStyle === undefined ? undefined : named('styles').get(row.get(byStyle) ?? '');
    const unknown = byStyle === undefined ? undefined : said('unknownstyle');
    return own ?? unknown ?? said('style') ?? STYLE;
  };
  const shapes: Shape[] = [];
  for (const [i, row] of rows.entries()) {
    const style = holders.has(i) ? (said('parentstyle') ?? PARENT_STYLE) : styleFor(row);
    const ownLabel =
      byLabel === undefined ? undefined : named('labels').get(row.get(byLabel) ?? '');
    const link = row.get(said('link') ?? '');
    const cell = el('mxCell', { style: withHtml(filled(style, row, values)), vertex: '1' }, [
      el('mxGeometry', { as: 'geometry' }),
    ]);
    const data = {
      ...dataOf(row, ignored),
      ...(link === undefined || link === '' ? {} : { link }),
    };
    const shape = carried(filled(ownLabel ?? label, row, values), cell, data);
    if (shape.kind !== 'shape') throw new TypeError('not a shape');
    shapes.push({ ...shape, parent: shapes[parents[i] ?? -1]?.id ?? layer });
  }
  return { shapes, parents, holders };
}

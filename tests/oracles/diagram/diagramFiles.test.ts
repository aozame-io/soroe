/**
 * The diagram editor keeps what is in a `.drawio` file. A file that is opened and saved without an edit comes out
 * with the same elements and attributes, also those that the editor knows nothing about; and an edit of one thing
 * changes no other cell.
 *
 *   <mxCell id="a" style="shape=mxgraph.odd;foo=bar;" new="1" …/>  opened, saved → the same
 *
 * The cells are put together here with names and values that no version of the format has, so nothing is expected
 * from the code under test: the file that goes in is the expected one.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, dictionary, integer, record, string } from 'fast-check';

import { withText } from '../../../packages/diagram/src/editor/edits';
import { readDrawio } from '../../../packages/diagram/src/file/read';
import { writeDrawio } from '../../../packages/diagram/src/file/write';
import { oracle } from '../oracle';

type Cell = {
  line: boolean;
  value: string;
  style: string;
  x: number;
  y: number;
  width: number;
  known: Record<string, string>;
  inside: number;
};
type Input = { cells: Cell[]; edited: number; strange: Strange[] };
/** Elements that no program we know writes: before which cell each stands, and which it is. */
type Strange = { before: number; text: string };

const name = string({ unit: constantFrom('a', 'k', 'z', 'Q'), minLength: 2, maxLength: 5 }).map(
  (text) => `x${text}`,
);
const value = string({
  unit: constantFrom('a', ' ', '<', '&', '"', '1', '図', '\n', '%', "'"),
  maxLength: 8,
});
const piece = constantFrom(
  'rounded=1',
  'fillColor=#ff0000',
  'fillColor=none',
  'strokeWidth=2.50',
  'dashed=1',
  'ellipse',
  'shape=mxgraph.odd.thing',
  'foo=bar',
  'html=1',
  'opacity=30',
  'edgeStyle=orthogonalEdgeStyle',
  'endArrow=none',
  'points=[[0,0.5]]',
  'align=left',
  'sketch=1',
);
const inputs = record({
  cells: array(
    record({
      line: boolean(),
      value,
      style: array(piece, { maxLength: 6 }).map((pieces) =>
        pieces.map((one) => `${one};`).join(''),
      ),
      x: integer({ min: -500, max: 500 }),
      y: integer({ min: -500, max: 500 }),
      width: integer({ min: 0, max: 400 }),
      known: dictionary(name, value, { maxKeys: 3 }),
      inside: integer({ min: 0, max: 8 }),
    }),
    { maxLength: 8 },
  ),
  edited: integer({ min: 0, max: 7 }),
  strange: array(
    record({
      before: integer({ min: 0, max: 8 }),
      text: constantFrom(
        '<weird odd="1"/>',
        '<weird><inner a="2"/></weird>',
        '<object id="o" label="L" k="v"/>',
        '<UserObject label="empty"><other/></UserObject>',
      ),
    }),
    { maxLength: 4 },
  ),
});

const escaped = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\n', '&#10;');
/** One cell, in the layer or in a cell before it. */
function cellText(cell: Cell, at: number): string {
  const parent = cell.inside < at ? `c${String(cell.inside)}` : '1';
  const more = Object.entries(cell.known).map(([key, text]) => ` ${key}="${escaped(text)}"`);
  const place = cell.line
    ? `<mxGeometry relative="1" as="geometry"><mxPoint x="${String(cell.x)}" y="${String(cell.y)}" as="sourcePoint"/><mxPoint x="${String(cell.y)}" y="${String(cell.width)}" as="targetPoint"/></mxGeometry>`
    : `<mxGeometry x="${String(cell.x)}" y="${String(cell.y)}" width="${String(cell.width)}" height="40" as="geometry"/>`;
  return `<mxCell id="c${String(at)}" value="${escaped(cell.value)}" style="${cell.style}" ${cell.line ? 'edge' : 'vertex'}="1" parent="${parent}"${more.join('')}>${place}</mxCell>`;
}
const fileOf = (cells: readonly string[]): string =>
  `<mxfile host="somewhere" xodd="1"><first/><diagram id="p" name="One"><note/><mxGraphModel dx="10" xodd="2" math="1"><ahead/><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root><behind/><root><again/></root></mxGraphModel><behind/></diagram><last/></mxfile>`;

/** The two ways to write the same character. */
const spelled = (text: string): string =>
  text.replaceAll('&gt;', '>').replaceAll('&#xa;', '&#10;').replaceAll('&#39;', "'");
/** Elements with their attributes in any order, so that only what a reader of the file sees is compared. */
function seen(xml: string): string[] {
  const found: string[] = [];
  new HTMLRewriter()
    .on('*', {
      element(el) {
        found.push(
          [
            el.tagName,
            ...[...el.attributes].map(([key, text]) => `${key}=${spelled(text)}`).toSorted(),
          ].join(' '),
        );
      },
    })
    .transform(xml.replaceAll(/<(\w+)([^>]*)\/>/gu, '<$1$2></$1>'));
  return found;
}

const CELL: Cell = {
  line: false,
  value: '',
  style: '',
  x: 0,
  y: 0,
  width: 80,
  known: {},
  inside: 8,
};

oracle<Input>({
  law: 'opening and saving a .drawio file loses nothing, and an edit changes no other cell',
  authority: 'docs/ui/diagram.md "What is kept in a file"',
  inputs,
  edges: [
    { cells: [], edited: 0, strange: [] },
    {
      cells: [CELL, CELL],
      edited: 0,
      strange: [0, 1, 2, 2].map((before) => ({ before, text: '<object id="o" label="L" k="v"/>' })),
    },
    { cells: [{ ...CELL, value: ' <b> a  b', known: { xnew: '"&\n' } }], edited: 0, strange: [] },
    {
      cells: [CELL, { ...CELL, line: true, inside: 0, style: 'foo=bar;endArrow=none;' }],
      edited: 1,
      strange: [{ before: 1, text: '<weird odd="1"/>' }],
    },
    {
      cells: [{ ...CELL, style: 'shape=mxgraph.odd.thing;ellipse;ellipse;' }, CELL],
      edited: 1,
      strange: [],
    },
  ],
  async check({ cells, edited, strange }) {
    const at = (place: number): string[] =>
      strange
        .filter(({ before }) => Math.min(before, cells.length) === place)
        .map((one) => one.text);
    const texts = [
      ...cells.flatMap((cell, i) => [...at(i), cellText(cell, i)]),
      ...at(cells.length),
    ];
    const file = fileOf(texts);
    const diagram = await readDrawio(file);
    expect(seen(writeDrawio(diagram))).toEqual(seen(file));

    const [page] = diagram.pages;
    if (page === undefined || edited >= cells.length) return;
    const id = `c${String(edited)}`;
    const next = { ...diagram, pages: [withText(page, id, [{ text: 'edited' }])] };
    const others = (list: readonly string[]): string[] =>
      list.filter((line) => !line.includes(` id=${id} `));
    expect(others(seen(writeDrawio(next)))).toEqual(others(seen(file)));
  },
});

/** Opens a `.docx` (or a `.docm`, whose macros are never read) as blocks to draw. */
import { invalid } from './errors';
import { besides, mainPart, relationsOf } from './parts';
import { picturesOf, type Pictures } from './pictures';
import { blocksOf, type BlockContext } from './wordBlocks';
import type { Block } from './wordModel';
import { numbersOf } from './wordNumbers';
import { stylesOf } from './wordStyles';
import { elements, inside, parseXml, type XmlNode } from './xml';
import { openZip, type ZipLimits } from './zip';

export type WordDocument = {
  blocks: Block[];
  /** The notes at the foot of the pages and at the end, in the order of their signs in the text. */
  notes: Block[][];
  /** It has more paragraphs than are drawn: the rest is left out. */
  isCut: boolean;
  /** The place a bookmark stands for: the first bookmark of its paragraph, which the paragraph is known by. */
  places: ReadonlyMap<string, string>;
  pictures: Pictures;
};

/** More paragraphs and tables than this would make the page slow. */
const MOST_BLOCKS = 20_000;
/** How many cells and how many pieces of text there can be for each of them, which no real file comes near. */
const [CELLS, PIECES] = [5, 20];

export async function openDocument(
  bytes: Uint8Array<ArrayBuffer>,
  {
    signal,
    limits,
    most = MOST_BLOCKS,
  }: { signal?: AbortSignal; limits?: ZipLimits; most?: number } = {},
): Promise<WordDocument> {
  const zip = openZip(bytes, limits);
  const main = await mainPart(zip);
  const relations = await relationsOf(zip, main);
  const document = await parseXml(await zip.text(main), signal);
  const body = inside(document, 'body');
  if (document.name !== 'document' || body === undefined) throw invalid('not a document');
  const [styles, numbering, footnotes, endnotes] = await Promise.all(
    ['styles', 'numbering', 'footnotes', 'endnotes'].map((type) => besides(zip, relations, type)),
  );
  const partOf = (type: string): string =>
    relations.values().find((relation) => relation.type === type)?.part ?? '';
  const written = {
    footnote: new Map(elements(footnotes, 'footnote').map((node) => [node.attrs['id'], node])),
    endnote: new Map(elements(endnotes, 'endnote').map((node) => [node.attrs['id'], node])),
  };
  const from = {
    footnote: await relationsOf(zip, partOf('footnotes')),
    endnote: await relationsOf(zip, partOf('endnotes')),
  };

  const known = new Map<XmlNode, number>();
  const named: { kind: 'footnote' | 'endnote'; node: XmlNode }[] = [];
  const places = new Map<string, string>();
  let [count, cells, pieces, hasLeftOut] = [0, 0, 0, false];
  const context: BlockContext = {
    styles: stylesOf(styles),
    numbers: numbersOf(numbering),
    relations,
    note(kind, id) {
      const node = written[kind].get(id);
      if (node === undefined) return undefined;
      const at = known.get(node) ?? named.length;
      if (at === named.length) {
        if (at >= most) return undefined;
        known.set(node, at);
        named.push({ kind, node });
      }
      return at;
    },
    places(names) {
      names.forEach((name) => {
        if (!places.has(name)) places.set(name, names[0] ?? name);
      });
    },
    more() {
      count += 1;
      return count <= most;
    },
    cell() {
      cells += 1;
      return cells <= most * CELLS;
    },
    leftOut() {
      hasLeftOut = true;
    },
    piece(many = 1) {
      pieces += many;
      return pieces <= most * PIECES;
    },
  };
  signal?.throwIfAborted();
  const blocks = blocksOf(body, {}, context);
  const notes = named.map(({ kind, node }) =>
    blocksOf(node, {}, { ...context, relations: from[kind], note: () => undefined }),
  );
  const isCut = hasLeftOut || count > most || cells > most * CELLS || pieces > most * PIECES;
  return { blocks, notes, isCut, places, pictures: picturesOf(zip) };
}

/**
 * Library files of the diagram editor: shapes of one's own under any name.
 *
 *   write a library, read it  → the same names in the same order, and the same things in each, in the corner of the page
 *
 * The expected names and texts are the ones that were put in.
 */
import { expect } from 'bun:test';

import { array, integer, record, string } from 'fast-check';

import { newShape } from '../../../packages/diagram/src/file/fresh';
import { readLibrary, writeLibrary } from '../../../packages/diagram/src/file/library';
import { readDrawio } from '../../../packages/diagram/src/file/read';
import { writeDrawio } from '../../../packages/diagram/src/file/write';
import { newDiagram, plain, richOf, type Diagram } from '../../../packages/diagram/src/model';
import { oracle } from '../oracle';

type Input = { name: string; texts: string[]; at: number }[];
/** What XML cannot hold is not in a drawing either. */
const words = string({ unit: 'grapheme', maxLength: 12 });
const inputs = array(
  record({
    name: words.filter((name) => name.trim() !== ''),
    texts: array(string({ unit: 'grapheme-ascii', maxLength: 8 }), { minLength: 1, maxLength: 3 }),
    at: integer({ min: -500, max: 500 }),
  }),
  { maxLength: 4 },
);

function drawing(texts: readonly string[], at: number): Diagram {
  const diagram = newDiagram();
  const [page] = diagram.pages;
  const layer = page?.things[0]?.id;
  if (page === undefined || layer === undefined) throw new Error('a new drawing has a page');
  const shapes = texts.map((text, i) => ({
    ...newShape('rectangle', layer, { x: at + i * 10, y: at, width: 40, height: 20 }),
    text: richOf(text),
  }));
  return { ...diagram, pages: [{ ...page, things: [...page.things, ...shapes] }] };
}
const seen = async (text: string): Promise<unknown[]> => {
  const { pages } = await readDrawio(text);
  return (pages[0]?.things ?? []).flatMap((thing) =>
    thing.kind === 'shape' ? [{ text: plain(thing.text), box: thing.box }] : [],
  );
};

oracle<Input>({
  law: 'a library that is written and read again has the same shapes under the same names',
  authority: 'docs/ui/diagram.md "Shapes of your own"',
  inputs,
  edges: [
    [],
    [{ name: ']]></mxlibrary>', texts: ['<b>&amp;</b>'], at: 0 }],
    [
      { name: '"\\', texts: ['"', "'"], at: -3 },
      { name: '図形 👩‍💻', texts: ['x'], at: 500 },
    ],
  ],
  async check(shapes) {
    const own = shapes.map(({ name, texts, at }) => ({
      name,
      drawing: writeDrawio(drawing(texts, at)),
    }));
    const inCorner = shapes.map(({ texts }) => ({ drawing: writeDrawio(drawing(texts, 0)) }));
    const again = await readLibrary(await writeLibrary(own));
    expect(again.map(({ name }) => name)).toEqual(shapes.map(({ name }) => name));
    const [is, was] = await Promise.all(
      [again, inCorner].map((all) => Promise.all(all.map(({ drawing: text }) => seen(text)))),
    );
    expect(is).toEqual(was ?? []);
    expect(is?.map((things) => things.length)).toEqual(shapes.map(({ texts }) => texts.length));
  },
});

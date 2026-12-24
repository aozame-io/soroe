/** The file of our own form: how it is written, and what is refused. */
import { describe, expect, test } from 'bun:test';

import { DiagramError } from '../src/file/error';
import { formatOf, readDiagram, writeDiagram } from '../src/file/open';
import { readDrawio } from '../src/file/read';
import { newDiagram, type Diagram } from '../src/model';
import { cells, fileOf, PAIR } from './samples';

/** A file as version 1 writes it. Files like this are on people's disks: it has to be read in every later version. */
const FIRST = `{
  "type": "soroe-diagram",
  "version": 1,
  "pages": [{
      "id": "p",
      "name": "Sign in",
      "gridSize": 20,
      "things": [
        {"kind":"layer","id":"l"},
        {"kind":"shape","id":"a","parent":"l","shape":"rhombus","box":[40,40,120,80],"text":"Known?","look":{"fill":"#fff2cc","rounded":true}},
        {"kind":"shape","id":"b","parent":"l","shape":"image","box":[240,40,80,80],"text":[{"text":"No ","bold":true},{"text":"way"}],"image":"logo","look":{"fill":null,"stroke":null},"textLook":{"beside":[0,1]}},
        {"kind":"line","id":"c","parent":"l","from":{"thing":"a","at":[1,0.5]},"to":{"thing":"b"},"via":[[200,20]],"route":"orthogonal","end":{"head":"block"}}
      ]
    }],
  "pictures": {
    "logo": "data:image/png;base64,AAAA"
  }
}
`;
const refused = async (source: string | Blob): Promise<DiagramError> => {
  try {
    await readDiagram(source);
  } catch (error) {
    if (error instanceof DiagramError) return error;
    throw error;
  }
  throw new Error('it was read');
};
/** The file with something in it changed. */
const altered = (before: string, after: string): string => {
  expect(FIRST).toContain(before);
  return FIRST.replace(before, after);
};

test('a file of the first version is read', async () => {
  const diagram = await readDiagram(FIRST);
  expect(formatOf(diagram)).toBe('json');
  const [page] = diagram.pages;
  expect(page).toMatchObject({ name: 'Sign in', grid: true, gridSize: 20 });
  expect(page?.things).toMatchObject([
    { kind: 'layer' },
    {
      shape: 'rhombus',
      box: { x: 40, y: 40, width: 120, height: 80 },
      text: [{ text: 'Known?' }],
      look: { fill: '#fff2cc', stroke: '#000000', rounded: true },
    },
    {
      image: 'data:image/png;base64,AAAA',
      look: { fill: undefined, stroke: undefined },
      textLook: { beside: { x: 0, y: 1 }, size: 12 },
    },
    {
      from: { thing: 'a', at: { x: 1, y: 0.5 } },
      via: [{ x: 200, y: 20 }],
      end: { head: 'block' },
    },
  ]);
});
test('it is written with a line for each thing, and only what is not as usual', async () => {
  // All but the name of the picture, which goes by what is in it
  const written = writeDiagram(await readDiagram(FIRST));
  const name = /"image":"(?<name>\w+)"/u.exec(written)?.groups?.['name'] ?? '';
  expect(written.replaceAll(`"${name}"`, '"logo"')).toBe(FIRST);
});
test('a drawing is saved in the form it came in, and in the other when it is asked for', async () => {
  const drawio = await readDiagram(fileOf(cells(PAIR)));
  expect(formatOf(drawio)).toBe('drawio');
  expect(writeDiagram(drawio)).toStartWith('<mxfile');
  const own = await readDiagram(writeDiagram(drawio, 'json'));
  expect(formatOf(own)).toBe('json');
  expect(writeDiagram(newDiagram())).toStartWith('{\n  "type": "soroe-diagram"');
  expect(formatOf(await readDrawio(''))).toBe('drawio');
});
test('a picture that is used twice is in the file once', async () => {
  const diagram = await readDiagram(FIRST);
  const twice: Diagram = {
    ...diagram,
    pages: [...diagram.pages, ...diagram.pages],
  };
  expect(writeDiagram(twice).split('base64,AAAA')).toHaveLength(2);
});

describe('what is refused, and where it says the file is wrong', () => {
  test.each([
    ['"box":[40,40,120,80]', '"box":[40,40,120]', 'pages[0].things[1].box has to be 4 numbers'],
    [
      '"box":[40,40,120,80]',
      '"box":[40,40,-1,80]',
      'pages[0].things[1].box has to be a box with a size',
    ],
    [
      '"fill":"#fff2cc"',
      '"fill":"url(https://a.example)"',
      'pages[0].things[1].look.fill has to be a color',
    ],
    [
      '"kind":"line"',
      '"kind":"river"',
      'pages[0].things[3].kind has to be one of layer, shape, line',
    ],
    [
      '"image":"logo"',
      '"image":"other"',
      'things[2].image has to be the name of one of the pictures',
    ],
    [
      '"image":"logo"',
      '"image":"constructor"',
      'things[2].image has to be the name of one of the pictures',
    ],
    ['data:image/png;base64,AAAA', 'https://a.example/a.png', 'pictures.logo has to be a picture'],
    ['"text":"Known?"', '"text":7', 'things[1].text has to be a list'],
    ['"rounded":true', '"rounded":"yes"', 'look.rounded has to be true or false'],
    ['"at":[1,0.5]', '"at":[1,"0.5"]', 'things[3].from.at[1] has to be a number'],
    ['"id":"l"}', '"id":"l","drawio":"<mxCell"}', 'things[0].drawio has to be XML'],
    ['"id":"l"}', '"id":"l","drawio":"<other/>"}', 'things[0].drawio has to be a cell'],
    ['"gridSize": 20', '"drawio": "<other/>"', 'pages[0].drawio has to be a page'],
    ['"look":{"fill":null', '"look":[{"fill":null', undefined],
    ['"version": 1', '"version": 0', 'version has to be 1'],
    ['soroe-diagram', 'other', 'type has to be one of soroe-diagram'],
  ])('%s → %s', async (before, after, message) => {
    const error = await refused(altered(before, after));
    expect(error.message).toContain(message ?? 'damaged');
    expect(error.isNewer).toBe(false);
  });
  test('no page, and a later version', async () => {
    const none = await refused('{"type":"soroe-diagram","version":1,"pages":[]}');
    expect(none.message).toContain('at least one page');
    const later = await refused('{"type":"soroe-diagram","version":2}');
    expect(later.isNewer).toBe(true);
    const list = await refused('{"pages":[1]');
    expect(list.message).toBe('the drawing is damaged');
  });
});

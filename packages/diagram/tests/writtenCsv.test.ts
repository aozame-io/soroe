/** Tables with commas as diagrams, told what to do as diagrams.net has it. */
import { describe, expect, test } from 'bun:test';

import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import { plain, type Shape } from '../src/model';
import { diagramFromText } from '../src/written/written';
import { failing, forms, joins, lines, shapes } from './writtenThings';

const TEAM = `## A team
# label: %name%<br><i>%job%</i>
# style: ellipse;fillColor=%fill%;whiteSpace=wrap
# connect: {"from": "boss", "to": "name", "invert": true, "label": "leads", \\
#   "style": "endArrow=block;dashed=1;"}
# connect: {"from":"likes","to":"id","fromlabel":"job","tolabel":"job"}
# ignore: fill,boss
# link: url
id,name,job,boss,likes,fill,url,Office no.
1,Ann,CFO,,,#ddeeff,https://example.com,12
2,"Bo, ""the"" one",IT,Ann,"1, 3",#ffeedd,,
3,Cy,HR,Ann,nobody,none,,`;

const sizes = (all: readonly Shape[]) => all.map(({ box }) => [box.width, box.height]);

describe('a table of commas', () => {
  test('has a shape for each row and a line for each name', () => {
    expect(forms(TEAM)).toEqual([
      'ellipse Ann\nCFO',
      'ellipse Bo, "the" one\nIT',
      'ellipse Cy\nHR',
    ]);
    expect(shapes(TEAM).map(({ look }) => look.fill)).toEqual(['#ddeeff', '#ffeedd', undefined]);
    expect(joins(TEAM)).toEqual([
      'Ann\nCFO [leads] Bo, "the" one\nIT',
      'Ann\nCFO [leads] Cy\nHR',
      'Bo, "the" one\nIT [IT CFO] Ann\nCFO',
      'Bo, "the" one\nIT [IT HR] Cy\nHR',
    ]);
    expect(lines(TEAM)[0]).toMatchObject({ end: { head: 'block' }, look: { dash: [3, 3] } });
  });
  test('keeps the columns in a file, and the link', async () => {
    const file = writeDrawio(diagramFromText(TEAM));
    expect(file).toContain('job="CFO"');
    expect(file).toContain('Office_no.="12"');
    expect(file).toContain('link="https://example.com"');
    expect(file).not.toContain('boss=');
    const opened = await readDrawio(file);
    const again = opened.pages[0]?.things ?? [];
    expect(again.filter(({ kind }) => kind === 'shape').map(({ text }) => plain(text))).toEqual(
      shapes(TEAM).map(({ text }) => plain(text)),
    );
    expect(new Set(again.map(({ id }) => id)).size).toBe(again.length);
  });
  test('needs nothing said, and may come from a spreadsheet', () => {
    expect(forms('name,team\nA,x\nB,y')).toEqual(['rectangle A', 'rectangle B']);
    expect(forms('who\tteam\nA, B\tx')).toEqual(['rectangle A, B']);
    expect(forms('who;team\nA;x')).toEqual(['rectangle A']);
  });
  test('styles and labels by a column', () => {
    const text = `# stylename: kind
      # styles: {"db": "shape=cylinder3;", "odd": "rhombus;"}
      # unknownstyle: ellipse;
      # labelname: kind
      # labels: {"db": "The %name% of %who%"}
      # vars: {"who": "us"}
      # label: 100% %name%
      name,kind
      a,db
      b,odd
      c,other
      d,`;
    expect(forms(text)).toEqual([
      'cylinder The a of us',
      'rhombus 100% b',
      'ellipse 100% c',
      'ellipse 100% d',
    ]);
  });
  test('rows in other rows', () => {
    const text = `# parent: in
      # parentstyle: swimlane;fillColor=#eeeeee;
      # connect: {"from":"to","to":"id"}
      # layout: horizontalflow
      id,name,in,to
      z,Zone,z,
      a,App,z,b
      b,Data,later,
      later,Later,,`;
    const [zone, app, data, later] = shapes(text);
    expect(zone).toMatchObject({ shape: 'swimlane', look: { fill: '#eeeeee' } });
    expect(app?.parent).toBe(zone?.id);
    // Only one that comes before can hold others
    expect(data?.parent).toBe(later?.parent);
    expect(zone?.parent).toBe(later?.parent);
    expect((zone?.box.x ?? 0) + (zone?.box.width ?? 0)).toBeLessThan(data?.box.x ?? 0);
  });
});

describe('sizes and places', () => {
  test('of a number, of a column, or by the text', () => {
    const all = shapes(`# width: 70
      # height: @high
      name,high
      a,30
      b,
      c,-5`);
    expect(sizes(all)).toEqual([
      [70, 30],
      [70, 40],
      [70, 40],
    ]);
    const [small, wide] = shapes('# padding: 20\nname\na\nA name that takes a lot of room');
    expect(wide?.box.width).toBeGreaterThan(small?.box.width ?? Infinity);
  });
  test('a name below or beside has its room', () => {
    const all = shapes(`# style: verticalLabelPosition=bottom;html=1;
      # layout: circle
      name
      A long name below
      B`);
    expect(sizes(all)).toEqual([
      [50, 50],
      [50, 50],
    ]);
    const [beside] = shapes('# style: labelPosition=right;\nname\nabc');
    expect(beside?.box.x).toBeGreaterThan(0);
  });
  test('by columns, and the other layouts', () => {
    const by = (layout: string) => `# layout: ${layout}
      # left: x
      # top: y
      # connect: {"from":"to","to":"name"}
      name,x,y,to
      a,300,20,b
      b,10,no,c
      c,10,500,a`;
    expect(shapes(by('none')).map(({ box }) => [box.x, box.y])).toEqual([
      [300, 20],
      [10, 0],
      [10, 500],
    ]);
    for (const layout of ['circle', 'organic', 'elkOrganic', 'verticaltree', 'horizontaltree']) {
      const boxes = shapes(by(layout)).map(({ box }) => box);
      expect(Math.min(...boxes.map(({ x }) => x))).toBe(0);
      expect(new Set(boxes.map(({ x, y }) => `${String(x)} ${String(y)}`)).size).toBe(3);
    }
    expect(lines(by('circle'))[0]?.route).toBe('straight');
    expect(lines(by('auto'))[0]?.route).toBe('around');
    const down = (space: number): number =>
      shapes(`# levelspacing: ${String(space)}\n${by('auto')}`)[1]?.box.y ?? 0;
    expect(down(200) - down(100)).toBe(100);
  });
});

test('says the line that cannot be read', () => {
  expect(failing('# label: %a%\n# connect: {"from"\na,b\n1,2').line).toBe(2);
  expect(failing('# connect: {"from":"a"}\na,b\n1,2').line).toBe(1);
  expect(failing('# styles: ["a"]\na,b\n1,2').line).toBe(1);
  expect(failing('# label: %a%\na,b').line).toBeUndefined();
  expect(failing('# label: %a%').line).toBeUndefined();
  expect(failing('Dear all, hello').line).toBeUndefined();
  expect(failing('Dear all,\nhow are you?').line).toBeUndefined();
});

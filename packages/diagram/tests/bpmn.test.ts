/** The shapes of BPMN: what files say of them, what is drawn, and the panel that changes them. */
import { afterEach, describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../../tests/dom';
import { all } from '../../../tests/stage';
import { drawSvg } from '../src/draw/svg';
import { BPMN_SHAPES } from '../src/editor/bpmnShapes';
import { readDrawio } from '../src/file/read';
import { writeDrawio } from '../src/file/write';
import type { Diagram, Shape } from '../src/model';
import { WORD_PARAMS } from '../src/shapes/bpmnWords';
import { clear, click, open, press, shape, thing, thingsOf } from './editorStage';
import { BOX, cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);

const EVENT = 'shape=mxgraph.bpmn.event;perimeter=ellipsePerimeter;';
const TASK = 'shape=mxgraph.bpmn.task2;';
const GATEWAY = 'shape=mxgraph.bpmn.gateway2;perimeter=rhombusPerimeter;';
const read = (style: string): Promise<Diagram> =>
  readDrawio(fileOf(cells(vertex('a', '', `html=1;${style}`, BOX))));
const svgOf = async (style: string): Promise<string> => drawSvg(await read(style));
const pathsIn = (svg: string): string[] => svg.match(/<(?:path|ellipse)[^>]*>/gu) ?? [];
function one(diagram: Diagram): Shape {
  const [found] = thingsOf(diagram);
  if (found?.kind !== 'shape') throw new Error('no shape');
  return found;
}
const withThings = (diagram: Diagram, things: Shape[]): Diagram => ({
  ...diagram,
  pages: diagram.pages.map((page) => Object.assign(page, { things })),
});
const rowOf = (label: string): Element | undefined =>
  all('aside label').find((each) => each.textContent.startsWith(label));
async function pick(label: string, value: string): Promise<void> {
  const field = rowOf(label)?.querySelector('select');
  if (!(field instanceof HTMLSelectElement)) throw new TypeError(`no choice ${label}`);
  field.value = value;
  field.dispatchEvent(new Event('change', { bubbles: true }));
  await flush();
}
async function check(label: string): Promise<void> {
  const field = rowOf(label)?.querySelector('input');
  if (!(field instanceof HTMLInputElement)) throw new TypeError(`no box ${label}`);
  field.click();
  await flush();
}

describe('in a file', () => {
  test.each([
    ['mxgraph.bpmn.shape;perimeter=ellipsePerimeter;', 'bpmnEvent'],
    ['mxgraph.bpmn.shape;perimeter=rhombusPerimeter;', 'bpmnGateway'],
    ['mxgraph.bpmn.task;', 'bpmnTask'],
    ['mxgraph.bpmn.data;', 'bpmnData'],
    ['mxgraph.bpmn.conversation;', 'bpmnConversation'],
  ])('%s is read as %s', async (style, form) => {
    expect(one(await read(`shape=${style}`)).shape).toBe(form);
  });
  test('the words are kept as they were written, also one that is not known', async () => {
    const style = `${EVENT}outline=boundNonint;symbol=signal;gwType=later;`;
    const diagram = await read(style);
    expect(one(diagram).params).toEqual({
      outline: WORD_PARAMS.outline.indexOf('boundNonint'),
      symbol: WORD_PARAMS.symbol.indexOf('signal'),
    });
    expect(writeDrawio(diagram)).toContain(style);
  });
  test('the same words on another shape are left alone', async () => {
    expect(one(await read('rounded=0;outline=end;symbol=message;')).params).toEqual({});
  });
});

describe('what is drawn', () => {
  test.each(WORD_PARAMS.symbol.filter((name) => name !== 'none' && name !== 'general'))(
    'an event with the sign %s has more than its circle',
    async (symbol) => {
      const bare = pathsIn(await svgOf(`${EVENT}outline=standard;symbol=general;`)).length;
      const signs = pathsIn(await svgOf(`${EVENT}outline=standard;symbol=${symbol};`)).length;
      if (symbol.endsWith('Gw')) expect(signs).toBe(bare);
      else expect(signs).toBeGreaterThan(bare);
    },
  );
  test('an end is heavy, an edge that does not interrupt is dashed, a middle has two rings', async () => {
    const [start, end, breaks, middle] = await Promise.all(
      ['standard', 'end', 'eventNonint', 'catching'].map((outline) =>
        svgOf(`${EVENT}outline=${outline};symbol=general;`),
      ),
    );
    expect(start).toContain('stroke-width="1"');
    expect(end).toContain('stroke-width="3"');
    expect(breaks).toContain('stroke-dasharray');
    expect(start).not.toContain('stroke-dasharray');
    expect(pathsIn(middle ?? '').length).toBe(pathsIn(start ?? '').length + 1);
  });
  test('a thrown message is filled, a caught one is not', async () => {
    const thrown = await svgOf(`${EVENT}outline=throwing;symbol=message;`);
    const caught = await svgOf(`${EVENT}outline=catching;symbol=message;`);
    expect(thrown).toMatch(/fill="#000000"/u);
    expect(caught).not.toMatch(/fill="#000000"/u);
  });
  test('a task has its sign, its edge and its marks', async () => {
    const plain = pathsIn(await svgOf(TASK)).length;
    const added = async (more: string): Promise<number> =>
      pathsIn(await svgOf(`${TASK}${more}`)).length - plain;
    expect(await added('taskMarker=service;')).toBeGreaterThan(0);
    expect(await added('bpmnShapeType=transaction;')).toBe(1);
    expect(await added('isLoopSub=1;isAdHoc=1;')).toBeGreaterThan(1);
    expect(await svgOf(`${TASK}bpmnShapeType=call;`)).toContain('stroke-width="4"');
    expect(await svgOf(`${TASK}bpmnShapeType=subprocess;`)).toContain('stroke-dasharray');
  });
  test('a gateway of an older file has the same sign', async () => {
    const old = 'shape=mxgraph.bpmn.shape;perimeter=rhombusPerimeter;outline=none;';
    expect(pathsIn(await svgOf(`${old}symbol=exclusiveGw;`))).toEqual(
      pathsIn(await svgOf(`${GATEWAY}outline=none;symbol=none;gwType=exclusive;`)),
    );
  });
  test('each shape of the list looks different from the others', async () => {
    const diagram = await read('');
    const shapeOf = one(diagram);
    const seen = Object.values(BPMN_SHAPES).map(({ form, params }) => {
      const things = [{ ...shapeOf, shape: form, params }];
      return drawSvg(withThings(diagram, things));
    });
    expect(new Set(seen).size).toBe(seen.length);
  });
});

describe('in the panel', () => {
  test('an event gets another place and sign, and one press takes each back', async () => {
    const editor = await open({ defaultDiagram: await read(`${EVENT}outline=standard;`) });
    await press(thing('a'), 20, 20);
    await pick('Event', 'end');
    await pick('Sign', 'terminate');
    expect(writeDrawio(editor.now())).toMatch(/outline=end;.*symbol=terminate;/u);
    await click('Undo');
    expect(writeDrawio(editor.now())).not.toContain('symbol=terminate');
  });
  test('a task gets a kind, an edge and marks', async () => {
    const editor = await open({ defaultDiagram: await read(TASK) });
    await press(thing('a'), 20, 20);
    await pick('Task', 'script');
    await pick('Edge', 'transaction');
    await check('Repeats');
    const file = writeDrawio(editor.now());
    expect(file).toContain('taskMarker=script;');
    expect(file).toContain('bpmnShapeType=transaction;');
    expect(file).toContain('isLoopStandard=1;');
  });
  test.each(['parallel', 'inclusive', 'event', 'complex', 'exclusive'])(
    'a gateway becomes %s, and the panel knows it as that',
    async (kind) => {
      const editor = await open({
        defaultDiagram: await read(
          `${GATEWAY}gwType=${kind === 'parallel' ? 'complex' : 'parallel'};`,
        ),
      });
      await press(thing('a'), 20, 20);
      await pick('Gateway', kind);
      const again = await readDrawio(writeDrawio(editor.now()));
      clear();
      await open({ defaultDiagram: again });
      await press(thing('a'), 20, 20);
      expect(rowOf('Gateway')?.querySelector('select')?.value).toBe(kind);
    },
  );
  test('data come in or go out, one or several; a conversation can have steps', async () => {
    const editor = await open({ defaultDiagram: await read('shape=mxgraph.bpmn.data2;') });
    await press(thing('a'), 20, 20);
    await pick('Data', 'output');
    await check('Several');
    expect(writeDrawio(editor.now())).toMatch(/bpmnTransferType=output;.*isCollection=1;/u);
    clear();
    const talk = await open({ defaultDiagram: await read('shape=mxgraph.bpmn.conversation2;') });
    await press(thing('a'), 20, 20);
    await check('Has steps inside');
    expect(shape(talk.now(), 'a').params['isLoopSub']).toBe(1);
  });
  test('any other shape has no such part', async () => {
    await open({ defaultDiagram: await read('') });
    await press(thing('a'), 20, 20);
    expect(all('aside section[aria-label="BPMN"]')).toHaveLength(0);
  });
});

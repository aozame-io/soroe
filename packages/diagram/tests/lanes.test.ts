/** Lanes as they are read from a file, and as they are drawn. */
import { afterEach, describe, expect, test } from 'bun:test';

import { setupDom } from '../../../tests/dom';
import { readDrawio } from '../src/file/read';
import { clear, open, shape, thing } from './editorStage';
import { cells, fileOf, vertex } from './samples';

setupDom();
afterEach(clear);
const LANE = 'x="200" y="100" width="300" height="200"';

describe('the file', () => {
  const read = async (style: string): Promise<boolean> =>
    shape(await readDrawio(fileOf(cells(vertex('v', '', style, LANE)))), 'v').container;
  test('which shapes hold others', async () => {
    expect(await read('rounded=1;')).toBe(false);
    expect(await read('rounded=1;container=1;')).toBe(true);
    expect(await read('swimlane;')).toBe(true);
    expect(await read('swimlane;container=0;')).toBe(false);
    expect(await read('shape=tableRow;container=1;dropTarget=0;')).toBe(false);
    expect(await read('shape=table;container=1;childLayout=tableLayout;')).toBe(false);
  });
});

describe('how a lane is drawn', () => {
  const paths = (): (string | null)[] =>
    Array.from(thing('lane').querySelectorAll('path'), (el) => el.getAttribute('d'));
  const laneOf = async (style: string): Promise<void> => {
    await open({ diagram: await readDrawio(fileOf(cells(vertex('lane', '', style, LANE)))) });
  };
  test('only the title is filled, and a press below it goes through', async () => {
    await laneOf('swimlane;startSize=30;fillColor=#ff0000;');
    const [title, edge] = thing('lane').querySelectorAll('path');
    expect([title?.getAttribute('d'), title?.getAttribute('fill')]).toEqual([
      'M0 30L0 0L300 0L300 30Z',
      '#ff0000',
    ]);
    expect([edge?.getAttribute('fill'), edge?.getAttribute('pointer-events')]).toEqual([
      'none',
      'stroke',
    ]);
  });
  test('a color below the title lies under everything', async () => {
    await laneOf('swimlane;startSize=30;swimlaneFillColor=#00ff00;');
    expect(thing('lane').querySelector('path')?.getAttribute('fill')).toBe('#00ff00');
  });
  test('round corners are only at the edge of the lane, on top and on the side', async () => {
    await laneOf('swimlane;startSize=30;rounded=1;');
    expect(paths()[0]).toStartWith('M0 30L0 13.5C');
    expect(paths()[0]).toEndWith('L300 30Z');
    clear();
    await laneOf('swimlane;startSize=30;rounded=1;horizontal=0;');
    expect(paths()[0]).toStartWith('M30 0L13.5 0C');
    expect(paths()[0]).toEndWith('L30 200Z');
  });
});

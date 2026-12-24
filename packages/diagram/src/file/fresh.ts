/**
 * New things. They are read from the cell that draw.io itself would make for them, so that one drawn here
 * and one drawn there look the same, in both programs.
 */
import type { Box } from '../canvas/geometry';
import { newId, type End, type Kept, type Line, type Shape, type Thing } from '../model';
import { LINE_STYLE, styleOfNew } from './names';
import { readCell } from './readCell';
import { el } from './xml';

/** The cell a new thing begins as: writing changes it as it changes one from a file. */
export function blank(
  thing: Pick<Thing, 'kind'> & { shape?: string; placed?: Shape['placed'] },
): Kept {
  if (thing.kind === 'layer') return { cell: el('mxCell', {}), around: undefined };
  const isShape = thing.kind === 'shape';
  const geometry = el('mxGeometry', {
    ...(isShape && thing.placed === undefined ? {} : { relative: '1' }),
    as: 'geometry',
  });
  const attrs = isShape
    ? { style: styleOfNew(thing.shape ?? 'rectangle'), vertex: '1' }
    : { style: LINE_STYLE, edge: '1' };
  return { cell: el('mxCell', attrs, [geometry]), around: undefined };
}

export function newShape(shape: string, parent: string, box: Box): Shape {
  const thing = readCell(blank({ kind: 'shape', shape }));
  if (thing.kind !== 'shape') throw new TypeError('not a shape');
  return { ...thing, id: newId(), parent, shape, box, kept: undefined };
}

export function newLine(parent: string, from: End, to: End): Line {
  const thing = readCell(blank({ kind: 'line' }));
  if (thing.kind !== 'line') throw new TypeError('not a line');
  return { ...thing, id: newId(), parent, from, to, kept: undefined };
}

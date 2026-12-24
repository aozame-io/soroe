/** Shapes of the list that are made of several things. */
import type { Box } from '../canvas/geometry';
import { newShape } from '../file/fresh';
import { richOf, type Shape, type Thing } from '../model';
import type { Stamp } from './commands';

export const UML_CLASS = 'umlClass';

const [WIDE, ROW, GAP] = [160, 26, 8];

const box = (y: number, height: number): Box => ({ x: 0, y, width: WIDE, height });
function umlClass(title: string): Thing[] {
  const lane = newShape('swimlane', '', box(0, 3 * ROW + GAP));
  const row = (y: number, text: string): Shape => {
    const shape = newShape('text', lane.id, box(y, ROW));
    return {
      ...shape,
      text: richOf(text),
      textLook: {
        ...shape.textLook,
        align: 'left',
        valign: 'top',
        inset: { ...shape.textLook.inset, left: 6 },
      },
    };
  };
  const rule = newShape('line', lane.id, box(2 * ROW, GAP));
  return [
    { ...lane, text: richOf(title), params: { ...lane.params, startSize: ROW } },
    row(ROW, '+ field: type'),
    { ...rule, look: { ...rule.look, strokeWidth: 1 } },
    row(2 * ROW + GAP, '+ method(): type'),
  ];
}

/** What a shape of the list puts on the page: itself, or the things it is made of. */
export const stampOf = (shape: string, name: string): Stamp =>
  shape === UML_CLASS ? umlClass(name) : shape;

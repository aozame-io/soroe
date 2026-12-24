/** What the style of a cell says of a hand-drawn look and of what moves along a line, and the other way around. */
import { SKETCH_FILLS, type Flow, type Sketch } from '../model';
import { flag, numberOf, oneOf, type Find } from './find';

/** A number that is left out or below 0 stands for the usual one. */
function above(value: string | undefined): number | undefined {
  const number = numberOf(value, -1);
  return number > 0 ? number : undefined;
}
const maybe = (value: number | undefined): string | undefined =>
  value === undefined ? undefined : String(value);

export function sketchOf(find: Find): Sketch | undefined {
  if (!flag(find('sketch'))) return undefined;
  const angle = numberOf(find('hachureAngle'), Number.NaN);
  const jiggle = numberOf(find('jiggle'), -1);
  return {
    fill: oneOf(find('fillStyle'), SKETCH_FILLS, 'hachure'),
    gap: above(find('hachureGap')),
    angle: Number.isNaN(angle) ? undefined : angle,
    weight: above(find('fillWeight')),
    jiggle: jiggle < 0 ? undefined : jiggle,
  };
}
export const sketchIn = (sketch: Sketch | undefined): Record<string, string | undefined> =>
  sketch === undefined
    ? { sketch: '0' }
    : {
        sketch: '1',
        fillStyle: sketch.fill,
        hachureGap: maybe(sketch.gap),
        hachureAngle: maybe(sketch.angle),
        fillWeight: maybe(sketch.weight),
        jiggle: maybe(sketch.jiggle),
      };

export function flowOf(find: Find): Flow | undefined {
  if (!flag(find('flowAnimation'))) return undefined;
  const as = oneOf(find('flowAnimationType'), ['dash', 'dot', 'ring'], 'dash');
  return {
    as,
    reverse: find('flowAnimationDirection')?.endsWith('reverse') ?? false,
    time: above(find('flowAnimationDuration')),
    count: above(find('flowAnimationCount')),
    size: above(find('flowAnimationSize')),
  };
}
export const flowIn = (flow: Flow | undefined): Record<string, string | undefined> =>
  flow === undefined
    ? { flowAnimation: '0' }
    : {
        flowAnimation: '1',
        flowAnimationType: flow.as,
        flowAnimationDirection: flow.reverse ? 'reverse' : 'normal',
        flowAnimationDuration: maybe(flow.time),
        flowAnimationCount: maybe(flow.count),
        flowAnimationSize: maybe(flow.size),
      };

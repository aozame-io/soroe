/** The box around a drawing with its texts, which may be wider than the shapes and reach beyond the lines. */
import { add, boxAround, type Box } from '../canvas/geometry';
import { besideLine } from '../lines/route';
import { asRuled, type Placed } from '../shapes/place';
import { boundsOfAll, type Laid, type Scene } from './scene';
import { broken, heightOf, type Measure } from './text';
import { textAround } from './textMarks';

function lineTextBox(laid: Laid, measure: Measure): Box | undefined {
  const { points, said } = laid;
  const line = laid.ruled ?? laid.line;
  const text = said?.text ?? line.text;
  if (text.length === 0) return undefined;
  const lines = broken(text, line.textLook, measure);
  const width = Math.max(0, ...lines.map((one) => one.width));
  const height = heightOf(lines);
  const at = add(besideLine(points, line.textAt), line.textBy);
  const shift = { left: 1, center: 0, right: -1 }[line.textLook.align];
  return { x: at.x + ((shift - 1) * width) / 2, y: at.y - height / 2, width, height };
}
function shapeTextBox(placed: Placed, measure: Measure): Box | undefined {
  const { shape, box, rotation, said } = asRuled(placed);
  // One that is turned mostly stays within the box of its shape
  const text = said?.text ?? shape.text;
  if (text.length === 0 || rotation !== 0 || shape.textLook.sideways) return undefined;
  return textAround(text, shape.textLook, box, measure);
}

export function boundsWithTexts(scene: Scene, measure: Measure): Box | undefined {
  const texts = [
    ...[...scene.lines.values()].map((line) => lineTextBox(line, measure)),
    ...[...scene.placed.values()].map((placed) => shapeTextBox(placed, measure)),
  ];
  const boxes = [boundsOfAll(scene), ...texts].flatMap((box) => box ?? []);
  return boxAround(boxes.flatMap((box) => [box, { x: box.x + box.width, y: box.y + box.height }]));
}

/** A drawing that says what the colors of the rules mean. The rules themselves leave it as it is. */
import { broken, type Measure } from '../draw/text';
import { newShape } from '../file/fresh';
import { richOf, type Shape, type Thing } from '../model';
import { MOST_RULES, type Rule } from '../rule';
import { colorAlong, styled } from '../shapes/ruling';
import type { DiagramWords } from '../words';

const SIGNS: Readonly<Partial<Record<Rule['op'], string>>> = {
  '=': '=',
  '!=': '≠',
  '<': '<',
  '<=': '≤',
  '>': '>',
  '>=': '≥',
};
/** What a rule is for, in a few words: `status = late`. */
function saidOf(rule: Rule, { ruleSigns }: DiagramWords): string {
  const { property, op } = rule;
  if (op === 'scale') return `${property} ${String(rule.min)} – ${String(rule.max)}`;
  const value = op === 'empty' || op === 'notEmpty' ? '' : ` ${rule.value}`;
  return `${property} ${SIGNS[op] ?? ruleSigns[op]}${value}`;
}

const [ROW, GAP, SWATCH, TITLE] = [24, 8, 40, 30];
/** Those that change the letters: the swatch then has some. */
const OF_TEXT = ['fontColor', 'fontStyle', 'fontSize', 'labelBackgroundColor'];
const plainBox = (parent: string, x: number, y: number, width: number): Shape => ({
  ...newShape('rectangle', parent, { x, y, width, height: ROW }),
  unruled: true,
});

const filled = (box: Shape, fill: string): Shape => ({
  ...box,
  look: { ...box.look, fill, stroke: undefined },
});
const widened = (text: Shape, width: number): Shape => ({ ...text, box: { ...text.box, width } });

function swatches(rule: Rule, parent: string, y: number): Thing[] {
  if (rule.op !== 'scale') {
    const box = plainBox(parent, GAP, y, SWATCH);
    const hasText = OF_TEXT.some((name) => name in rule.style);
    return [styled(hasText ? { ...box, text: richOf('Aa') } : box, Object.entries(rule.style))];
  }
  const { colors } = rule;
  if (colorAlong(colors, 0) === undefined) return [];
  const width = SWATCH / colors.length;
  return colors.map((fill, i) => filled(plainBox(parent, GAP + i * width, y, width), fill));
}

/** The legend of the rules, in a layer. */
export function legendOf(
  rules: readonly Rule[],
  words: DiagramWords,
  { layer, measure }: { layer: string; measure: Measure },
): Thing[] {
  const shown = rules.slice(0, MOST_RULES).filter(({ property }) => property !== '');
  const height = TITLE + GAP + shown.length * (ROW + GAP);
  const lane = newShape('swimlane', layer, { x: 0, y: 0, width: 0, height });
  const texts = shown.map((rule, i): Shape => {
    const box = plainBox(lane.id, SWATCH + 2 * GAP, TITLE + GAP + i * (ROW + GAP), 0);
    return {
      ...box,
      shape: 'text',
      text: richOf(saidOf(rule, words)),
      look: { ...box.look, fill: undefined, stroke: undefined },
      textLook: { ...box.textLook, align: 'left', wraps: false },
    };
  });
  const widths = texts.map(({ text, textLook }) =>
    Math.max(0, ...broken(text, textLook, measure).map((line) => line.width)),
  );
  const wide = Math.max(100, Math.ceil(Math.max(0, ...widths)) + GAP);
  return [
    {
      ...lane,
      text: richOf(words.legend),
      box: { ...lane.box, width: SWATCH + 3 * GAP + wide },
      params: { ...lane.params, startSize: TITLE },
      foldable: false,
      unruled: true,
    },
    ...shown.flatMap((rule, i) => swatches(rule, lane.id, TITLE + GAP + i * (ROW + GAP))),
    ...texts.map((text) => widened(text, wide)),
  ];
}

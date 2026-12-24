/** The shapes of BPMN: events, tasks, gateways, data and conversations, with the signs that their numbers ask for. */
import { COLLECTION, ARROW, eventSign, FOOT, GATEWAYS, TASKS } from './bpmnSigns';
import { wordIn } from './bpmnWords';
import { ink, lengthOf, type Form, type Params, type Part, type Pen } from './form';
import { closed, ellipse, mapped, open, roundedCorners, type Path } from './path';

/** A sign in a square of that size. */
const placed = (sign: readonly Part[], x: number, y: number, size: number): Part[] =>
  sign.map((part) => ({
    ...part,
    path: mapped(part.path, (at) => ({ x: x + at.x * size, y: y + at.y * size })),
  }));
const inMiddle = (sign: readonly Part[], w: number, h: number, part: number): Part[] => {
  const size = Math.min(w, h) * part;
  return placed(sign, (w - size) / 2, (h - size) / 2, size);
};

const DASHED: Pen = { dash: [3, 2] };
const BREAKS_OFF = new Set(['eventNonint', 'boundNonint']);
const RINGS = new Set(['catching', 'boundInt', 'boundNonint', 'throwing']);
/** How the edge of an event is drawn: heavy at the end, and in dashes where what it stands on goes on. */
function penOf(params: Params): Pen | undefined {
  const outline = wordIn(params, 'outline') ?? '';
  if (outline === 'end') return { wide: 3 };
  return BREAKS_OFF.has(outline) ? DASHED : undefined;
}
const ring = (w: number, h: number, by: number): Path => ellipse(by, by, w - 2 * by, h - 2 * by);

/** What lies in the circle of an event. */
function inEvent(w: number, h: number, params: Params): Part[] {
  const outline = wordIn(params, 'outline') ?? 'standard';
  const symbol = wordIn(params, 'symbol') ?? 'none';
  const isSolid = outline === 'throwing' || outline === 'end';
  const second: Part[] = RINGS.has(outline)
    ? [{ ...ink(ring(w, h, Math.min(w, h) * 0.07)), pen: penOf(params) }]
    : [];
  if (symbol === 'terminate')
    return [
      ...second,
      { path: ring(w, h, Math.min(w, h) * 0.2), as: isSolid ? ('solid' as const) : 'ink' },
    ];
  return [
    ...second,
    ...inMiddle(eventSign(symbol, isSolid), w, h, symbol === 'timer' ? 0.7 : 0.56),
  ];
}

/** Words of older files, which say it as the symbol of an event. */
const SAID: Readonly<Record<string, string>> = {
  exclusiveGw: 'exclusive',
  parallelGw: 'parallel',
  complexGw: 'complex',
};

const MARKER = 16;
function atFoot(w: number, h: number, params: Params): Part[] {
  const size = Math.min(12, w / 8, h / 3);
  const asked = FOOT.filter(([name]) => params[name] === 1);
  const left = (w - asked.length * size - (asked.length - 1) * 4) / 2;
  return asked.flatMap(([, sign], i) => placed(sign, left + i * (size + 4), h - size - 3, size));
}
const isRound = (params: Params): boolean => wordIn(params, 'rectStyle') === 'rounded';
const cornersOf = (w: number, h: number, by: number) => [
  { x: by, y: by },
  { x: w - by, y: by },
  { x: w - by, y: h - by },
  { x: by, y: h - by },
];
function task(w: number, h: number, params: Params, by = 0): Path {
  const radius = lengthOf(params, 'size', 10, Math.min(w, h) / 2) - by;
  return isRound(params) && radius > 0
    ? roundedCorners(cornersOf(w, h, by), radius)
    : closed(...cornersOf(w, h, by).map(({ x, y }) => [x, y] as const));
}

export const BPMN_FORMS = {
  bpmnEvent: { outline: (w, h) => ellipse(0, 0, w, h), on: inEvent, pen: penOf },
  bpmnTask: {
    outline: (w, h, params) => task(w, h, params),
    on(w, h, params) {
      const size = Math.min(params['markerSize'] ?? MARKER, w / 3, h / 2);
      const marker = TASKS[wordIn(params, 'taskMarker') ?? ''] ?? [];
      return [
        ...(wordIn(params, 'bpmnShapeType') === 'transaction' ? [ink(task(w, h, params, 3))] : []),
        ...placed(marker, 5, 4, size),
        ...atFoot(w, h, params),
      ];
    },
    pen(params) {
      const type = wordIn(params, 'bpmnShapeType');
      if (type === 'call') return { wide: 4 };
      return type === 'subprocess' ? DASHED : undefined;
    },
  },
  bpmnGateway: {
    outline: (w, h) => closed([w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]),
    on(w, h, params) {
      const symbol = wordIn(params, 'symbol') ?? 'none';
      const type = SAID[symbol] ?? wordIn(params, 'gwType') ?? 'none';
      const sign = GATEWAYS[type];
      if (sign !== undefined) return inMiddle(sign, w, h, 0.5);
      if ((wordIn(params, 'outline') ?? 'none') === 'none') return [];
      const [wide, high] = [w * 0.56, h * 0.56];
      const move = (part: Part): Part => ({
        ...part,
        path: mapped(part.path, ({ x, y }) => ({ x: x + (w - wide) / 2, y: y + (h - high) / 2 })),
      });
      const edge: Part = { ...ink(ellipse(0, 0, wide, high)), pen: penOf(params) };
      return [edge, ...inEvent(wide, high, params)].map(move);
    },
  },
  bpmnData: {
    outline(w, h, params) {
      const fold = lengthOf(params, 'size', 15, Math.min(w, h));
      return closed([0, 0], [w - fold, 0], [w, fold], [w, h], [0, h]);
    },
    on(w, h, params) {
      const fold = lengthOf(params, 'size', 15, Math.min(w, h));
      const transfer = wordIn(params, 'bpmnTransferType') ?? 'none';
      const [size, foot] = [Math.min(14, w / 3), Math.min(12, h / 4)];
      const arrow: Part = { path: ARROW, as: transfer === 'output' ? 'solid' : 'paper' };
      return [
        ink(open([w - fold, 0], [w - fold, fold], [w, fold])),
        ...(transfer === 'none' ? [] : placed([arrow], 3, 3, size)),
        ...(params['isCollection'] === 1
          ? placed(COLLECTION, (w - foot) / 2, h - foot - 2, foot)
          : []),
      ];
    },
  },
  bpmnConversation: {
    outline(w, h, params) {
      const side = lengthOf(params, 'size', 15, w / 2);
      return closed([side, 0], [w - side, 0], [w, h / 2], [w - side, h], [side, h], [0, h / 2]);
    },
    on: atFoot,
    pen: (params) => (wordIn(params, 'bpmnConversationType') === 'call' ? { wide: 4 } : undefined),
  },
} as const satisfies Record<string, Form>;

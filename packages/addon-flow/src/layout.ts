/** Places the boxes from left to right and leads the arrows around them (dagre). */
import {
  type EdgeLabel,
  Graph,
  type GraphLabel,
  layout as dagreLayout,
  type NodeLabel,
} from '@dagrejs/dagre';

import type { Flow, Screen, ScreenSize } from './flow';

/** Height of a box's name, above the screen. */
const HEAD = 32;
const MAX_WIDTH = 320;
const MARGIN = 8;
export const DIAMOND: ScreenSize = { width: 176, height: 96 };

type Point = { x: number; y: number };
/** `x`, `y`: the top left corner. */
export type Box = Point & ScreenSize;
type Line = { path: string; label: Point };
export type Drawing = ScreenSize & { boxes: Map<string, Box>; lines: Map<string, Line> };

/** Screens are drawn at half their size, wide ones smaller. */
export const scaleOf = ({ width }: ScreenSize): number => Math.min(0.5, MAX_WIDTH / width);

function boxSize(screen: Screen): ScreenSize {
  if (screen.decision) return DIAMOND;
  const scale = scaleOf(screen.size);
  return { width: screen.size.width * scale, height: screen.size.height * scale + HEAD };
}

/** About what the text takes at 13px: Chinese and Japanese letters are as wide as they are high. */
function textWidth(text: string): number {
  const wide = text.match(/[\u2E80-\uFFEF]/gu)?.length ?? 0;
  return wide * 13 + (text.length - wide) * 7.5;
}

/** Where a line to `to` leaves the diamond around `center`. */
function diamondEdge(center: Point, to: Point): Point {
  const [dx, dy] = [to.x - center.x, to.y - center.y];
  const t =
    1 / (Math.abs(dx) / (DIAMOND.width / 2) + Math.abs(dy) / (DIAMOND.height / 2) || Infinity);
  return { x: center.x + dx * t, y: center.y + dy * t };
}

const at = ({ x, y }: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** A line through the points with its corners rounded. */
function smooth(points: Point[]): string {
  const [first, ...rest] = points;
  const last = rest.at(-1);
  if (first === undefined || last === undefined) return '';
  const corners = rest.slice(0, -1).map((p, i) => {
    const next = rest[i + 1] ?? last;
    return `Q${at(p)} ${at(i === rest.length - 2 ? next : middle(p, next))}`;
  });
  return `M${at(first)}${corners.join('')}L${at(last)}`;
}

export function layoutFlow(flow: Flow): Drawing {
  const graph = new Graph<GraphLabel, NodeLabel, EdgeLabel>({ multigraph: true });
  graph.setGraph({ rankdir: 'LR', ranksep: 48, nodesep: 48, marginx: MARGIN, marginy: MARGIN });
  graph.setDefaultEdgeLabel(() => ({}));
  flow.screens.forEach((s) => {
    graph.setNode(s.id, { ...boxSize(s) });
  });
  flow.moves.forEach((m) => {
    const width = m.label === '' ? 0 : textWidth(m.label) + 24;
    graph.setEdge(m.source, m.target, { width, height: 28, labelpos: 'c' }, m.id);
  });
  dagreLayout(graph);

  const decisions = new Set(flow.screens.filter((s) => s.decision).map((s) => s.id));
  const centerOf = (id: string): Point => {
    const { x = 0, y = 0 } = graph.node(id);
    return { x, y };
  };
  const boxes = new Map(
    flow.screens.map((s): [string, Box] => {
      const { x, y } = centerOf(s.id);
      const size = boxSize(s);
      return [s.id, { ...size, x: x - size.width / 2, y: y - size.height / 2 }];
    }),
  );
  const lines = new Map(
    flow.moves.map((m): [string, Line] => {
      const { points = [], x = 0, y = 0 } = graph.edge(m.source, m.target, m.id);
      const [second, beforeLast] = [points[1], points.at(-2)];
      const drawn = [...points];
      if (decisions.has(m.source) && second !== undefined)
        drawn[0] = diamondEdge(centerOf(m.source), second);
      if (decisions.has(m.target) && beforeLast !== undefined)
        drawn[drawn.length - 1] = diamondEdge(centerOf(m.target), beforeLast);
      return [m.id, { path: smooth(drawn), label: { x, y } }];
    }),
  );
  const { width = 0, height = 0 } = graph.graph();
  return { width, height, boxes, lines };
}

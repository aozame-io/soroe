/** @soroe/addon-flow: reading `*.flow.json`, what a scenario passes, and where the boxes go. */
import { describe, expect, test } from 'bun:test';

import type { FlowFile } from '@soroe/addon-flow';

import { onPath, readFlow } from '../../../packages/addon-flow/src/flow';
import { layoutFlow } from '../../../packages/addon-flow/src/layout';

const node = (id: string, data: object = {}): object => ({ id, data: { label: id, ...data } });
const edge = (source: string, target: string, more: object = {}): object => ({
  id: `${source}-${target}`,
  source,
  target,
  ...more,
});

describe('readFlow', () => {
  test('reads a Story Flow file, and leaves what only that addon draws alone', () => {
    const flow = readFlow({
      $schema: 'https://zigbang.github.io/storybook-addon-story-flow/flow.schema.json',
      epic: 'ORDER',
      status: { label: 'Confirmed', tone: 'positive' },
      scenarios: [{ id: 'buy', label: 'Buy' }],
      nodes: [
        node('shop', {
          coverage: 'existing',
          tags: ['REQ-1'],
          stories: [{ id: 'pages-shop--default', label: 'Usual', render: 'inline' }],
          scenarios: ['buy'],
        }),
        node('ok', { kind: 'decision' }),
        node('later', { noStoryReason: 'Next version' }),
      ],
      edges: [edge('shop', 'ok', { label: 'Pay', data: { scenarios: ['buy'], render: 'bi' } })],
    });
    expect(flow.title).toBe('ORDER/UX Flow');
    expect(flow.scenarios).toEqual([{ id: 'buy', label: 'Buy' }]);
    expect<unknown[]>(flow.screens).toEqual([
      {
        id: 'shop',
        label: 'shop',
        decision: false,
        stories: [{ id: 'pages-shop--default', label: 'Usual' }],
        noStoryReason: undefined,
        scenarios: ['buy'],
        size: { width: 390, height: 720 },
      },
      expect.objectContaining({ id: 'ok', decision: true, stories: [] }),
      expect.objectContaining({ id: 'later', decision: false, noStoryReason: 'Next version' }),
    ]);
    expect(flow.moves).toEqual([
      { id: 'shop-ok', source: 'shop', target: 'ok', label: 'Pay', scenarios: ['buy'] },
    ]);
  });

  test('the title: its own, else the epic and the variant', () => {
    const rest = { nodes: [], edges: [] };
    expect(readFlow({ ...rest, epic: 'A', variant: 'Tabs' }).title).toBe('A/UX Flow/Tabs');
    expect(readFlow({ ...rest, epic: 'A', title: 'Pages/Flow' }).title).toBe('Pages/Flow');
  });

  test('x-screen sizes every screen, or one of them', () => {
    const desktop = { width: 1280, height: 800 };
    const tablet = { width: 820, height: 1180 };
    const file: FlowFile = {
      epic: 'A',
      'x-screen': desktop,
      nodes: [
        { id: 'a', data: { label: 'A' } },
        { id: 'b', data: { label: 'B', 'x-screen': tablet } },
      ],
      edges: [],
    };
    const { screens } = readFlow(file);
    expect(screens.map((s) => s.size)).toEqual([desktop, tablet]);
  });

  const file = (more: object): object => ({ epic: 'A', nodes: [node('a')], edges: [], ...more });
  test.each([
    [[], 'The file must hold an object'],
    [{ nodes: [] }, 'The file needs "epic"'],
    [
      file({ nodes: [node('a', { label: 'x'.repeat(501) })] }),
      'Node "a": "label" has 501 characters, and may have 500',
    ],
    [file({ scenarios: [{}] }), 'A scenario needs "id", a text'],
    [file({ nodes: 'a' }), '"nodes" must be a list of objects'],
    [file({ nodes: [{ data: { label: 'x' } }] }), 'nodes[0] needs "id"'],
    [file({ nodes: [{ id: 'a' }] }), 'Node "a": "data" needs "label"'],
    [file({ nodes: [node('a'), node('a')] }), 'Two nodes have the id "a"'],
    [file({ nodes: [node('a', { stories: [{}] })] }), 'Node "a": a story needs "id"'],
    [file({ nodes: [node('a', { 'x-screen': { width: 0, height: 1 } })] }), 'Node "a": "x-screen"'],
    [file({ 'x-screen': 'phone' }), 'The file: "x-screen"'],
    [file({ edges: [edge('a', 'b')] }), 'Edge "a-b": its target "b" is not the id of a node'],
    [file({ edges: [edge('a', 'a'), edge('a', 'a')] }), 'Two edges have the id "a-a"'],
  ])('says what is wrong: %j', (content, message) => {
    expect(() => readFlow(content)).toThrow(message);
  });
});

test('a scenario passes its screens, its own moves and the unmarked ones between its screens', () => {
  const flow = readFlow({
    epic: 'A',
    nodes: [
      node('a', { scenarios: ['x'] }),
      node('b', { scenarios: ['x', 'y'] }),
      node('c', { scenarios: ['y'] }),
    ],
    edges: [edge('a', 'b'), edge('b', 'c'), edge('b', 'a', { data: { scenarios: ['y'] } })],
  });
  expect(onPath(flow, 'x')).toEqual({ screens: new Set(['a', 'b']), moves: new Set(['a-b']) });
  expect(onPath(flow, 'y')).toEqual({
    screens: new Set(['b', 'c']),
    moves: new Set(['b-c', 'b-a']),
  });
});

describe('layoutFlow', () => {
  const flow = readFlow({
    epic: 'A',
    nodes: [
      node('a'),
      node('if', { kind: 'decision' }),
      node('b'),
      node('c', { 'x-screen': { width: 1280, height: 800 } }),
    ],
    edges: [
      edge('a', 'if', { label: 'Go' }),
      edge('if', 'b'),
      edge('if', 'c'),
      edge('b', 'if', { label: 'もう一度' }),
      edge('a', 'a'),
    ],
  });
  const { boxes, lines, width, height } = layoutFlow(flow);
  const box = (id: string) => boxes.get(id) ?? { x: 0, y: 0, width: 0, height: 0 };

  test('screens go from left to right, inside the drawing, without overlap', () => {
    expect(box('a').x + box('a').width).toBeLessThan(box('if').x);
    expect(box('if').x + box('if').width).toBeLessThan(box('b').x);
    const all = [...boxes.values()];
    all.forEach((b) => {
      expect(Math.min(b.x, b.y)).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
      expect(b.y + b.height).toBeLessThanOrEqual(height);
      all.forEach((o) => {
        if (o !== b)
          expect(
            b.x + b.width <= o.x ||
              o.x + o.width <= b.x ||
              b.y + b.height <= o.y ||
              o.y + o.height <= b.y,
          ).toBe(true);
      });
    });
  });

  test('a phone is drawn at half its size, a wide screen 320px wide, both under their name', () => {
    expect(box('a')).toMatchObject({ width: 195, height: 360 + 32 });
    expect(box('c')).toMatchObject({ width: 320, height: 200 + 32 });
  });

  test('every move has a line, which ends on the edge of a diamond', () => {
    expect([...lines.keys()]).toEqual(['a-if', 'if-b', 'if-c', 'b-if', 'a-a']);
    lines.forEach(({ path }) => {
      expect(path).toMatch(/^M[\d.]+ [\d.]+(?:Q|L)[^N]+$/u);
    });
    const end = /L(?<x>[\d.]+) (?<y>[\d.]+)$/u.exec(lines.get('a-if')?.path ?? '')?.groups;
    const d = box('if');
    const dx = Math.abs(Number(end?.['x']) - (d.x + d.width / 2)) / (d.width / 2);
    const dy = Math.abs(Number(end?.['y']) - (d.y + d.height / 2)) / (d.height / 2);
    expect(dx + dy).toBeCloseTo(1, 1);
  });
  /** How far from the middle of the diamond, where 1 is its edge: the ends of the line of a move. */
  const onDiamond = (move: string, end: 'first' | 'last'): number => {
    const numbers = [...(lines.get(move)?.path ?? '').matchAll(/-?[\d.]+/gu)].map(Number);
    const [x = 0, y = 0] = end === 'first' ? numbers : numbers.slice(-2);
    const d = box('if');
    return (
      Math.abs(x - (d.x + d.width / 2)) / (d.width / 2) +
      Math.abs(y - (d.y + d.height / 2)) / (d.height / 2)
    );
  };

  test('lines leave and reach a diamond on its edge, also at a slant', () => {
    // 'b' and 'c' are one above the other, so a line to each cannot leave at the right corner
    expect(box('b').y).not.toBe(box('c').y);
    ['if-b', 'if-c'].forEach((move) => {
      expect(onDiamond(move, 'first')).toBeCloseTo(1, 2);
    });
    ['a-if', 'b-if'].forEach((move) => {
      expect(onDiamond(move, 'last')).toBeCloseTo(1, 2);
    });
    // The other end is on a screen, which is no diamond
    expect(onDiamond('if-b', 'last')).toBeGreaterThan(1.5);
  });

  /** The room between two screens with a move of this name between them. */
  const roomFor = (label: string): number => {
    const drawn = layoutFlow(
      readFlow({ epic: 'A', nodes: [node('a'), node('b')], edges: [edge('a', 'b', { label })] }),
    );
    const [from, to] = [drawn.boxes.get('a'), drawn.boxes.get('b')];
    return (to?.x ?? 0) - ((from?.x ?? 0) + (from?.width ?? 0));
  };

  test('a move with a name gets room for it between the screens, more for wide letters', () => {
    const none = roomFor('');
    expect(none).toBeGreaterThan(0);
    // The name is drawn at 13px: at least half of that for a Latin letter, all of it for a Japanese one
    expect(roomFor('Next')).toBeGreaterThanOrEqual(none + 4 * 6.5);
    const perLatin = (roomFor('Next step') - roomFor('Next')) / 5;
    expect(perLatin).toBeGreaterThanOrEqual(6.5);
    expect(perLatin).toBeLessThan(13);
    expect(roomFor('もう一度') - roomFor('もう')).toBeCloseTo(2 * 13, 5);
    expect(roomFor('もう一度')).toBeGreaterThan(roomFor('Next'));
  });

  test('the name of a move is on its line, between the two screens', () => {
    const drawn = layoutFlow(
      readFlow({
        epic: 'A',
        nodes: [node('a'), node('b')],
        edges: [edge('a', 'b', { label: 'Next' })],
      }),
    );
    const [from, to] = [drawn.boxes.get('a'), drawn.boxes.get('b')];
    const label = drawn.lines.get('a-b')?.label ?? { x: 0, y: 0 };
    expect(label.x).toBeGreaterThan((from?.x ?? 0) + (from?.width ?? 0));
    expect(label.x).toBeLessThan(to?.x ?? 0);
    // Two screens of one size are side by side, and the line between their middles is level
    expect(label.y).toBeCloseTo((from?.y ?? 0) + (from?.height ?? 0) / 2, 1);
    expect(drawn.lines.get('a-b')?.path).toMatch(
      new RegExp(`^M[\\d.]+ ${label.y.toFixed(1)}.*L[\\d.]+ ${label.y.toFixed(1)}$`, 'u'),
    );
  });
});

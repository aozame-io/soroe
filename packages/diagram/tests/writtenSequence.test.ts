/** Sequence diagrams of Mermaid as diagrams. */
import { describe, expect, test } from 'bun:test';

import { plain, type Line, type Shape } from '../src/model';
import { diagramFromText } from '../src/written/written';
import { failing, forms, joins, lines, shapes } from './writtenThings';

const START = 'sequenceDiagram\n';
/** The shape with this text. */
function named(all: readonly Shape[], text: string): Shape {
  const found = all.find((shape) => plain(shape.text) === text);
  if (found === undefined) throw new Error(`no shape says ${text}`);
  return found;
}
const looks = ({ text, start, end, look }: Line) =>
  `${plain(text)} ${start.head} ${end.head}${look.dash.length > 0 ? ' dashed' : ''}`;

describe('who takes part', () => {
  test('in the order they are named in, with other names and figures', () => {
    expect(
      forms(`${START}
        participant B as Bob<br>the second
        actor A
        participant D@{ "type" : "database", "alias": "The data" }
        participant E@{ "type": "queue" } as Line
        A->>C-d: hi`),
    ).toEqual([
      'umlLifeline Bob\nthe second',
      'umlLifeline A',
      'person ',
      'umlLifeline The data',
      'cylinder ',
      'umlLifeline Line',
      'dataStorage ',
      'umlLifeline C-d',
    ]);
  });
  test('some come and go with a message', () => {
    const all = shapes(`${START}
      A->>B: one
      create participant C
      B->>C: come
      destroy C
      C-xA: gone
      A->>B: two`);
    const [a, c] = [named(all, 'A'), named(all, 'C')];
    expect(a.box.y).toBe(0);
    expect(c.box.y).toBeGreaterThan(50);
    expect(c.box.y + c.box.height).toBeLessThan(a.box.height);
    const cross = all.find(({ shape }) => shape === 'umlDestroy');
    expect(cross?.parent).toBe(c.id);
    expect((cross?.box.y ?? 0) + (cross?.box.height ?? 0)).toBe(c.box.height);
  });
  test('one who was there before does not come again, and may stay after going', () => {
    const all = shapes(`${START}
      A->>B: one
      create participant B
      A->>B: two
      destroy B
      B->>A: three
      Note over B: still here`);
    expect(named(all, 'B').box).toMatchObject({ y: 0, height: named(all, 'A').box.height });
    expect(all.some(({ shape }) => shape === 'umlDestroy')).toBe(false);
  });
  test('a box around some of them', () => {
    const all = shapes(`${START}
      box rgb(200, 220, 255) The front
      participant A
      actor B
      end
      box Back office
      participant C
      end
      box Aqua
      end
      A->>C: x`);
    const front = named(all, 'The front');
    expect(front.look.fill).toBe('rgb(200, 220, 255)');
    expect(named(all, 'Back office').look.fill).toBeUndefined();
    for (const name of ['A', 'B']) {
      const { box } = named(all, name);
      expect(box.x).toBeGreaterThan(front.box.x);
      expect(box.x + box.width).toBeLessThan(front.box.x + front.box.width);
    }
    expect(all.filter(({ shape }) => shape === 'rectangle')).toHaveLength(2);
  });
});

describe('what they say', () => {
  test('each arrow has its head', () => {
    const arrows = ['->', '-->', '->>', '-->>', '<<->>', '<<-->>', '-x', '--x', '-)', '--)'];
    const text = arrows.map((arrow, i) => `a-b${arrow}B: ${String(i)}`).join('\n');
    expect(lines(START + text).map(looks)).toEqual([
      '0 none none',
      '1 none none dashed',
      '2 none block',
      '3 none block dashed',
      '4 block block',
      '5 block block dashed',
      '6 none cross',
      '7 none cross dashed',
      '8 none open',
      '9 none open dashed',
    ]);
  });
  test('a name may have the sign of an arrow in it', () => {
    expect(joins(`${START}a-xray->>B: x`)).toEqual(['a-xray [x] B']);
  });
  test('numbers, from any on', () => {
    const all = lines(`${START}
      A->>B: zero
      autonumber
      A->>B: a
      A->>B
      autonumber 10 5
      A->>B: b
      A->>B: c
      autonumber off
      A->>B: d`);
    expect(all.map(({ text }) => plain(text))).toEqual([
      'zero',
      '1. a',
      '2',
      '10. b',
      '15. c',
      'd',
    ]);
  });
  test('to oneself goes around', () => {
    const [own] = lines(`${START}A->>A: hm`);
    expect(own?.via).toHaveLength(2);
    expect(own?.via[0]?.x).toBe(own?.via[1]?.x);
  });
  test('bars while someone works, also one on another', () => {
    const text = `${START}
      A->>+B: one
      B->>+B: two
      B-->>-B: three
      activate A
      B-->>-A: four
      deactivate A
      deactivate A
      A->>+B: five`;
    const all = shapes(text);
    const bars = all.filter(({ shape }) => shape === 'rectangle');
    const [a, b] = [named(all, 'A'), named(all, 'B')];
    expect(bars.map(({ parent }) => parent)).toEqual([b.id, b.id, a.id, b.id]);
    expect(bars.map(({ box }) => box.x - b.box.width / 2)).toEqual([-5, 0, -5, -5]);
    expect(bars.every(({ box }) => box.height >= 10)).toBe(true);
    // The ids are made anew with each reading
    const page = diagramFromText(text).pages[0]?.things ?? [];
    const first = page.find((thing): thing is Line => thing.kind === 'line');
    const bar = page.find(({ id }) => id === first?.to.thing);
    expect(bar?.kind === 'shape' && bar.shape).toBe('rectangle');
    expect(first?.to.at).toEqual({ x: 0, y: 0 });
  });
  test('notes beside and over them', () => {
    const all = shapes(`${START}
      A->>B: x
      Note right of A: right
      note left of A: left
      Note over A,B: both of them
      Note over B: one`);
    const middle = (name: string): number => {
      const { box } = named(all, name);
      return box.x + box.width / 2;
    };
    expect(named(all, 'right').box.x).toBeGreaterThan(middle('A'));
    const left = named(all, 'left').box;
    expect(left.x + left.width).toBeLessThan(middle('A'));
    expect(middle('both of them')).toBe((middle('A') + middle('B')) / 2);
    expect(middle('one')).toBeCloseTo(middle('B'), 0);
  });
});

describe('frames', () => {
  test('hold what is said in them, with a line before each part', () => {
    const all = shapes(`${START}
      loop Every minute
        A->>B: x
        alt is up
          B-->>A: y
        else is down
          B-->>A: z
        else
          A->>A: hm
        end
      end`);
    const [loop, alt] = [named(all, 'loop'), named(all, 'alt')];
    expect(alt.box.x).toBeGreaterThan(loop.box.x);
    expect(alt.box.y).toBeGreaterThan(loop.box.y);
    expect(alt.box.y + alt.box.height).toBeLessThan(loop.box.y + loop.box.height);
    expect(alt.box.x + alt.box.width).toBeLessThan(loop.box.x + loop.box.width);
    expect(all.filter(({ shape }) => shape === 'line').map(({ parent }) => parent)).toEqual([
      alt.id,
      alt.id,
    ]);
    expect(named(all, '[is down]').parent).toBe(alt.id);
    expect(named(all, '[Every minute]').parent).toBe(loop.id);
  });
  test('each word, a color behind, and one that is not closed', () => {
    const all = forms(`${START}
      rect rgb(1, 2, 3)
      opt a
      end
      par b
      and c
      end
      par_over d
      end
      critical e
      option f
      end
      break
      A->>B: x`);
    expect(all.filter((form) => form.startsWith('umlFrame'))).toEqual(
      ['opt', 'par', 'par', 'critical', 'break'].map((word) => `umlFrame ${word}`),
    );
    expect(all[0]).toBe('rectangle ');
  });
});

test('says the line that cannot be read', () => {
  expect(failing(`${START}A->>B: x\nend`).line).toBe(3);
  expect(failing(`${START}else x`).line).toBe(2);
  expect(failing(`${START}option x`).line).toBe(2);
  expect(failing(`${START}A->>`).line).toBe(2);
  expect(failing(`${START}A B: x`).line).toBe(2);
  expect(failing(`${START}title nothing`).line).toBeUndefined();
});

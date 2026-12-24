/** Flowcharts of Mermaid as diagrams. */
import { describe, expect, test } from 'bun:test';

import { plain } from '../src/model';
import { forms, joins, lines, shapes } from './writtenThings';

describe('flowcharts', () => {
  test('the brackets say the form', () => {
    const text = `graph LR
      a[r]; b(o); c([s]); d[[p]]; e[(c)]; f((o)); g>f]; h{d}; i{{h}}
      j[/p/]; k[\\q\\]; l[/t\\]; m[\\u/]; n(((e))); o(-l-); p@{ shape: doc, label: "D, d" }`;
    expect(forms(text)).toEqual([
      'rectangle r',
      'rectangle o',
      'terminator s',
      'process p',
      'cylinder c',
      'ellipse o',
      'step f',
      'rhombus d',
      'hexagon h',
      'parallelogram p',
      'parallelogram q',
      'trapezoid t',
      'manualOperation u',
      'doubleEllipse e',
      'ellipse l',
      'document D, d',
    ]);
    expect(shapes(text)[1]?.look.rounded).toBe(true);
    expect(shapes(text)[10]?.flipX).toBe(true);
  });
  test('lines with their texts, heads and looks', () => {
    const text = `flowchart TD
      A --> B -- yes --> C & D
      A---|"no; way"|C
      A -.-> D
      A -. dots .-> D
      A == thick ==> D
      A ==> D
      A <--> D
      A --x D
      A o--o D
      e1@--> A
      A e1@==> D
      A ~~~ B`.replace('      e1@--> A\n', '');
    expect(joins(text)).toEqual([
      'A [] B',
      'B [yes] C',
      'B [yes] D',
      'A [no; way] C',
      'A [] D',
      'A [dots] D',
      'A [thick] D',
      'A [] D',
      'A [] D',
      'A [] D',
      'A [] D',
      'A [] D',
    ]);
    const all = lines(text);
    expect(all.map(({ start, end }) => `${start.head} ${end.head}`).slice(3)).toEqual([
      'none none',
      'none classic',
      'none classic',
      'none classic',
      'none classic',
      'classic classic',
      'none cross',
      'oval oval',
      'none classic',
    ]);
    expect(all.map(({ look }) => look.dash.length)).toEqual([0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0]);
    expect(all.map(({ look }) => look.strokeWidth).slice(6, 8)).toEqual([3, 3]);
  });
  test('groups hold what they name first, and a line may go to a group', () => {
    const text = `flowchart TB
      x --> one
      subgraph one [The first]
        direction LR
        a --> b
        subgraph two
          c
        end
      end
      subgraph "with spaces"
        x --> d
      end
      a --> d`;
    const all = shapes(text);
    const holder = (name: string): string => {
      const parent = all.find((one) => plain(one.text) === name)?.parent;
      return plain(all.find((one) => one.id === parent)?.text ?? []);
    };
    expect(['a', 'b', 'two', 'c', 'd', 'x', 'The first'].map(holder)).toEqual([
      'The first',
      'The first',
      'The first',
      'two',
      'with spaces',
      'with spaces',
      '',
    ]);
    expect(joins(text)).toEqual(['x [] The first', 'a [] b', 'x [] d', 'a [] d']);
    const [a, b] = ['a', 'b'].map((name) => all.find((one) => plain(one.text) === name)?.box);
    expect(b?.x).toBeGreaterThan(a?.x ?? 0);
  });
  test('looks by a class, by a style and for lines', () => {
    const text = `flowchart TD
      A:::hot --> B
      classDef default fill:#eee
      classDef hot fill:rgb(1, 2, 3),stroke:none
      class B hot
      style B stroke:#080,stroke-width:3px,color:blue,stroke-dasharray:4 2
      linkStyle 0 stroke:red
      click A "https://example.com"`;
    const [a, b] = shapes(text);
    expect(a?.look).toMatchObject({ fill: 'rgb(1, 2, 3)', stroke: undefined });
    expect(b?.look).toMatchObject({ stroke: '#080', strokeWidth: 3, dash: [4, 2] });
    expect(b?.textLook.color).toBe('blue');
    expect(lines(text)[0]?.look.stroke).toBe('red');
    expect(shapes('graph TD\nA\nstyle A fill:url(x)')[0]?.look.fill).toBe('#ffffff');
  });
  test('texts with line breaks, signs and Markdown', () => {
    const text = 'graph TD\nA["one<br/>two #35; &lt;b&gt; #9829; #zz;"] --> B["`**bold** _it_`"]';
    expect(shapes(text).map((one) => plain(one.text))).toEqual([
      'one\ntwo # <b> ♥ #zz;',
      'bold it',
    ]);
  });
  test('each direction', () => {
    const places = (to: string): number[] => {
      const [a, b] = shapes(`graph ${to}\na --> b`);
      return [
        Math.sign((b?.box.x ?? 0) - (a?.box.x ?? 0)),
        Math.sign((b?.box.y ?? 0) - (a?.box.y ?? 0)),
      ];
    };
    expect(['TD', 'BT', 'LR', 'RL'].map(places)).toEqual([
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]);
  });
  test('what is before the diagram, comments and a fence are left out', () => {
    const text =
      '```mermaid\n---\ntitle: T\n---\n%%{init: {"a": 1}}%%\n%% no\ngraph TD\n  a-->b\n```';
    expect(joins(text)).toEqual(['a [] b']);
  });
});

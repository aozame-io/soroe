/**
 * Links and data of the diagram editor.
 *
 *   a shape with a link, a tooltip and data, written as `.drawio` and read again → the same, in the same order
 *   a link in a file that anybody may have written → only http, https and mailto are ever opened or put into an SVG
 *
 * What goes in is the expected drawing. Which addresses are safe is said here by the list of schemes alone, on
 * what comes out, and not by the way they are read.
 */
import { expect } from 'bun:test';

import {
  boolean,
  constant,
  constantFrom,
  oneof,
  option,
  record,
  string,
  tuple,
  uniqueArray,
  type Arbitrary,
} from 'fast-check';

import { drawSvg } from '../../../packages/diagram/src/draw/svg';
import { targetOf } from '../../../packages/diagram/src/file/address';
import { readDrawio } from '../../../packages/diagram/src/file/read';
import { writeDrawio } from '../../../packages/diagram/src/file/write';
import type { About, Diagram, Thing } from '../../../packages/diagram/src/model';
import { cells, fileOf, vertex } from '../../../packages/diagram/tests/samples';
import { oracle } from '../oracle';

const maybe = <T>(of: Arbitrary<T>): Arbitrary<T | undefined> => option(of, { nil: undefined });
const words = string({
  unit: constantFrom('a', ' ', '"', '<', '&', '%', '\n', '図', "'"),
  minLength: 1,
  maxLength: 6,
});
const about: Arbitrary<About> = record({
  link: maybe(words),
  tooltip: maybe(words),
  data: maybe(
    uniqueArray(
      record({
        name: constantFrom('a', 'owner', '担当', '__proto__', 'constructor', 'x.y', 'x-1'),
        value: oneof(constant(''), words),
      }),
      { minLength: 1, maxLength: 4, selector: (one) => one.name },
    ),
  ),
  placeholders: maybe(constant(true)),
});

const BOX = 'x="0" y="0" width="120" height="60"';
/** One plain cell, and one in an `object` with data and an attribute that only another program knows. */
const SOURCE = fileOf(
  cells(
    `${vertex('plain', 'One', 'html=1;', BOX)}<object label="Two" old="1" tags="kept" link="https://a.example/" id="carried"><mxCell style="html=1;" vertex="1" parent="1"><mxGeometry ${BOX} as="geometry"/></mxCell></object>`,
  ),
);
const only = ({ link, tooltip, data, placeholders }: About): About => ({
  link,
  tooltip,
  data,
  placeholders,
});
const withAbout = (diagram: Diagram, now: Readonly<Record<string, About>>): Diagram => ({
  ...diagram,
  pages: diagram.pages.map((page) => ({
    ...page,
    things: page.things.map((thing) => {
      const change = now[thing.id];
      return change === undefined ? thing : { ...thing, ...only(change) };
    }),
  })),
});
const thingsOf = (diagram: Diagram): readonly Thing[] => diagram.pages[0]?.things ?? [];

oracle({
  law: 'a link, a tooltip and data are the same after .drawio',
  authority: 'docs/ui/diagram.md "Links and data"',
  inputs: record({ plain: about, carried: about }),
  edges: [
    { plain: {}, carried: {} },
    {
      plain: { link: 'https://b.example/?a=1&b="2"', data: [{ name: '__proto__', value: '' }] },
      carried: {
        data: [
          { name: 'z', value: '1' },
          { name: 'old', value: '2' },
        ],
      },
    },
  ],
  async check(now) {
    const text = writeDrawio(withAbout(await readDrawio(SOURCE), now));
    const again = thingsOf(await readDrawio(text));
    (['plain', 'carried'] as const).forEach((id) => {
      const thing = again.find((one) => one.id === id);
      expect(only(thing ?? {})).toEqual(only(now[id]));
      expect(thing?.text).toEqual([{ text: id === 'plain' ? 'One' : 'Two' }]);
    });
    expect(text).toContain('tags="kept"');
  },
});

const SCRIPT = ['javascript', ''].join(':');
const scheme = constantFrom(
  SCRIPT,
  SCRIPT.toUpperCase(),
  ' java\nscript:',
  '\u0001javascript:',
  'data:text/html,',
  'data:page/id,',
  'data:action/json,',
  'vbscript:',
  'file:///',
  'blob:',
  'http://',
  'https://',
  'HTTPS://',
  'mailto:',
  '//',
  '/',
  '',
  'www.',
);
const rest = string({
  unit: constantFrom('a', '.', ':', '/', '"', '<', '>', '&', ' ', '@', '?', '%', '\n', '図'),
  maxLength: 8,
});
oracle({
  law: 'only http, https and mailto links are opened',
  authority: 'docs/ui/diagram.md "Links and data"',
  inputs: record({ link: tuple(scheme, rest).map((parts) => parts.join('')), embed: boolean() }),
  edges: [
    { link: `${SCRIPT}alert(1)`, embed: false },
    { link: 'script.example:alert(1)', embed: false },
    { link: 'https://a.example/"><script>', embed: true },
    { link: 'localhost:3000/a', embed: false },
  ],
  async check({ link, embed }) {
    const target = targetOf(link);
    const drawn = withAbout(await readDrawio(SOURCE), { plain: { link }, carried: {} });
    const svg = drawSvg(drawn, { embed });
    const hrefs = Array.from(
      svg.matchAll(/<a href="(?<href>[^"]*)"/gu),
      ({ groups }) => groups?.['href'],
    );
    const address = target !== undefined && 'address' in target ? target.address : undefined;
    expect(hrefs.length).toBe(address === undefined ? 0 : 1);
    [address, ...hrefs].forEach((found) => {
      if (found !== undefined) expect(found).toMatch(/^(?:https?:\/\/|mailto:)/u);
    });
  },
});

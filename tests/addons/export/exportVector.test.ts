/**
 * The export addon's vector pictures: the SVG for a page whose boxes and
 * styles the test names (tests/exportPage.ts). The expected SVG is written by hand from the rules of CSS.
 * e2e/addonExport.spec.ts draws real pages.
 */
import { afterEach, beforeAll, expect, test } from 'bun:test';

import type { vector as Vector } from '../../../src/addons/export/capture';
import { look, page, place, root } from '../../exportPage';

let vector: typeof Vector;
beforeAll(async () => {
  ({ vector } = await import('../../../src/addons/export/capture'));
});
afterEach(() => {
  root().innerHTML = '';
});

const AREA = { x: 0, y: 0, w: 200, h: 100 };
const OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100">';
const FONT = 'font-family="Inter, sans-serif" font-size="16" fill="#000000" xml:space="preserve"';

const svgOf = async (backdrop?: string): Promise<string> => {
  const { svg } = await vector(AREA, backdrop);
  return svg;
};

/** The inside of the picture and what was left out. */
async function picture(): Promise<[string, string[]]> {
  const { svg, skipped } = await vector(AREA);
  expect(svg).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" ');
  expect(svg).toEndWith('</svg>');
  expect(svg).not.toContain('foreignObject');
  return [svg.slice(svg.indexOf('>') + 1, -'</svg>'.length), skipped];
}

const bodyOf = async (): Promise<string> => {
  const [body] = await picture();
  return body;
};

test('an empty page is an empty picture of the asked size; a backdrop lies below everything', async () => {
  expect(await svgOf()).toBe(`${OPEN}</svg>`);
  expect(await svgOf('#ffffff')).toBe(
    `${OPEN}<rect width="800" height="600" fill="#ffffff"/></svg>`,
  );
});

test('a box: its background, and a border of one color as a line in the middle of the border', async () => {
  const { a } = page('<div id="a"></div>', 'a');
  place(a, [10, 20, 100, 50]);
  look(a, {
    backgroundColor: 'rgb(255, 0, 0)',
    borderTopWidth: '2px',
    borderRightWidth: '2px',
    borderBottomWidth: '2px',
    borderLeftWidth: '2px',
    borderTopStyle: 'solid',
    borderRightStyle: 'solid',
    borderBottomStyle: 'solid',
    borderLeftStyle: 'solid',
    borderTopColor: 'rgba(0, 0, 255, 0.5)',
    borderRightColor: 'rgba(0, 0, 255, 0.5)',
    borderBottomColor: 'rgba(0, 0, 255, 0.5)',
    borderLeftColor: 'rgba(0, 0, 255, 0.5)',
  });
  expect(await picture()).toEqual([
    '<rect x="10" y="20" width="100" height="50" fill="#ff0000"/>' +
      '<rect x="11" y="21" width="98" height="48" fill="none" stroke="#0000ff" stroke-width="2" stroke-opacity="0.5"/>',
    [],
  ]);
});

test('the picture starts where the asked area starts', async () => {
  const { a } = page('<div id="a">Hi</div>', 'a');
  place(a, [50, 60, 100, 20]);
  look(a, { backgroundColor: 'rgb(0, 128, 0)' });
  const { svg, skipped } = await vector({ x: 40, y: 50, w: 200, h: 100 });
  expect(svg).toBe(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="40 50 200 100">' +
      '<rect x="50" y="60" width="100" height="20" fill="#008000"/>' +
      `<text x="50" y="70" ${FONT}>Hi</text></svg>`,
  );
  expect(skipped).toEqual([]);
});

test('round corners: one radius is a rect, several are a path, and none overlaps its neighbour', async () => {
  const { a, b, c } = page('<div id="a"></div><div id="b"></div><div id="c"></div>', 'a', 'b', 'c');
  [a, b, c].forEach((el) => {
    look(el, { backgroundColor: 'rgb(0, 0, 0)' });
  });
  place(a, [0, 0, 100, 40]);
  look(a, {
    borderTopLeftRadius: '8px',
    borderTopRightRadius: '8px',
    borderBottomRightRadius: '8px',
    borderBottomLeftRadius: '8px',
  });
  place(b, [0, 50, 100, 40]);
  look(b, { borderTopLeftRadius: '10px 5px', borderBottomRightRadius: '50%' });
  // 999px on both ends of a side 40 high: each gets half of it
  place(c, [100, 0, 100, 40]);
  look(c, {
    borderTopLeftRadius: '999px',
    borderTopRightRadius: '999px',
    borderBottomRightRadius: '999px',
    borderBottomLeftRadius: '999px',
  });
  expect(await bodyOf()).toBe(
    '<rect x="0" y="0" width="100" height="40" rx="8" ry="8" fill="#000000"/>' +
      '<path d="M10 50L100 50L100 50L100 70A50 20 0 0 1 50 90L0 90L0 90L0 55A10 5 0 0 1 10 50Z" fill="#000000"/>' +
      '<rect x="100" y="0" width="100" height="40" rx="20" ry="20" fill="#000000"/>',
  );
});

test('text: one <text> for each line the page broke it into, on its baseline, without what was collapsed', async () => {
  const { a } = page('<p id="a"></p>', 'a');
  a.append('\tHello  \nwide\tworld');
  place(a, [10, 20, 100, 40]);
  look(a, {
    color: 'rgba(10, 20, 30, 0.5)',
    fontWeight: '700',
    fontStyle: 'italic',
    letterSpacing: '1px',
    textDecorationLine: 'underline line-through',
    textTransform: 'uppercase',
    fontFamily: '"Soroe Sans", sans-serif',
  });
  const font =
    'font-family="\'Soroe Sans\', sans-serif" font-size="16" font-weight="700" font-style="italic" letter-spacing="1" text-decoration="underline line-through" fill="#0a141e" fill-opacity="0.5" xml:space="preserve"';
  expect(await picture()).toEqual([
    `<text x="10" y="30" ${font}>HELLO</text><text x="10" y="50" ${font}>WIDEWORLD</text>`,
    [],
  ]);
});

test('text is escaped, capitalized where asked, and starts at the right when its letters run to the left', async () => {
  const { a, b, c } = page(
    '<p id="a">a&lt;b &amp; "c"</p><p id="b">one two</p><p id="c">שלום</p>',
    'a',
    'b',
    'c',
  );
  look(a, { textTransform: 'lowercase' });
  look(b, { textTransform: 'capitalize' });
  place(b, [0, 20, 100, 20]);
  place(c, [0, 40, 100, 20]);
  expect(await bodyOf()).toBe(
    `<text x="0" y="10" ${FONT}>a&lt;b &amp; &quot;c&quot;</text>` +
      `<text x="0" y="30" ${FONT}>One Two</text>` +
      `<text x="40" y="50" direction="rtl" ${FONT}>שלום</text>`,
  );
});

test('what is not shown is not drawn: display none, no opacity, hidden, scripts, a closed <details>', async () => {
  const els = page(
    '<div id="none">a</div><div id="clear">b</div><div id="hidden">c<span id="back">d</span></div>' +
      '<script>e</script><style>f</style><details id="closed"><summary id="sum">g</summary>h</details>' +
      '<div id="skip">i</div><div id="half">j</div><div id="through">k</div>',

    ...(['none', 'clear', 'hidden', 'back', 'sum', 'skip', 'half', 'through'] as const),
  );
  look(els.none, { display: 'none' });
  look(els.clear, { opacity: '0' });
  look(els.hidden, { visibility: 'hidden', backgroundColor: 'rgb(255, 0, 0)' });
  look(els.back, { display: 'inline' });
  look(els.sum, { listStyleType: 'none' });
  look(els.skip, { contentVisibility: 'hidden' });
  look(els.half, { opacity: '0.5' });
  look(els.through, { display: 'contents', backgroundColor: 'rgb(255, 0, 0)' });
  place(els.back, [0, 0, 10, 13]);
  // A child of a hidden element may be visible again; the group keeps a see-through element in one piece
  expect(await bodyOf()).toBe(
    `<text x="0" y="10" ${FONT}>d</text>` +
      `<text x="0" y="10" ${FONT}>g</text>` +
      `<g opacity="0.5"><text x="0" y="10" ${FONT}>j</text></g>` +
      `<text x="0" y="10" ${FONT}>k</text>`,
  );
});

test('children are drawn in the order CSS paints them, and cut where their parent hides what overflows', async () => {
  const { box, low, top, flat } = page(
    '<div id="box"><div id="top"></div><div id="flat"></div><div id="low"></div></div>',
    'box',
    'low',
    'top',
    'flat',
  );
  place(box, [0, 0, 50, 50]);
  look(box, {
    overflowX: 'hidden',
    borderTopWidth: '1px',
    borderTopLeftRadius: '4px',
    borderTopRightRadius: '4px',
    borderBottomRightRadius: '4px',
    borderBottomLeftRadius: '4px',
  });
  (
    [
      [top, 'rgb(3, 0, 0)'],
      [flat, 'rgb(2, 0, 0)'],
      [low, 'rgb(1, 0, 0)'],
    ] as const
  ).forEach(([el, color]) => {
    place(el, [0, 0, 60, 10]);
    look(el, { backgroundColor: color });
  });
  look(top, { position: 'absolute', zIndex: '2' });
  look(low, { position: 'relative', zIndex: '-1' });
  const bar = (color: string): string =>
    `<rect x="0" y="0" width="60" height="10" fill="${color}"/>`;
  expect(await svgOf()).toBe(
    `${OPEN}<defs><clipPath id="s1"><rect x="1" y="1" width="48" height="48" rx="3" ry="3"/></clipPath></defs>` +
      `<g clip-path="url(#s1)">${bar('#010000')}${bar('#020000')}${bar('#030000')}</g></svg>`,
  );
});

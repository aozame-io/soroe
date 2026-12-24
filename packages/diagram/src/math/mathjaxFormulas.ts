/** MathJax as what draws the formulas: from TeX to marks. It needs no browser. */

import { LiteElement } from 'mathjax-full/js/adaptors/lite/Element.js';
import { LiteText } from 'mathjax-full/js/adaptors/lite/Text.js';
import { liteAdaptor } from 'mathjax-full/js/adaptors/liteAdaptor.js';
import { HTMLDocument } from 'mathjax-full/js/handlers/html/HTMLDocument.js';
import { TeX } from 'mathjax-full/js/input/tex.js';
import { AmsConfiguration } from 'mathjax-full/js/input/tex/ams/AmsConfiguration.js';
import { BoldsymbolConfiguration } from 'mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js';
import { CancelConfiguration } from 'mathjax-full/js/input/tex/cancel/CancelConfiguration.js';
import { MhchemConfiguration } from 'mathjax-full/js/input/tex/mhchem/MhchemConfiguration.js';
import { SVG } from 'mathjax-full/js/output/svg.js';

import { mark, type Mark } from '../canvas/marks';
import type { Formula, FormulaKind, Formulas } from '../draw/formulas';
import { texOf } from './asciiMath';

const adaptor = liteAdaptor();
/** Letters that MathJax has no shapes for are put on it to be measured, by a rule: it has no fonts. */
const paper = adaptor.parse('', 'text/html');
/** With these, such letters are as large as the others. */
const METRICS = { em: 1000, ex: 442 };
/** None that defines commands (`\newcommand`), or leads elsewhere (`\href`). */
const packages = [
  'base',
  AmsConfiguration.name,
  BoldsymbolConfiguration.name,
  CancelConfiguration.name,
  MhchemConfiguration.name,
];
const output = new SVG({ fontCache: 'none' });
/** What a formula may be made of. A drawing comes from anywhere, so nothing else gets into the page. */
const TAGS = new Set(['g', 'path', 'rect', 'line', 'polygon', 'ellipse', 'text', 'svg']);
const ATTRS =
  'transform d points viewBox preserveAspectRatio font-size font-family font-style font-weight x y width height x1 y1 x2 y2 cx cy rx ry'.split(
    ' ',
  );
/** How thick the lines are that are drawn as such, as those of a table. */
const LINE = 60;

const isFrame = ({ attributes }: LiteElement): boolean =>
  'data-frame' in attributes || attributes['fill'] === 'none';

function marksIn(element: LiteElement): (Mark | string)[] {
  return element.children.flatMap((child): (Mark | string)[] => {
    if (child instanceof LiteText) return [child.value];
    if (!(child instanceof LiteElement) || !TAGS.has(child.kind)) return [];
    const attrs = Object.fromEntries(
      ATTRS.flatMap((name): [string, string][] => {
        const value: unknown = child.attributes[name];
        return typeof value === 'string' || typeof value === 'number'
          ? [[name, String(value)]]
          : [];
      }),
    );
    // Lines and frames are drawn as such, all else is filled
    const isLine = child.kind === 'line' || isFrame(child);
    const own = isLine ? { ...attrs, 'stroke-width': LINE, fill: 'none' } : attrs;
    return [mark(child.kind, own, marksIn(child))];
  });
}
const isMark = (one: Mark | string): one is Mark => typeof one !== 'string';
const has = (element: LiteElement, name: string): boolean =>
  name in element.attributes ||
  element.children.some((child) => child instanceof LiteElement && has(child, name));

const boxOf = ({ attributes }: LiteElement): number[] => {
  const box: unknown = attributes['viewBox'];
  return typeof box === 'string' ? box.split(' ').map(Number) : [];
};

function drawn(source: string, kind: FormulaKind): Formula | undefined {
  // A new reader for each: it remembers labels (`\label`) and operators (`\DeclareMathOperator`), and what a formula
  // looks like must not depend on those that were drawn before it
  const reader = new TeX({ packages });
  const page = new HTMLDocument(paper, adaptor, { InputJax: reader, OutputJax: output });
  const all: unknown = page.convert(kind === 'ascii' ? texOf(source) : source, {
    display: kind === 'block',
    ...METRICS,
  });
  const [svg] = all instanceof LiteElement ? all.children : [];
  if (!(svg instanceof LiteElement) || has(svg, 'data-mjx-error')) return undefined;
  const [, top = 0, width = 0, height = 0] = boxOf(svg);
  return { width, up: -top, down: height + top, marks: marksIn(svg).filter(isMark) };
}

const known = new Map<string, Formula | undefined>();
export const formulas: Formulas = (source, kind) => {
  const key = `${kind} ${source}`;
  if (known.has(key)) return known.get(key);
  let made: Formula | undefined;
  try {
    made = drawn(source, kind);
  } catch {
    // Not read by MathJax: it stays as it is written
  }
  if (known.size > 5000) known.clear();
  known.set(key, made);
  return made;
};

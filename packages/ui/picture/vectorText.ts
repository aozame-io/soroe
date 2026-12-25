/** Text in the vector export (./vector.ts): each line of a text node becomes one `<text>`. */
import { esc, fill, n, paintOf, px, type Sheet } from './vectorParts';

let pen: CanvasRenderingContext2D | null | undefined;
const ascents = new Map<string, { ascent: number; descent: number }>();

/** How far the baseline is below the top of a line of text in this font. */
function metrics(cs: CSSStyleDeclaration): { ascent: number; descent: number } {
  const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  let found = ascents.get(font);
  if (found === undefined) {
    pen ??= document.createElement('canvas').getContext('2d');
    const size = px(cs.fontSize);
    found = { ascent: size * 0.8, descent: size * 0.2 };
    if (pen !== null) {
      pen.font = font;
      const measured = pen.measureText('x');
      found = { ascent: measured.fontBoundingBoxAscent, descent: measured.fontBoundingBoxDescent };
    }
    ascents.set(font, found);
  }
  return found;
}

function transformed(text: string, how: string): string {
  if (how === 'uppercase') return text.toUpperCase();
  if (how === 'lowercase') return text.toLowerCase();
  if (how === 'capitalize')
    return text.replaceAll(/(?<![\p{L}\p{N}])\p{L}/gu, (c) => c.toUpperCase());
  return text;
}

/** The attributes that say how the letters look. */
function fontOf(cs: CSSStyleDeclaration, sheet: Sheet): string {
  const paint = paintOf(cs.webkitTextFillColor || cs.color) ?? paintOf(cs.color);
  const spacing = px(cs.letterSpacing);
  const lines = cs.textDecorationLine;
  const decoration = ['underline', 'line-through', 'overline'].filter((l) => lines.includes(l));
  if (cs.textShadow !== 'none') sheet.skipped.add('Text shadows');
  return [
    `font-family="${esc(cs.fontFamily.replaceAll('"', "'"))}"`,
    `font-size="${n(px(cs.fontSize))}"`,
    cs.fontWeight === '400' ? '' : `font-weight="${cs.fontWeight}"`,
    cs.fontStyle === 'normal' ? '' : `font-style="${esc(cs.fontStyle)}"`,
    spacing === 0 ? '' : `letter-spacing="${n(spacing)}"`,
    decoration.length === 0 ? '' : `text-decoration="${decoration.join(' ')}"`,
    paint === undefined ? 'fill="none"' : fill(paint),
  ]
    .filter((part) => part !== '')
    .join(' ');
}

const RTL = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u;

type Line = { text: string; left: number; right: number; top: number; bottom: number };

/** The letters of a text node as the lines the page broke them into; what the page collapsed is left out. */
function linesOf(node: Text): Line[] {
  const range = document.createRange();
  const lines: Line[] = [];
  let line: Line | undefined;
  let at = 0;
  // oxlint-disable-next-line no-restricted-syntax -- asks the page for the box of every letter, and the boxes make up the lines in order
  for (const letter of node.data) {
    range.setStart(node, at);
    at += letter.length;
    range.setEnd(node, at);
    const rects = range.getClientRects();
    const rect = [...rects].at(-1);
    // Collapsed white space has no box; a line break has an empty one
    if (rect === undefined || (rect.width === 0 && /\s/u.test(letter))) continue;
    const middle = (rect.top + rect.bottom) / 2;
    if (line === undefined || middle < line.top || middle > line.bottom) {
      line = { text: '', left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
      lines.push(line);
    }
    line.text += letter;
    line.left = Math.min(line.left, rect.left);
    line.right = Math.max(line.right, rect.right);
  }
  return lines;
}

/** A text node. The style is its parent element's. */
export function textOf(sheet: Sheet, node: Text, cs: CSSStyleDeclaration): string {
  if (node.data.trim() === '' && !cs.whiteSpace.startsWith('pre')) return '';
  if (cs.visibility !== 'visible') return '';
  if (cs.writingMode !== 'horizontal-tb') {
    sheet.skipped.add('Vertical text');
    return '';
  }
  const font = fontOf(cs, sheet);
  const { ascent } = metrics(cs);
  let out = '';
  linesOf(node).forEach((line) => {
    const text = transformed(line.text, cs.textTransform).replace(/\s+$/u, '');
    if (text === '') return;
    // Right-to-left letters start at the right end; other text in a right-to-left box is as anywhere
    const rtl = RTL.test(text);
    const x = (rtl ? line.right : line.left) - sheet.left;
    out += `<text x="${n(x)}" y="${n(line.top + ascent - sheet.top)}"${rtl ? ' direction="rtl"' : ''} ${font} xml:space="preserve">${esc(text)}</text>`;
  });
  return out;
}

/** One line of text that is not in a text node: the value of a field, or its placeholder. */
export function labelOf(
  sheet: Sheet,
  text: string,
  cs: CSSStyleDeclaration,
  at: {
    x: number;
    middle: number;
    anchor?: 'middle' | 'end' | undefined;
    color?: string | undefined;
  },
): string {
  if (text === '') return '';
  const { ascent, descent } = metrics(cs);
  const y = at.middle + (ascent - descent) / 2;
  const font = fontOf(cs, sheet);
  const paint = at.color === undefined ? undefined : paintOf(at.color);
  const colored =
    paint === undefined
      ? font
      : font.replace(/fill="[^"]*"(?: fill-opacity="[^"]*")?/u, fill(paint));
  return `<text x="${n(at.x)}" y="${n(y)}"${at.anchor === undefined ? '' : ` text-anchor="${at.anchor}"`} ${colored} xml:space="preserve">${esc(text)}</text>`;
}

const BULLETS: Readonly<Record<string, string>> = {
  disc: '•',
  circle: '◦',
  square: '▪',
  'disclosure-closed': '▸',
  'disclosure-open': '▾',
};

/** The bullet or the number of a list item, and the triangle of a `<summary>`. */
export function markerOf(
  sheet: Sheet,
  el: Element,
  cs: CSSStyleDeclaration,
  box: { x: number; y: number },
): string {
  if (cs.display !== 'list-item' || cs.listStyleType === 'none') return '';
  const items = [...(el.parentElement?.children ?? [])].filter((item) => item.tagName === 'LI');
  const start = el.parentElement instanceof HTMLOListElement ? el.parentElement.start : 1;
  const mark =
    BULLETS[cs.listStyleType] ??
    (cs.listStyleType === 'decimal' ? `${String(items.indexOf(el) + start)}.` : undefined);
  if (mark === undefined) {
    sheet.skipped.add('Some list markers');
    return '';
  }
  const size = px(cs.fontSize);
  const lineHeight = px(cs.lineHeight) || size * 1.2;
  const middle = box.y + px(cs.borderTopWidth) + px(cs.paddingTop) + lineHeight / 2;
  const left = box.x + px(cs.borderLeftWidth) + px(cs.paddingLeft);
  if (cs.listStylePosition !== 'inside')
    return labelOf(sheet, mark, cs, { x: left - size * 0.4, middle, anchor: 'end' });
  // Inside the box, the marker stands right before the first letter
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let first = walker.nextNode();
  // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
  while (first !== null && (first.nodeValue ?? '').trim() === '') first = walker.nextNode();
  const [line] = first instanceof Text ? linesOf(first) : [];
  if (line === undefined) return labelOf(sheet, mark, cs, { x: left, middle });
  return labelOf(sheet, mark, cs, {
    x: line.left - sheet.left - size * 0.3,
    middle: (line.top + line.bottom) / 2 - sheet.top,
    anchor: 'end',
  });
}

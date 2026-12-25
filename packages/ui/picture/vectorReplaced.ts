/** Elements whose content is not their children, in the vector export (./vector.ts): images, SVG, fields. */
import { isScope } from './pseudo';
import { type Box, esc, fill, imageRef, n, paintOf, px, type Sheet, stroke } from './vectorParts';
import { labelOf } from './vectorText';

const FITS: Readonly<Record<string, string>> = {
  fill: 'none',
  contain: 'xMidYMid meet',
  cover: 'xMidYMid slice',
  'scale-down': 'xMidYMid meet',
};

const image = (box: Box, fit: string, href: string): string =>
  `<image x="${n(box.x)}" y="${n(box.y)}" width="${n(box.w)}" height="${n(box.h)}" preserveAspectRatio="${fit}" href="${href}"/>`;

/** What SVG reads from CSS and a file on its own would lose. */
const SHAPE = [
  'fill',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
];
const LETTERS = ['font-family', 'font-size', 'font-weight', 'text-anchor'];

/** A computed paint as SVG takes it everywhere: a flat color and its opacity apart, or a reference. */
function paintAttributes(to: Element, name: string, value: string, cs: CSSStyleDeclaration): void {
  const reference = value.startsWith('url(');
  const paint = reference || value === 'none' ? undefined : paintOf(value);
  to.setAttribute(name, reference ? value.replaceAll('"', '') : (paint?.color ?? 'none'));
  const opacity = (paint?.opacity ?? 1) * Number(cs.getPropertyValue(`${name}-opacity`) || 1);
  if (opacity < 1) to.setAttribute(`${name}-opacity`, n(opacity));
  else to.removeAttribute(`${name}-opacity`);
}

/** Writes the computed look of `from` on `to`, a copy of it, and so on for their children. */
function settle(from: Element, to: Element): void {
  const cs = getComputedStyle(from);
  if (cs.display === 'none') {
    to.remove();
    return;
  }
  const isText = from.tagName === 'text' || from.tagName === 'tspan';
  (isText ? [...SHAPE, ...LETTERS] : SHAPE).forEach((name) => {
    const value = cs.getPropertyValue(name);
    if (value === '') return;
    if (name === 'fill' || name === 'stroke') paintAttributes(to, name, value, cs);
    else to.setAttribute(name, value.replaceAll('"', "'"));
  });
  if (Number(cs.opacity) < 1) to.setAttribute('opacity', cs.opacity);
  to.removeAttribute('class');
  to.removeAttribute('style');
  const pairs = [...from.children].map((child, i): [Element, Element | undefined] => [
    child,
    to.children[i],
  ]);
  pairs.forEach(([child, copy]) => {
    if (copy !== undefined) settle(child, copy);
  });
}

/** An inline `<svg>`, with what its `<use>` elements point at elsewhere on the page. */
function inlineSvg(el: SVGSVGElement, box: Box): string {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a deep copy of an <svg> is one
  const copy = el.cloneNode(true) as SVGSVGElement;
  settle(el, copy);
  const root = el.getRootNode();
  const outside = new Map<string, Element>();
  el.querySelectorAll('use').forEach((use) => {
    const id = (use.getAttribute('href') ?? use.getAttribute('xlink:href') ?? '').slice(1);
    const target = id === '' || !isScope(root) ? null : root.querySelector(`#${CSS.escape(id)}`);
    if (target !== null && !el.contains(target)) outside.set(id, target);
  });
  if (outside.size > 0) {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    outside.forEach((target) => {
      const part = target.cloneNode(true);
      if (part instanceof Element) settle(target, part);
      defs.append(part);
    });
    copy.prepend(defs);
  }
  Object.entries({ x: box.x, y: box.y, width: box.w, height: box.h }).forEach(([name, value]) => {
    copy.setAttribute(name, n(value));
  });
  if (getComputedStyle(el).overflow === 'visible') copy.setAttribute('overflow', 'visible');
  return new XMLSerializer().serializeToString(copy);
}

/** The inside of a box: without its borders and its padding. */
function content(cs: CSSStyleDeclaration, box: Box): Box {
  const left = px(cs.borderLeftWidth) + px(cs.paddingLeft);
  const top = px(cs.borderTopWidth) + px(cs.paddingTop);
  return {
    x: box.x + left,
    y: box.y + top,
    w: box.w - left - px(cs.borderRightWidth) - px(cs.paddingRight),
    h: box.h - top - px(cs.borderBottomWidth) - px(cs.paddingBottom),
  };
}

const TYPED = new Set(['text', 'search', 'email', 'url', 'tel', 'number', 'password']);
const BUTTONS = new Set(['button', 'submit', 'reset']);
const GRAY = { color: '#767676', opacity: 1 };
const WHITE = { color: '#ffffff', opacity: 1 };

/** A checkbox or a radio button that the browser draws itself, drawn alike. */
function tick(el: HTMLInputElement, cs: CSSStyleDeclaration, box: Box): string {
  const accent = paintOf(cs.accentColor === 'auto' ? '#0075ff' : cs.accentColor) ?? GRAY;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const r = Math.min(box.w, box.h) / 2;
  if (el.type === 'radio') {
    const ring = `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r - 0.5)}" ${stroke(el.checked ? accent : GRAY, 1)}/>`;
    return el.checked
      ? `${ring}<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r * 0.5)}" ${fill(accent)}/>`
      : ring;
  }
  const square = `x="${n(cx - r + 0.5)}" y="${n(cy - r + 0.5)}" width="${n(r * 2 - 1)}" height="${n(r * 2 - 1)}" rx="2"`;
  if (!el.checked) return `<rect ${square} ${stroke(GRAY, 1)}/>`;
  const mark = `M${n(cx - r * 0.5)} ${n(cy)}L${n(cx - r * 0.15)} ${n(cy + r * 0.4)}L${n(cx + r * 0.55)} ${n(cy - r * 0.4)}`;
  return `<rect ${square} ${fill(accent)}/><path d="${mark}" ${stroke(WHITE, Math.max(1, r * 0.3))}/>`;
}

function field(
  sheet: Sheet,
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  cs: CSSStyleDeclaration,
  box: Box,
): string {
  const inner = content(cs, box);
  const middle = inner.y + inner.h / 2;
  if (el instanceof HTMLSelectElement)
    return labelOf(sheet, el.options[el.selectedIndex]?.text ?? '', cs, { x: inner.x, middle });
  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio'))
    return cs.appearance === 'none' ? '' : tick(el, cs, box);
  if (el instanceof HTMLInputElement && BUTTONS.has(el.type))
    return labelOf(sheet, el.value, cs, { x: inner.x + inner.w / 2, middle, anchor: 'middle' });
  if (el instanceof HTMLInputElement && !TYPED.has(el.type)) {
    sheet.skipped.add('Fields that the browser draws itself');
    return '';
  }
  const shown = el.type === 'password' ? '•'.repeat(el.value.length) : el.value;
  const color = shown === '' ? getComputedStyle(el, '::placeholder').color : undefined;
  const lines = (shown === '' ? el.placeholder : shown).split('\n');
  if (el instanceof HTMLInputElement)
    return labelOf(sheet, lines[0] ?? '', cs, { x: inner.x, middle, color });
  // A text area: its own line breaks are kept, the ones the box adds are not
  if (lines.some((line) => line.length * px(cs.fontSize) * 0.5 > inner.w))
    sheet.skipped.add('Line breaks that a text area adds');
  const lineHeight = px(cs.lineHeight) || px(cs.fontSize) * 1.2;
  return lines
    .map((line, i) =>
      labelOf(sheet, line, cs, { x: inner.x, middle: inner.y + lineHeight * (i + 0.5), color }),
    )
    .join('');
}

/**
 * What stands for the content of `el`, when it is not its children; nothing for an element whose children
 * are to be walked.
 */
export function replacedOf(
  sheet: Sheet,
  el: Element,
  cs: CSSStyleDeclaration,
  box: Box,
): string | undefined {
  if (el instanceof HTMLImageElement) {
    const src = el.currentSrc || el.src;
    const fit = FITS[cs.objectFit];
    if (fit === undefined) sheet.skipped.add('Images that are not scaled to their box');
    return src === '' ? '' : image(content(cs, box), fit ?? 'xMidYMid meet', imageRef(sheet, src));
  }
  if (el instanceof SVGSVGElement) return inlineSvg(el, content(cs, box));
  if (el instanceof HTMLCanvasElement) {
    try {
      return image(content(cs, box), 'none', esc(el.toDataURL()));
    } catch {
      sheet.skipped.add('A canvas with pictures from another site');
      return '';
    }
  }
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  )
    return field(sheet, el, cs, box);
  if (
    el instanceof HTMLIFrameElement ||
    el instanceof HTMLVideoElement ||
    el instanceof HTMLObjectElement ||
    el instanceof HTMLEmbedElement
  ) {
    sheet.skipped.add('Frames, videos and plug-ins');
    return '';
  }
  return undefined;
}

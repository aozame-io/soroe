import { NO_PICTURE } from './leaveOut';
/**
 * A part of the page as an SVG made of shapes and text, which design tools can open and take apart. (An
 * SVG that only wraps the page's HTML in a `<foreignObject>` shows in a browser and nowhere else.)
 *
 * The page is read as it is laid out: every element becomes the shapes CSS would paint for it, at the
 * place the browser gave it. What has no counterpart is left out and named in `skipped`.
 */
import { withRealPseudo } from './pseudo';
import type { Skipped } from './skipped';
import { boxOf } from './vectorBox';
import { type Box, esc, grow, inset, n, px, radiiOf, shape, type Sheet } from './vectorParts';
import { replacedOf } from './vectorReplaced';
import { markerOf, textOf } from './vectorText';

const UNSEEN = new Set([
  'SCRIPT',
  'STYLE',
  'TEMPLATE',
  'HEAD',
  'NOSCRIPT',
  'LINK',
  'META',
  'TITLE',
]);

/** The children as the page shows them: a shadow tree in place of the element's own, slots filled. */
function shown(el: Element): Node[] {
  // A closed <details> shows its summary alone
  if (el instanceof HTMLDetailsElement && !el.open)
    return [...el.children].filter((child) => child.tagName === 'SUMMARY').slice(0, 1);
  if (el.shadowRoot !== null) return [...el.shadowRoot.childNodes];
  if (el instanceof HTMLSlotElement) {
    const filled = el.assignedNodes({ flatten: true });
    if (filled.length > 0) return filled;
  }
  return [...el.childNodes];
}

/** Where a child is painted among its siblings: positioned ones by their `z-index`, the others first. */
function layer(node: Node): number {
  if (!(node instanceof Element)) return 0;
  const cs = getComputedStyle(node);
  if (cs.position === 'static') return 0;
  const z = Number(cs.zIndex);
  return Number.isNaN(z) || z === 0 ? 0.5 : z;
}

function draw(sheet: Sheet, node: Node, whole: Box): string {
  if (node instanceof Text) {
    const parent = node.parentElement;
    return parent === null ? '' : textOf(sheet, node, getComputedStyle(parent));
  }
  if (!(node instanceof Element) || UNSEEN.has(node.tagName)) return '';
  if (node.hasAttribute(NO_PICTURE)) return '';
  const cs = getComputedStyle(node);
  const opacity = Number(cs.opacity);
  if (cs.display === 'none' || opacity === 0) return '';
  const children = (): string =>
    shown(node)
      .map((child, i) => ({ child, i, z: layer(child) }))
      .toSorted((a, b) => a.z - b.z || a.i - b.i)
      .map(({ child }) => draw(sheet, child, whole))
      .join('');
  if (cs.display === 'contents') return children();

  const rect = node.getBoundingClientRect();
  // The background of the page's root covers the whole picture, as it covers the whole window
  const isRoot = node === document.documentElement || node === document.body;
  const box: Box = isRoot
    ? whole
    : { x: rect.left - sheet.left, y: rect.top - sheet.top, w: rect.width, h: rect.height };
  if (cs.transform.startsWith('matrix')) {
    const [, b = '0', c = '0'] = cs.transform.slice(cs.transform.indexOf('(') + 1).split(', ');
    if (cs.transform.startsWith('matrix3d') || px(b) !== 0 || px(c) !== 0)
      sheet.skipped.add('Rotated and skewed elements');
  }
  const radii = radiiOf(cs, box);
  let out = cs.visibility === 'visible' ? boxOf(sheet, cs, box, radii) : '';

  const replaced = cs.visibility === 'visible' ? replacedOf(sheet, node, cs, box) : undefined;
  if (cs.contentVisibility === 'hidden') return out;
  let inside = replaced ?? markerOf(sheet, node, cs, box) + children();
  const clips =
    cs.overflowX !== 'visible' || (replaced !== undefined && radii.some(([a]) => a > 0));
  if (clips && inside !== '' && !isRoot) {
    const id = sheet.nextId();
    const edge = px(cs.borderTopWidth);
    sheet.defs.push(
      `<clipPath id="${id}">${shape(grow(box, -edge), inset(radii, edge))}/></clipPath>`,
    );
    inside = `<g clip-path="url(#${id})">${inside}</g>`;
  }
  out += inside;
  if (out === '') return '';
  return opacity < 1 ? `<g opacity="${n(opacity)}">${out}</g>` : out;
}

const asDataUrl = (blob: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () =>
      resolve(typeof reader.result === 'string' ? reader.result : ''),
    );
    reader.addEventListener('error', () => reject(new Error('unreadable')));
    reader.readAsDataURL(blob);
  });

/** Puts the images in as data URLs: a file that points at the page's files shows nothing elsewhere. */
async function loadImages(sheet: Sheet, svg: string): Promise<string> {
  const urls = await Promise.all(
    sheet.images.map(async (url) => {
      if (url.startsWith('data:')) return url;
      try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(String(response.status));
        return await asDataUrl(await response.blob());
      } catch {
        sheet.skipped.add('Images that could not be read');
        return url;
      }
    }),
  );
  // oxlint-disable-next-line no-control-regex -- the marks that `imageRef` left
  return svg.replaceAll(/\u0000(?<at>\d+)\u0000/gu, (_, at: string) => esc(urls[Number(at)] ?? ''));
}

export type Vector = { svg: string; skipped: Skipped[] };

/**
 * The part `area` of the page (in the window's coordinates) as an SVG document, on `backdrop` if given.
 * With `root`, only that element and what is in it.
 */
export async function toVector(
  area: Box,
  backdrop?: string,
  root: Element = document.documentElement,
): Promise<Vector> {
  let ids = 0;
  const sheet: Sheet = {
    left: area.x,
    top: area.y,
    defs: [],
    images: [],
    skipped: new Set(),
    nextId: () => `s${String((ids += 1))}`,
  };
  const whole = { x: 0, y: 0, w: area.w, h: area.h };
  const body = withRealPseudo(root, () => draw(sheet, root, whole));
  const size = `width="${n(area.w)}" height="${n(area.h)}" viewBox="0 0 ${n(area.w)} ${n(area.h)}"`;
  const defs = sheet.defs.length === 0 ? '' : `<defs>${sheet.defs.join('')}</defs>`;
  const back =
    backdrop === undefined
      ? ''
      : `<rect width="${n(area.w)}" height="${n(area.h)}" fill="${esc(backdrop)}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${size}>${defs}${back}${body}</svg>`;
  return { svg: await loadImages(sheet, svg), skipped: [...sheet.skipped].toSorted() };
}

/**
 * Prints the drawing through the browser, whose window for that also saves it as a PDF: with lines and letters that stay
 * sharp, and a text that can be searched.
 */
import { svgText, mark } from './canvas/marks';
import type { Formulas } from './draw/formulas';
import { drawSvg } from './draw/svg';
import type { Diagram } from './model';

/** A PDF page cannot be longer than 200 inches. */
const MOST = 200 * 96;

/** A document with a sheet for each page of the drawing, as large as what is on it. */
export function printed(diagram: Diagram, name: string, formulas?: Formulas): string {
  const sheets = diagram.pages.map((page, i) => {
    const background = page.background ?? '#ffffff';
    const svg = drawSvg(diagram, { page: i, background, formulas });
    const [width = 1, height = 1] = ['width', 'height'].map((side) =>
      Number(new RegExp(`^<svg[^>]* ${side}="(?<size>[\\d.]+)"`, 'u').exec(svg)?.groups?.['size']),
    );
    const scale = Math.min(1, MOST / Math.max(width, height));
    // Rounded up, or a part of a pixel would go to a sheet of its own
    const [wide, high] = [width, height].map((side) => `${String(Math.ceil(side * scale))}px`);
    return {
      style: `@page p${String(i)}{size:${wide ?? ''} ${high ?? ''};margin:0}#p${String(i)}{page:p${String(i)};width:${wide ?? ''};height:${high ?? ''}}`,
      body: `<div id="p${String(i)}">${svg}</div>`,
    };
  });
  return [
    '<!doctype html><html><head><meta charset="utf-8">',
    svgText(mark('title', {}, [name])),
    '<style>body{margin:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}',
    'div{overflow:hidden;break-after:page}div:last-child{break-after:auto}',
    'svg{display:block;width:100%;height:100%}',
    ...sheets.map(({ style }) => style),
    '</style></head><body>',
    ...sheets.map(({ body }) => body),
    '</body></html>',
  ].join('');
}

/** Opens the browser's window for printing. */
export function printDiagram(diagram: Diagram, name: string, formulas?: Formulas): void {
  const page = document;
  // oxlint-disable-next-line react/iframe-missing-sandbox -- nothing in it is from elsewhere, and a sandbox would keep it from printing
  const frame = page.createElement('iframe');
  // Not `hidden`: Firefox prints nothing then
  frame.style.cssText = 'position:fixed;inset:auto 0 0 auto;width:0;height:0;border:0';
  frame.ariaHidden = 'true';
  frame.srcdoc = printed(diagram, name, formulas);
  frame.addEventListener('load', () => {
    const view = frame.contentWindow;
    view?.addEventListener('afterprint', () => frame.remove());
    view?.print();
  });
  page.body.append(frame);
}

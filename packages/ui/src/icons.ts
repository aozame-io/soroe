/** Inline SVG icons (no icon font, no extra requests), drawn for Soroe on a 16×16 grid. */
import { cx } from './dom';

import s from './icons.module.css';

/** The two that the list of a select draws by itself, without the drawings of all others. */
export const CHECK = '<path d="m3 8.5 3 3 7-7"/>';
export const CHEVRON = '<path d="m6 4 4 4-4 4"/>';

const ICONS = {
  search: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/>',
  zoomIn: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3M5 7h4M7 5v4"/>',
  zoomOut: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3M5 7h4"/>',
  zoomReset: '<path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.5H5"/>',
  grid: '<path d="M2 2h12v12H2zM6 2v12M10 2v12M2 6h12M2 10h12"/>',
  outline:
    '<rect x="2" y="2" width="12" height="12" stroke-dasharray="2 2"/><rect x="5" y="5" width="6" height="6"/>',
  reload: '<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.5H11"/>',
  external: '<path d="M9 2.5h4.5V7M13.5 2.5 7 9M11.5 9.5v4h-9v-9h4"/>',
  link: '<path d="M6.5 9.5 9.5 6.5M7 4.5l1-1a2.8 2.8 0 0 1 4 4l-1 1M9 11.5l-1 1a2.8 2.8 0 0 1-4-4l1-1"/>',
  expand: '<path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/>',
  panel: '<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M2 10h12"/>',
  panelRight: '<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M10 2v12"/>',
  compare: '<path d="M8 1.5v13M6 3H2.5v10H6M10 3h3.5v10H10"/><path d="M4 8h1M11 8h1"/>',
  sidebar: '<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M6 2v12"/>',
  rotate:
    '<rect x="4" y="2" width="8" height="12" rx="1"/><path d="M1.5 8a6.5 6.5 0 0 0 2.5 5M14.5 8A6.5 6.5 0 0 0 12 3"/>',
  ratio: '<rect x="1.5" y="3.5" width="13" height="9" rx="1"/><path d="M4 8V6h2M12 8v2h-2"/>',
  device:
    '<path d="M3 10.5v-7h10V6M1.5 10.5h7v2h-6z"/><rect x="10.5" y="7.5" width="4" height="6.5" rx="1"/>',
  turn: '<ellipse cx="8" cy="8" rx="6.5" ry="2.8"/><path d="M8 1.5c1.6 0 2.8 2.9 2.8 6.5S9.6 14.5 8 14.5 5.2 11.6 5.2 8 6.4 1.5 8 1.5Z"/>',
  angle: '<path d="M3 2.5v11h11M3 8a5.5 5.5 0 0 1 5.5 5.5M3 13.5l8-8"/>',
  undo: '<path d="M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H7"/>',
  chevron: CHEVRON,
  chevrons: '<path d="m3.5 4 4 4-4 4M8.5 4l4 4-4 4"/>',
  up: '<path d="m4 10 4-4 4 4"/>',
  play: '<path d="M4.5 2.8v10.4L13 8Z"/>',
  stop: '<rect x="5.5" y="5.5" width="5" height="5" rx=".5" fill="currentColor"/>',
  back: '<path d="m10 4-4 4 4 4"/>',
  folder: '<path d="M2 4.5V12.5h12V5.5H8L6.5 4H2Z"/>',
  component: '<path d="M8 1.5 14 5v6l-6 3.5L2 11V5Z"/><path d="M2 5l6 3.5L14 5M8 8.5v6"/>',
  story: '<path d="M4 2h6l3 3v9H4z"/><path d="M10 2v3h3"/>',
  docs: '<path d="M3 2.5h7l3 3v8H3z"/><path d="M5.5 7h5M5.5 9.5h5M5.5 12h3"/>',
  test: '<path d="M6 2h4M6.5 2v4.5L3 13a1 1 0 0 0 .9 1.5h8.2A1 1 0 0 0 13 13L9.5 6.5V2"/><path d="M4.5 10.5h7"/>',
  reset: '<path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2.5v2.5H5"/>',
  clear: '<path d="M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5"/>',
  globe:
    '<circle cx="8" cy="8" r="6"/><path d="M2 8h12M8 2c-2 2.2-2 9.8 0 12M8 2c2 2.2 2 9.8 0 12"/>',
  copy: '<rect x="5" y="5" width="8.5" height="8.5" rx="1"/><path d="M3 10.5V2.5h8"/>',
  ruler: '<path d="m2 11 9-9 3 3-9 9z"/><path d="m5 8 1.5 1.5M7 6l1 1M9 4l1.5 1.5M4 10l.8.8"/>',
  eyedropper:
    '<path d="m9 4.5 2.5 2.5L6 12.5l-3 1 1-3z"/><path d="m8 3.5 4.5 4.5M10.2 5.8l2-2a1.2 1.2 0 0 0-1.7-1.7L8.5 4"/>',
  pointer: '<path d="M4 2.5v10l2.6-2.4 1.9 4 1.7-.8-1.9-3.9h3.5z"/>',
  palette:
    '<path d="M8 2a6 6 0 1 0 0 12c1 0 1.4-.7 1-1.5-.5-1 .1-2 1.2-2H12a2 2 0 0 0 2-2A6 6 0 0 0 8 2Z"/><circle cx="5" cy="7" r=".8"/><circle cx="7.5" cy="4.8" r=".8"/><circle cx="10.5" cy="5.5" r=".8"/>',
  viewport: '<rect x="4" y="1.5" width="8" height="13" rx="1.5"/><path d="M7 12.5h2"/>',
  eye: '<path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z"/><circle cx="8" cy="8" r="2"/>',
  eyeOff:
    '<path d="M2 2l12 12M6.6 3.7A6 6 0 0 1 8 3.5C12 3.5 14.5 8 14.5 8a11 11 0 0 1-1.8 2.4M10.1 10.1A3 3 0 0 1 5.9 5.9M4.2 4.9C2.5 6.1 1.5 8 1.5 8S4 12.5 8 12.5c1 0 1.9-.2 2.7-.6"/>',
  location:
    '<path d="M8 14.5S3 10 3 6.5a5 5 0 0 1 10 0C13 10 8 14.5 8 14.5Z"/><circle cx="8" cy="6.5" r="1.5"/>',
  filter: '<path d="M2 3.5h12l-4.5 5.5v4.5l-3-1.5v-3z"/>',
  ellipsis: '<path d="M3.5 8h.01M8 8h.01M12.5 8h.01" stroke-width="2"/>',
  close: '<path d="m4 4 8 8M12 4l-8 8"/>',
  cog: '<path d="M6.7 3.3 6.9 1.3H9.1L9.3 3.3 11.5 4.5 13.2 3.8 14.3 5.6 12.7 6.7V9.3L14.3 10.4 13.2 12.2 11.5 11.5 9.3 12.7 9.1 14.7H6.9L6.7 12.7 4.5 11.5 2.8 12.2 1.7 10.4 3.3 9.3V6.7L1.7 5.6 2.8 3.8 4.5 4.5Z"/><circle cx="8" cy="8" r="2"/>',
  sun: '<circle cx="8" cy="8" r="3"/><path d="M8 1v1.5M8 13.5V15M1 8h1.5M13.5 8H15M3 3l1 1M12 12l1 1M3 13l1-1M12 4l1-1"/>',
  moon: '<path d="M13.5 9.5A5.5 5.5 0 1 1 6.5 2.5a4.5 4.5 0 0 0 7 7Z"/>',
  editor: '<path d="m10.5 2.5 3 3-8 8h-3v-3z"/><path d="m9 4 3 3"/>',
  plus: '<path d="M8 3v10M3 8h10"/>',
  minus: '<path d="M3 8h10"/>',
  check: CHECK,
  pass: '<circle cx="8" cy="8" r="6"/><path d="m5.5 8.2 1.8 1.8 3.2-3.5"/>',
  fail: '<circle cx="8" cy="8" r="6"/><path d="m6 6 4 4M10 6l-4 4"/>',
  info: '<circle cx="8" cy="8" r="6"/><path d="M8 7.3v3.4M8 5.1v.1"/>',
  warn: '<path d="M8 2.2 14.2 13H1.8Z"/><path d="M8 6.5v3M8 11.3v.1"/>',
  added: '<path d="M8 4.5v7M4.5 8h7"/>',
  modified: '<circle cx="8" cy="8" r="2.5" fill="currentColor"/>',
  affected: '<circle cx="8" cy="8" r="2.5"/>',
  design: '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 6h11M6 6v7.5"/>',
} as const;

/** What is drawn inside the `<svg>` of an icon. */
export const iconPaths = (name: IconRef): string =>
  typeof name === 'string' ? ICONS[name] : name.svg;

const SVG_NS = 'http://www.w3.org/2000/svg';

export type IconName = keyof typeof ICONS;
/** Every icon, for the catalog. */
const namesOf = (): IconName[] =>
  Object.keys(ICONS).filter((name): name is IconName => name in ICONS);
/** Marked, so that an app that never lists the icons does not get them all. */
export const ICON_NAMES = /* @__PURE__ */ namesOf();
/** A built-in icon by name, or `{ svg }`: inner SVG markup (paths) drawn in a 16×16 view box. */
export type IconRef = IconName | { svg: string };
/** The sizes are tokens (`--soroe-icon-*`). */
export type IconSize = 's' | 'm' | 'l';

export const icon = (name: IconRef, size?: IconSize): SVGSVGElement =>
  drawIcon(iconPaths(name), size);

/** An icon from what is inside its `<svg>`. */
export function drawIcon(markup: string, size: IconSize = 'm'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attrs: Record<string, string> = {
    class: cx(s['icon'], s[`is-${size}`]) ?? '',
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 'var(--soroe-icon-stroke, 1.3)',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  svg.innerHTML = markup;
  return svg;
}

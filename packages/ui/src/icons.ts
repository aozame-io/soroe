/** The icons by name, as DOM: for addons, and for what of Soroe's screens is not JSX. */
// oxlint-disable-next-line import/no-namespace -- 使う絵を並べるため。束ねるときは、使ったものだけが残る
import * as d from '#icons/drawings';

import { cx } from './dom';

import s from './icons.module.css';

/** As `@soroe/icons` draws: the closed shapes, up to the last `Z`, take the fill of the theme. */
function path(line: string): string {
  const end = line.lastIndexOf('Z') + 1;
  const shapes = `<path d="${line.slice(0, end)}" fill="currentColor" fill-opacity="var(--soroe-icon-tone, 0)" fill-rule="evenodd"/>`;
  return `${end > 0 ? shapes : ''}${end < line.length ? `<path d="${line.slice(end)}"/>` : ''}`;
}
/** The two that the list of a select draws by itself, without the drawings of all others. */
export const CHECK = /* @__PURE__ */ path(d.check);
export const CHEVRON = /* @__PURE__ */ path(d.chevronRight);

/** The names that addons use, and the icons of @soroe/icons they stand for. */
const ICONS = {
  search: d.search,
  zoomIn: d.zoomIn,
  zoomOut: d.zoomOut,
  zoomReset: d.reset,
  grid: d.grid,
  outline: d.squareDashed,
  reload: d.reload,
  external: d.external,
  link: d.link,
  expand: d.expand,
  panel: d.panelBottom,
  panelRight: d.panelRight,
  compare: d.compare,
  sidebar: d.panelLeft,
  rotate: d.rotateDevice,
  ratio: d.aspectRatio,
  device: d.devices,
  turn: d.rotate3d,
  angle: d.angle,
  undo: d.undo,
  chevron: d.chevronRight,
  chevrons: d.chevronsRight,
  up: d.chevronUp,
  play: d.play,
  stop: d.stop,
  back: d.chevronLeft,
  folder: d.folder,
  component: d.component,
  story: d.file,
  docs: d.fileText,
  test: d.flask,
  reset: d.reset,
  clear: d.trash,
  globe: d.globe,
  language: d.language,
  copy: d.copy,
  ruler: d.ruler,
  eyedropper: d.eyedropper,
  pointer: d.pointer,
  palette: d.palette,
  viewport: d.smartphone,
  eye: d.eye,
  eyeOff: d.eyeOff,
  location: d.mapPin,
  filter: d.filter,
  ellipsis: d.ellipsis,
  close: d.close,
  cog: d.settings,
  sun: d.sun,
  moon: d.moon,
  editor: d.pencil,
  plus: d.plus,
  minus: d.minus,
  check: d.check,
  pass: d.circleCheck,
  fail: d.circleX,
  info: d.info,
  warn: d.warning,
  added: d.plus,
  modified: d.dot,
  affected: d.ring,
  design: d.layout,
} as const;

/** What is drawn inside the `<svg>` of an icon. */
export const iconPaths = (name: IconRef): string =>
  typeof name === 'string' ? path(ICONS[name]) : name.svg;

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
    'stroke-linecap': 'var(--soroe-icon-cap, round)',
    'stroke-linejoin': 'var(--soroe-icon-join, round)',
    'aria-hidden': 'true',
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  svg.innerHTML = markup;
  return svg;
}

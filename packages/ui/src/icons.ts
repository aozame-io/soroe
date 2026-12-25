/** The icons by name, as DOM: for addons, and for what of Soroe's screens is not JSX. */
// oxlint-disable import/no-namespace -- 使う絵を並べるため。束ねるときは、使ったものだけが残る
import * as d from '#icons/drawings';
import * as f from '#icons/drawings/solid';
// oxlint-enable import/no-namespace

import { cx } from './dom';

import s from './icons.module.css';

const IN_SOLID = 'var(--soroe-icon-solid, 0)';

/**
 * The closed shapes of a drawing, up to its last `Z`, and then its lines. As in `@soroe/icons`, what a
 * theme changes is in `style` and the attributes have the look without a theme.
 */
function paths(drawing: string, tone: [plain: string, themed?: string], seen = ''): string {
  const end = drawing.lastIndexOf('Z') + 1;
  const [plain, themed] = tone;
  const look = [themed === undefined ? '' : `fill-opacity:${themed}`, seen].filter(Boolean);
  const hidden = seen === SEEN_IN_SOLID ? ' opacity="0"' : '';
  const shapes = `<path d="${drawing.slice(0, end)}" fill="currentColor" fill-opacity="${plain}" fill-rule="evenodd"${hidden}${style(look)}/>`;
  const lines = `<path d="${drawing.slice(end)}"${hidden}${style(seen === '' ? [] : [seen])}/>`;
  return `${end > 0 ? shapes : ''}${end < drawing.length ? lines : ''}`;
}
const style = (parts: string[]): string => (parts.length > 0 ? ` style="${parts.join(';')}"` : '');
const SEEN_IN_SOLID = `opacity:${IN_SOLID}`;

/**
 * What is inside the `<svg>` of an icon, as `@soroe/icons` draws it: the shapes take the fill of the
 * theme, and in a solid theme `filled` is seen in place of `line`, where the icon has such a drawing.
 */
function iconMarkup(line: string, filled?: string): string {
  const tone: [string, string] = ['0', `max(var(--soroe-icon-tone, 0), ${IN_SOLID})`];
  return filled === undefined
    ? paths(line, tone)
    : `${paths(line, tone, `opacity:calc(1 - ${IN_SOLID})`)}${paths(filled, ['1'], SEEN_IN_SOLID)}`;
}
/** A drawing of `@soroe/icons` as an icon for a button or a tool: `drawing(pin, solidPin)`. */
export const drawing = (line: string, filled?: string): { svg: string } => ({
  svg: iconMarkup(line, filled),
});
/** The two that the list of a select draws by itself, without the drawings of all others. */
export const CHECK = /* @__PURE__ */ iconMarkup(d.check);
export const CHEVRON = /* @__PURE__ */ iconMarkup(d.chevronRight);

/** The line drawing of an icon, and the one for a solid theme where it has one. */
type Drawings = readonly [line: string, filled?: string];

/** The names that addons use, and the icons of @soroe/icons they stand for. */
const ICONS = {
  search: [d.search, f.search],
  zoomIn: [d.zoomIn, f.zoomIn],
  zoomOut: [d.zoomOut, f.zoomOut],
  zoomReset: [d.reset],
  grid: [d.grid, f.grid],
  outline: [d.squareDashed],
  reload: [d.reload],
  external: [d.external],
  link: [d.link],
  expand: [d.expand],
  panel: [d.panelBottom, f.panelBottom],
  panelRight: [d.panelRight, f.panelRight],
  compare: [d.compare],
  sidebar: [d.panelLeft, f.panelLeft],
  rotate: [d.rotateDevice],
  ratio: [d.aspectRatio, f.aspectRatio],
  device: [d.devices],
  turn: [d.rotate3d, f.rotate3d],
  angle: [d.angle],
  undo: [d.undo],
  chevron: [d.chevronRight],
  chevrons: [d.chevronsRight],
  up: [d.chevronUp],
  play: [d.play],
  stop: [d.stop],
  back: [d.chevronLeft],
  folder: [d.folder],
  component: [d.component, f.component],
  story: [d.file, f.file],
  docs: [d.fileText, f.fileText],
  test: [d.flask, f.flask],
  reset: [d.reset],
  clear: [d.trash, f.trash],
  globe: [d.globe, f.globe],
  language: [d.language],
  copy: [d.copy],
  ruler: [d.ruler, f.ruler],
  eyedropper: [d.eyedropper],
  pointer: [d.pointer],
  palette: [d.palette, f.palette],
  viewport: [d.smartphone, f.smartphone],
  eye: [d.eye],
  eyeOff: [d.eyeOff],
  location: [d.mapPin, f.mapPin],
  filter: [d.filter],
  ellipsis: [d.ellipsis],
  close: [d.close],
  cog: [d.settings],
  sun: [d.sun],
  moon: [d.moon],
  editor: [d.pencil],
  plus: [d.plus],
  minus: [d.minus],
  check: [d.check],
  pass: [d.circleCheck, f.circleCheck],
  fail: [d.circleX, f.circleX],
  info: [d.info, f.info],
  warn: [d.warning, f.warning],
  added: [d.plus],
  modified: [d.dot, f.dot],
  affected: [d.ring],
  design: [d.layout, f.layout],
} as const satisfies Record<string, Drawings>;

/** What is drawn inside the `<svg>` of an icon. */
export function iconPaths(name: IconRef): string {
  if (typeof name !== 'string') return name.svg;
  const drawings: Drawings = ICONS[name];
  return iconMarkup(...drawings);
}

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
    // Without the stylesheet. With it, `.icon` has the line, heavier in a solid theme
    'stroke-width': 'var(--soroe-icon-stroke, 1.3)',
    'stroke-linecap': 'var(--soroe-icon-cap, round)',
    'stroke-linejoin': 'var(--soroe-icon-join, round)',
    'aria-hidden': 'true',
  };
  Object.entries(attrs).forEach(([k, v]) => {
    svg.setAttribute(k, v);
  });
  svg.innerHTML = markup;
  return svg;
}

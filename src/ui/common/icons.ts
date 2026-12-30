/**
 * The icons that Soroe's screens and its addons call by name, and the parts that take such a name.
 * The drawings are Najimu's (`#ui/drawings`); which one stands for a story or for the docs is decided here.
 */
import {
  drawing,
  icon as drawIcon,
  toolButton as drawToolButton,
  toolMenu as drawToolMenu,
  type Child,
  type IconDrawing,
  type IconSize,
} from '#ui';
// oxlint-disable import/no-namespace -- 使う絵を並べるため。束ねるときは、使ったものだけが残る
import * as d from '#ui/drawings';
import * as f from '#ui/drawingsSolid';
// oxlint-enable import/no-namespace

/** The line drawing of an icon, and the one for a solid theme where it has one. */
type Drawings = readonly [line: string, filled?: string];

/** The names that addons use, and the icons they stand for. */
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

export type IconName = keyof typeof ICONS;
/** A built-in icon by name, or `{ svg }`: inner SVG markup (paths) drawn in a 16×16 view box. */
export type IconRef = IconName | IconDrawing;

function drawingOf(ref: IconRef): IconDrawing {
  if (typeof ref !== 'string') return ref;
  const drawings: Drawings = ICONS[ref];
  return drawing(...drawings);
}

export const icon = (ref: IconRef, size?: IconSize): SVGSVGElement =>
  drawIcon(drawingOf(ref), size);

/** What a part of Najimu takes, with an icon that may be called by its name. */
type Named<Options> = Omit<Options, 'icon'> & { icon: IconRef };

type ButtonOptions = Named<Parameters<typeof drawToolButton>[0]>;
type MenuOptions = Named<Parameters<typeof drawToolMenu>[0]> & {
  /** @deprecated Since 0.1.0, pass it after the object: `toolMenu({ icon, label, items, onToggle }, footer)`. */
  footer?: Node | null | undefined;
};

const warned = new Set<string>();
/** Tells once how to rewrite a call from before 0.1.0: a toolbar is drawn again and again. */
function warnOldCall(message: string): void {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[soroe] ${message}`);
}

// The deprecated form comes first: TypeScript reports the errors of a call against the last one.
/** @deprecated Since 0.1.0, pass one object: `toolButton({ icon, label, onClick, pressed, disabled })`. */
export function toolButton(
  icon: IconRef,
  title: string,
  onClick: () => void,
  pressed?: boolean,
  disabled?: boolean,
): HTMLButtonElement;
/** A toolbar button with only an icon. Leave `pressed` out for one that is not on or off. */
export function toolButton(options: ButtonOptions): HTMLButtonElement;
export function toolButton(
  first: IconRef | ButtonOptions,
  label = '',
  onClick?: () => void,
  pressed = false,
  disabled = false,
): HTMLButtonElement {
  if (typeof first === 'string' || 'svg' in first) {
    warnOldCall(
      'toolButton(icon, title, onClick, pressed, disabled) is deprecated. Pass one object: toolButton({ icon, label, onClick, pressed, disabled })',
    );
    const run = (): void => {
      onClick?.();
    };
    return drawToolButton({ icon: drawingOf(first), label, onClick: run, pressed, disabled });
  }
  return drawToolButton({ ...first, icon: drawingOf(first.icon) });
}

export type MenuItem = MenuOptions['items'][number];

/** A toolbar button that opens a list of checkboxes. `children` come below them. */
export function toolMenu(
  // oxlint-disable-next-line typescript/no-deprecated -- 0.0.5 の書き方も受けるため
  { icon: ref, footer, ...options }: MenuOptions,
  ...children: Child[]
): HTMLElement {
  if (footer !== undefined)
    warnOldCall(
      'The footer option of toolMenu is deprecated. Pass it after the object: toolMenu({ icon, label, items, onToggle }, footer)',
    );
  return drawToolMenu({ ...options, icon: drawingOf(ref) }, footer, ...children);
}

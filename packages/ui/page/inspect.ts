import { contrastOf } from './contrast';
/**
 * Inspect: hovering an element shows the styles a designer or reviewer asks about (font, colors,
 * contrast, spacing, the CSS variables in use), like the tooltip of the DevTools element picker.
 */
import { type BoxSides, createHoverOverlay, formatSides, type HoverOverlay, px } from './overlay';
import { sayWith, type PageToolOptions, type Say } from './say';
import { variablesOf } from './variables';

const MAX_VARIABLES = 8;
const MAX_CLASSES = 3;

function styled(style: Partial<CSSStyleDeclaration>, ...children: (string | Node)[]): HTMLElement {
  const el = document.createElement('span');
  Object.assign(el.style, style);
  el.append(...children);
  return el;
}

/** Colors the browser can paint, to show a swatch next to them. */
const isColor = (value: string): boolean => CSS.supports('color', value);

function valueNode(value: string): Node {
  if (!isColor(value)) return document.createTextNode(value);
  const swatch = styled({
    display: 'inline-block',
    width: '9px',
    height: '9px',
    marginRight: '5px',
    background: value,
    border: '1px solid rgb(255 255 255 / 60%)',
  });
  return styled({}, swatch, value);
}

function selectorOf(el: Element): string {
  const id = el.id === '' ? '' : `#${el.id}`;
  const classes = [...el.classList];
  const more = classes.length > MAX_CLASSES ? '…' : '';
  const shown = classes.slice(0, MAX_CLASSES).map((c) => `.${c}`);
  return `${el.tagName.toLowerCase()}${id}${shown.join('')}${more}`;
}

function contrastText(el: Element): string | undefined {
  const contrast = contrastOf(el, getComputedStyle(probe()).color);
  if (contrast === undefined) return undefined;
  // Rounded down, so that 4.49 does not read as a passing 4.5
  const ratio = (Math.floor(contrast.ratio * 100) / 100).toFixed(2);
  return `${ratio} ${contrast.level === undefined ? '✕ AA' : `✓ ${contrast.level}`}`;
}

let canvasColor: HTMLElement | undefined;
/** An element whose color is the page's default background in its current color scheme. */
function probe(): HTMLElement {
  canvasColor ??= styled({ display: 'none', color: 'Canvas' });
  if (!canvasColor.isConnected) document.documentElement.append(canvasColor);
  return canvasColor;
}

function labelOf(media: (query: string) => MediaQueryList, say: Say) {
  return (el: Element, boxes: BoxSides): Node => {
    const cs = getComputedStyle(el);
    const { width, height } = el.getBoundingClientRect();
    const contrast = contrastText(el);
    const variables = variablesOf(el, media);
    const rows: [name: string, value: Node | string][] = [
      ['font', `${cs.fontSize}/${cs.lineHeight} ${cs.fontWeight} ${cs.fontFamily}`],
      ['color', valueNode(cs.color)],
      ['background', valueNode(cs.backgroundColor)],
      ...(contrast === undefined ? [] : [[say('Contrast'), contrast] satisfies [string, string]]),
      ['margin', formatSides(boxes.margin)],
      ['border', formatSides(boxes.border)],
      ['padding', formatSides(boxes.padding)],
      ...(cs.display.includes('flex') || cs.display.includes('grid')
        ? [['gap', `${cs.gap} (${cs.display})`] satisfies [string, string]]
        : []),
      ...variables
        .slice(0, MAX_VARIABLES)
        .map(({ name, value }): [string, Node] => [name, valueNode(value)]),
    ];
    const grid = styled({ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '1px 10px' });
    rows.forEach(([name, value]) => {
      grid.append(
        styled({ opacity: '0.7' }, name),
        styled({ maxWidth: '27em', overflow: 'hidden', textOverflow: 'ellipsis' }, value),
      );
    });
    const rest = variables.length - MAX_VARIABLES;
    if (rest > 0) grid.append(styled({ opacity: '0.7' }, `+${String(rest)} var()`));
    return styled(
      { display: 'grid', gap: '4px' },
      styled({ fontWeight: '700' }, `${selectorOf(el)}  ${px(width)} × ${px(height)}`),
      grid,
    );
  };
}

/** `media` is the browser's own `matchMedia`. */
export function createInspector(
  media: (query: string) => MediaQueryList,
  say: Say = sayWith(),
): HoverOverlay {
  const overlay = createHoverOverlay({ name: 'soroeInspect', label: labelOf(media, say) });
  return {
    ...overlay,
    disable: () => {
      overlay.disable();
      canvasColor?.remove();
    },
  };
}

/**
 * Shows the styles of the element under the pointer: its font, colors, contrast, spacing and the CSS
 * variables it uses. Returns what ends it.
 */
export function inspectPage({ words }: PageToolOptions = {}): () => void {
  const inspector = createInspector((query) => globalThis.matchMedia(query), sayWith(words));
  inspector.enable();
  return inspector.disable;
}

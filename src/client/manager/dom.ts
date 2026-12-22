type Child = Node | string | number | null | undefined | false | Child[];
type AttrValue = string | number | boolean | null | undefined;
type Handler = (event: Event) => void;
export type Attrs = Record<string, AttrValue | Handler>;

function setProp(
  el: HTMLElement,
  key: string,
  value: Exclude<AttrValue, null | undefined | false>,
): void {
  if (
    key === 'value' &&
    (el instanceof HTMLInputElement ||
      el instanceof HTMLTextAreaElement ||
      el instanceof HTMLSelectElement)
  ) {
    el.value = String(value);
  } else if (key === 'checked' && el instanceof HTMLInputElement) {
    el.checked = value === true;
  } else if (key === 'selected' && el instanceof HTMLOptionElement) {
    el.selected = value === true;
  } else {
    el.setAttribute(key, value === true ? '' : String(value));
  }
}

/** Tiny hyperscript helper. `on*` props become listeners, everything else attributes. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === undefined || v === null || v === false) continue;
    if (typeof v === 'function') {
      if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    } else setProp(el, k, v);
  }
  append(el, children);
  return el;
}

function append(el: HTMLElement, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : String(c));
  }
}

/** Finds an element the manager's HTML is guaranteed to contain. */
export function mustFind(sel: string, root: ParentNode = document): HTMLElement {
  const el = root.querySelector(sel);
  if (!(el instanceof HTMLElement)) throw new Error(`Missing element: ${sel}`);
  return el;
}

/** Value of the form control that fired `event`, or '' for anything else. */
export function valueOf(event: Event): string {
  const t = event.target;
  return t instanceof HTMLInputElement ||
    t instanceof HTMLSelectElement ||
    t instanceof HTMLTextAreaElement
    ? t.value
    : '';
}

export function checkedOf(event: Event): boolean {
  return event.target instanceof HTMLInputElement && event.target.checked;
}

/** Inline SVG icons (no icon font, no extra requests). */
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
  sidebar: '<rect x="2" y="2" width="12" height="12" rx="1"/><path d="M6 2v12"/>',
  rotate:
    '<rect x="4" y="2" width="8" height="12" rx="1"/><path d="M1.5 8a6.5 6.5 0 0 0 2.5 5M14.5 8A6.5 6.5 0 0 0 12 3"/>',
  chevron: '<path d="m6 4 4 4-4 4"/>',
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
  check: '<path d="m3 8.5 3 3 7-7"/>',
  pass: '<circle cx="8" cy="8" r="6"/><path d="m5.5 8.2 1.8 1.8 3.2-3.5"/>',
  fail: '<circle cx="8" cy="8" r="6"/><path d="m6 6 4 4M10 6l-4 4"/>',
  warn: '<path d="M8 2.2 14.2 13H1.8Z"/><path d="M8 6.5v3M8 11.3v.1"/>',
  added: '<path d="M8 4.5v7M4.5 8h7"/>',
  modified: '<circle cx="8" cy="8" r="2.5" fill="currentColor"/>',
  affected: '<circle cx="8" cy="8" r="2.5"/>',
  design: '<rect x="2.5" y="2.5" width="11" height="11" rx="1.5"/><path d="M2.5 6h11M6 6v7.5"/>',
} as const;

const SVG_NS = 'http://www.w3.org/2000/svg';

export type IconName = keyof typeof ICONS;

/** A built-in icon by name, or `{ svg }`: inner SVG markup (paths) drawn in a 16×16 view box. */
export function icon(name: IconName | { svg: string }, size = 18): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attrs: Record<string, string> = {
    class: 'soroe-icon',
    width: String(size),
    height: String(size),
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.3',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  svg.innerHTML = typeof name === 'string' ? ICONS[name] : name.svg;
  return svg;
}

export function debounce<A extends unknown[]>(
  fn: (...a: A) => void,
  ms: number,
): (...a: A) => void {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: A) => {
    clearTimeout(t);
    t = setTimeout(() => {
      fn(...a);
    }, ms);
  };
}

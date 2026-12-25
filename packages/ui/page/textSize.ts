/**
 * Shows the text at the size a reader chose. Devices do this in two ways:
 *
 * - `textScale`: the browser starts from another font size than 16px (Chrome's font size setting).
 *   What is written in `rem`, `em`, `%` or a keyword follows; `px` does not.
 * - `textZoom`: the browser enlarges all text, `px` included (Firefox and in-app browsers on Android).
 *
 * A page cannot set either, so the font sizes in its styles are rewritten, each where it is written:
 * the cascade, states such as `:hover` and later changes go on working. All is put back when turned off.
 */
import type { Conditions } from './mediaQuery';
import { styleRoots } from './styleSheets';

/** How much the sizes on the root element grow. It is not inherited, so other elements see 1. */
const ROOT_SCALE = '--soroe-text-scale';
const OWN_STYLE = 'data-soroe-text-size';

/** How much smaller than its font size Chrome draws buttons and fields (13.3333px at 16px). */
const CONTROLS_SMALLER = 2.6667;

/**
 * Keywords: in px at the usual 16px, and as a share of any other font size, as Chrome counts them.
 * Below 16px Chrome rounds them to whole pixels, so there they can be up to 1px off.
 */
const KEYWORDS: Record<string, readonly [px: number, share: number]> = {
  'xx-small': [9, 0.6],
  'x-small': [10, 0.75],
  small: [13, 0.89],
  medium: [16, 1],
  initial: [16, 1],
  large: [18, 1.2],
  'x-large': [24, 1.5],
  'xx-large': [32, 2],
  'xxx-large': [48, 3],
};

const LENGTH = /(?<![\w#.-])(?<n>\d*\.?\d+)(?<unit>%|[a-z]+)/giu;
const RELATIVE = /^(?:%|r?em)$/iu;
/** Units that the reader's setting leaves alone, unless it enlarges all text. */
const FIXED = /^(?:px|pt|pc|in|cm|mm|q|[sld]?v(?:w|h|i|b|min|max)|cq(?:w|h|i|b|min|max))$/iu;
const VARIABLE = /var\(\s*(?<name>--[\w-]+)\s*(?:,(?<fallback>[^()]*))?\)/gu;

const MAX_DEPTH = 5;

/** What an element gives for a CSS variable; empty when it has none. */
export type ReadVariable = (name: string) => string;

function withoutVariables(value: string, read: ReadVariable, depth = 0): string {
  if (depth === MAX_DEPTH || !value.includes('var(')) return value;
  const next = value.replaceAll(VARIABLE, (_whole, name: string, fallback: string | undefined) => {
    const found = read(name).trim();
    return found === '' ? (fallback ?? '') : found;
  });
  return withoutVariables(next, read, depth + 1);
}

export type TextRule = {
  /** Whether it applies to the root element, whose relative sizes start from the browser's. */
  root: boolean;
  read: ReadVariable;
};

/** `value` of a `font-size` or `line-height` for the reader's setting; the same when it does not matter. */
export function scaleSize(value: string, by: Conditions, { root, read }: TextRule): string {
  const factor = by.textZoom ?? by.textScale ?? 1;
  const all = by.textZoom !== undefined;
  const keyword = KEYWORDS[value.toLowerCase()];
  if (keyword !== undefined) {
    const [px, share] = keyword;
    return `${String(factor * (all ? px : 16 * share))}px`;
  }
  const onRoot = `var(${ROOT_SCALE}, 1)`;
  // The same as 100%, which can be multiplied. The rule may be for other elements too
  if (root && (value === 'inherit' || value === 'unset')) return `calc(100% * ${onRoot})`;

  const scaleLengths = (text: string): string =>
    text.replaceAll(LENGTH, (whole, _n: string, unit: string) => {
      if (root && RELATIVE.test(unit)) return `calc(${whole} * ${onRoot})`;
      return all && FIXED.test(unit) ? `calc(${whole} * ${String(factor)})` : whole;
    });
  if (!value.includes('var(')) return scaleLengths(value);

  const known = withoutVariables(value, read);
  const units = [...known.matchAll(LENGTH)].map((m) => m.groups?.['unit'] ?? '');
  const relative = units.some((unit) => RELATIVE.test(unit));
  const fixed = all && units.some((unit) => FIXED.test(unit));
  // The variable stays in place where it can: another element may give it another value
  if (fixed && !relative) return `calc((${value}) * ${String(factor)})`;
  if (fixed) return scaleLengths(known);
  return root && relative ? `calc((${value}) * ${onRoot})` : value;
}

const PROPERTIES = ['font-size', 'line-height'] as const;
type Written = { original: string; priority: string; ours: string };
type Rewritten = Partial<Record<(typeof PROPERTIES)[number], Written>>;

function rewrite(
  style: CSSStyleDeclaration,
  before: Rewritten | undefined,
  next: (value: string, property: string) => string,
): Rewritten | undefined {
  const record: Rewritten = { ...before };
  PROPERTIES.forEach((property) => {
    const now = style.getPropertyValue(property);
    if (now === '') return;
    const known = before?.[property];
    // Something else than what was put there: the page changed it since
    const own = known?.ours === now ? known : undefined;
    const original = own?.original ?? now;
    const priority = style.getPropertyPriority(property);
    const wanted = next(original, property);
    if (wanted === original && own === undefined) return;
    if (wanted !== now) style.setProperty(property, wanted, priority);
    record[property] = { original, priority, ours: style.getPropertyValue(property) };
  });
  return Object.keys(record).length === 0 ? undefined : record;
}

function putBack(style: CSSStyleDeclaration, record: Rewritten): void {
  PROPERTIES.forEach((property) => {
    const written = record[property];
    if (written !== undefined && style.getPropertyValue(property) === written.ours)
      style.setProperty(property, written.original, written.priority);
  });
}

const readFrom =
  (el: Element): ReadVariable =>
  (name) =>
    getComputedStyle(el).getPropertyValue(name);

const hasStyle = (el: Element): el is HTMLElement | SVGElement =>
  el instanceof HTMLElement || el instanceof SVGElement;

/** Changes the text sizes of the page. `rule` is called for each style rule, `page` for the rest. */
export function createTextSizer() {
  const html = document.documentElement;
  // Held strongly while in use, as the lists of the media queries are
  const rules = new Map<CSSStyleDeclaration, Rewritten>();
  /** Styles written on elements. Restored by walking the page, so that gone elements can be freed. */
  let inline = new WeakMap<Element, Rewritten>();
  let current: Conditions = {};
  let own: HTMLStyleElement | undefined;

  const isOn = (): boolean => current.textScale !== undefined || current.textZoom !== undefined;

  const rewriteElement = (el: Element): void => {
    if (!hasStyle(el) || (el !== html && current.textZoom === undefined)) return;
    const record = rewrite(el.style, inline.get(el), (value, property) =>
      property === 'line-height' && current.textZoom === undefined
        ? value
        : scaleSize(value, current, { root: el === html, read: readFrom(el) }),
    );
    if (record !== undefined) inline.set(el, record);
  };

  // Inline styles change with the component's state
  const observer = new MutationObserver((records) => {
    records.forEach(({ type, target, addedNodes }) => {
      if (type === 'attributes' && target instanceof Element) rewriteElement(target);
      addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        rewriteElement(node);
        node.querySelectorAll('[style]').forEach((el) => {
          rewriteElement(el);
        });
      });
    });
  });

  /** What the browser gives where the page says nothing: in the first layer, so that any rule wins. */
  const ownCss = (): string => {
    const { textScale, textZoom } = current;
    const controls =
      textZoom === undefined
        ? 16 * (textScale ?? 1) - CONTROLS_SMALLER
        : (16 - CONTROLS_SMALLER) * textZoom;
    return `@property ${ROOT_SCALE} { syntax: '<number>'; inherits: false; initial-value: 1 }
@layer { :where(html) { ${ROOT_SCALE}: ${String(textZoom ?? textScale)}; font-size: calc(100% * var(${ROOT_SCALE})) }
:where(button, input, select, textarea) { font-size: ${String(controls)}px } }`;
  };

  const restore = (): void => {
    observer.disconnect();
    own?.remove();
    own = undefined;
    rules.forEach((record, style) => {
      putBack(style, record);
    });
    rules.clear();
    styleRoots().forEach((root) => {
      root.querySelectorAll('[style]').forEach((el) => {
        const record = inline.get(el);
        if (record !== undefined && hasStyle(el)) putBack(el.style, record);
      });
    });
    inline = new WeakMap();
  };

  return {
    isOn,
    set(rendering: Conditions): void {
      // Each way changes other styles, so the next one starts from what the page wrote
      restore();
      current = rendering;
    },
    /** Styles the page already has; called again when more of them arrive. */
    page(): void {
      if (!isOn()) return;
      if (own === undefined) {
        own = document.createElement('style');
        own.setAttribute(OWN_STYLE, '');
      }
      const css = ownCss();
      if (own.textContent !== css) own.textContent = css;
      if (!own.isConnected) document.head.prepend(own);
      rewriteElement(html);
      (current.textZoom === undefined ? [] : styleRoots()).forEach((root) => {
        root.querySelectorAll('[style]').forEach((el) => {
          rewriteElement(el);
        });
        observer.observe(root, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['style'],
        });
      });
    },
    /** `selector` is missing for declarations nested in a rule. */
    rule(style: CSSStyleDeclaration, selector: string | undefined): void {
      if (!isOn()) return;
      if (
        style.getPropertyValue('font-size') === '' &&
        style.getPropertyValue('line-height') === ''
      )
        return;
      const record = rewrite(style, rules.get(style), (value, property) => {
        if (property === 'line-height' && current.textZoom === undefined) return value;
        return scaleSize(value, current, {
          root: property === 'font-size' && matchesRoot(html, selector),
          read: readFrom(value.includes('var(') ? (firstMatch(selector) ?? html) : html),
        });
      });
      if (record !== undefined) rules.set(style, record);
    },
    ownsSheet: (sheet: CSSStyleSheet): boolean => own !== undefined && sheet.ownerNode === own,
  };
}

function matchesRoot(html: Element, selector: string | undefined): boolean {
  try {
    return selector !== undefined && html.matches(selector);
  } catch {
    return false;
  }
}

/** An element the rule is for, to read its variables from. */
function firstMatch(selector: string | undefined): Element | undefined {
  try {
    return selector === undefined ? undefined : (document.querySelector(selector) ?? undefined);
  } catch {
    return undefined;
  }
}

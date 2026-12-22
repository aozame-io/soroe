/** The CSS variables of the project that hold a color. */
import { toRgba, type Rgba } from '../devtools/contrast';
import { innerRules, rulesOf, sheetsOf, styleRoots } from '../devtools/styleSheets';
import { sameColor } from './color';

/** Set by Tailwind for its own use, and by Soroe for the parts of docs pages. */
const NOT_OF_THE_PROJECT = /^--(?:tw|soroe)-/u;

const declared = (style: CSSStyleDeclaration): string[] =>
  Array.from({ length: style.length }, (_, i) => style.item(i));

const namesIn = (rules: CSSRule[]): string[] =>
  rules.flatMap((rule) => [
    ...(rule instanceof CSSStyleRule ? declared(rule.style).filter((p) => p.startsWith('--')) : []),
    ...namesIn(innerRules(rule)),
  ]);

/** Names of the variables whose value on `el` is `color`, in the order they are declared. */
export function variablesWith(color: Rgba, el: Element): string[] {
  const names = styleRoots().flatMap((root) =>
    sheetsOf(root).flatMap((sheet) => namesIn(rulesOf(sheet))),
  );
  const computed = getComputedStyle(el);
  // The browser works out `light-dark()` and `currentColor` where the color is used
  const probe = document.createElement('span');
  probe.style.display = 'none';
  el.append(probe);
  const shown = getComputedStyle(probe);
  const has = (name: string): boolean => {
    const value = computed.getPropertyValue(name).trim();
    if (value === '' || !CSS.supports('color', value)) return false;
    probe.style.color = value;
    const own = toRgba(shown.color);
    return own !== undefined && sameColor(own, color);
  };
  const found = [...new Set(names)].filter((name) => !NOT_OF_THE_PROJECT.test(name) && has(name));
  probe.remove();
  return found;
}

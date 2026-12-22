/** The CSS variables an element uses: those named by the rules that match it, with their values. */
import { innerRules, rulesOf, sheetsOf } from './styleSheets';

const VAR = /var\(\s*(?<name>--[\w-]+)/gu;
/** Set by Tailwind for its own use, not by the project. */
const INTERNAL = '--tw-';
/** Definitions of other variables (`--a: var(--b)`) are not a use of `--b` by the element. */
const DEFINITION = /(?:^|;)\s*--[\w-]+:[^;]*/gu;

const namesIn = (css: string): string[] =>
  [...css.replaceAll(DEFINITION, '').matchAll(VAR)].flatMap((m) => m.groups?.['name'] ?? []);

/** A nested selector (`&:hover`, `.icon`) as one that stands on its own. */
export function absoluteSelector(selector: string, parent: string | undefined): string {
  if (parent === undefined) return selector;
  return selector.includes('&')
    ? selector.replaceAll('&', `:is(${parent})`)
    : `:is(${parent}) :is(${selector})`;
}

function matches(el: Element, selector: string): boolean {
  try {
    return el.matches(selector);
  } catch {
    return false; // a selector `matches()` does not take
  }
}

type Media = (query: string) => { matches: boolean };

function collect(el: Element, rules: CSSRule[], media: Media, parent?: string): string[] {
  return rules.flatMap((rule) => {
    if (rule instanceof CSSStyleRule) {
      const selector = absoluteSelector(rule.selectorText, parent);
      const own = matches(el, selector) ? namesIn(rule.style.cssText) : [];
      return [...own, ...collect(el, innerRules(rule), media, selector)];
    }
    if (rule instanceof CSSMediaRule && !media(rule.media.mediaText).matches) return [];
    return collect(el, innerRules(rule), media, parent);
  });
}

/** `media` evaluates the media queries as they stand in the style sheets. */
export function variablesOf(el: Element, media: Media): { name: string; value: string }[] {
  const root = el.getRootNode();
  const sheets = el.isConnected ? sheetsOf(root instanceof ShadowRoot ? root : document) : [];
  const names = [
    ...sheets.flatMap((sheet) => collect(el, rulesOf(sheet), media)),
    ...namesIn(el.getAttribute('style') ?? ''),
  ];
  const computed = getComputedStyle(el);
  return [...new Set(names)]
    .filter((name) => !name.startsWith(INTERNAL))
    .map((name) => ({ name, value: computed.getPropertyValue(name).trim() }))
    .filter(({ value }) => value !== '');
}

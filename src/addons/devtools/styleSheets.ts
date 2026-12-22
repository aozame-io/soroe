/** Goes through the style sheets of the page: the document's, and those of open shadow roots. */

/** The document and every open shadow root in it. */
export function styleRoots(root: Document | ShadowRoot = document): (Document | ShadowRoot)[] {
  const inner = [...root.querySelectorAll('*')].flatMap((el) =>
    el.shadowRoot === null ? [] : styleRoots(el.shadowRoot),
  );
  return [root, ...inner];
}

export const sheetsOf = (root: Document | ShadowRoot): CSSStyleSheet[] => [
  ...root.styleSheets,
  ...root.adoptedStyleSheets,
];

/** The rules of a sheet, or none when it comes from another origin (the browser hides those). */
export function rulesOf(sheet: CSSStyleSheet): CSSRule[] {
  try {
    return [...sheet.cssRules];
  } catch {
    return [];
  }
}

/** The rules inside a rule (`@media`, `@layer`, `@supports`, nested styles). */
export const innerRules = (rule: CSSRule): CSSRule[] =>
  rule instanceof CSSGroupingRule || rule instanceof CSSStyleRule ? [...rule.cssRules] : [];

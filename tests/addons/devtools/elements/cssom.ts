/**
 * Style sheets for the tests of the Elements panel. happy-dom reads no `@layer`, `@import` or nested
 * rules, and has no `CSSRuleList`, so the sheets are put together here from classes with the browser's names.
 */
type Media = { mediaText: string };

class CSSRuleList extends Array<CSSRule> {}
class CSSRuleBase {
  parentStyleSheet: Sheet | null = null;
  cssRules: CSSRuleList;
  constructor(rules: readonly CSSRuleBase[] = []) {
    this.cssRules = CSSRuleList.from(rules as unknown as CSSRule[]);
  }
  into(sheet: Sheet): void {
    this.parentStyleSheet = sheet;
    this.cssRules.forEach((rule) => {
      (rule as unknown as CSSRuleBase).into(sheet);
    });
  }
}
function styleOf(css: string): CSSStyleDeclaration {
  const { style } = document.createElement('i');
  style.cssText = css;
  return style;
}
class CSSStyleRule extends CSSRuleBase {
  style: CSSStyleDeclaration;
  readonly selectorText: string;
  constructor(selectorText: string, css: string, rules: readonly CSSRuleBase[]) {
    super(rules);
    this.selectorText = selectorText;
    this.style = styleOf(css);
  }
}
class CSSNestedDeclarations extends CSSRuleBase {
  style: CSSStyleDeclaration;
  constructor(css: string) {
    super();
    this.style = styleOf(css);
  }
}
class CSSMediaRule extends CSSRuleBase {
  media: Media;
  constructor(mediaText: string, rules: readonly CSSRuleBase[]) {
    super(rules);
    this.media = { mediaText };
  }
}
class WithCondition extends CSSRuleBase {
  readonly conditionText: string;
  constructor(conditionText: string, rules: readonly CSSRuleBase[]) {
    super(rules);
    this.conditionText = conditionText;
  }
}
class CSSSupportsRule extends WithCondition {}
class CSSContainerRule extends WithCondition {}
class CSSLayerBlockRule extends CSSRuleBase {
  readonly name: string;
  constructor(name: string, rules: readonly CSSRuleBase[]) {
    super(rules);
    this.name = name;
  }
}
class CSSLayerStatementRule extends CSSRuleBase {
  readonly nameList: string[];
  constructor(nameList: string[]) {
    super();
    this.nameList = nameList;
  }
}
class CSSKeyframesRule extends CSSRuleBase {}
class CSSImportRule extends CSSRuleBase {
  readonly styleSheet: Sheet | null;
  readonly layerName: string | null;
  constructor(styleSheet: Sheet | null, layerName: string | null) {
    super();
    this.styleSheet = styleSheet;
    this.layerName = layerName;
  }
}

export type Sheet = {
  cssRules: CSSRule[];
  disabled: boolean;
  media: Media;
  href: string | null;
  parentStyleSheet: Sheet | null;
};

export const css = {
  rule: (selector: string, text: string, ...inside: CSSRuleBase[]) =>
    new CSSStyleRule(selector, text, inside),
  declarations: (text: string) => new CSSNestedDeclarations(text),
  media: (query: string, ...inside: CSSRuleBase[]) => new CSSMediaRule(query, inside),
  supports: (condition: string, ...inside: CSSRuleBase[]) => new CSSSupportsRule(condition, inside),
  container: (condition: string, ...inside: CSSRuleBase[]) =>
    new CSSContainerRule(condition, inside),
  layer: (name: string, ...inside: CSSRuleBase[]) => new CSSLayerBlockRule(name, inside),
  layers: (...names: string[]) => new CSSLayerStatementRule(names),
  keyframes: () => new CSSKeyframesRule(),
  imported: (sheet: Sheet | null, layer: string | null = null) => new CSSImportRule(sheet, layer),
};

export function sheetOf(rules: readonly CSSRuleBase[], more: Partial<Sheet> = {}): Sheet {
  const sheet: Sheet = {
    cssRules: rules as unknown as CSSRule[],
    disabled: false,
    media: { mediaText: '' },
    href: null,
    parentStyleSheet: null,
    ...more,
  };
  rules.forEach((rule) => {
    rule.into(sheet);
    if (rule instanceof CSSImportRule && rule.styleSheet !== null)
      rule.styleSheet.parentStyleSheet = sheet;
  });
  return sheet;
}

/** Takes the place of the page's style sheets, or of those of a shadow root. */
export function useSheets(sheets: readonly Sheet[], root: Document | ShadowRoot = document): void {
  Object.defineProperty(root, 'styleSheets', { value: sheets, configurable: true });
  Object.defineProperty(root, 'adoptedStyleSheets', {
    value: [],
    configurable: true,
    writable: true,
  });
}

const NO_VALUES = /\b(?:wrong|24p)\b/u;

/** The browser's names for the classes above, and a `CSS.supports` that turns `wrong` down. */
export function installCssom(): void {
  Object.assign(globalThis, { CSSRuleList, CSSStyleRule, CSSMediaRule, CSSImportRule });
  const { style } = document.createElement('i');
  const supports = (prop: string, value?: string): boolean =>
    value === undefined
      ? !NO_VALUES.test(prop)
      : prop.replaceAll(/-(?<c>[a-z])/gu, (_, c: string) => c.toUpperCase()) in style &&
        !NO_VALUES.test(value);
  const escape = (text: string): string => text;
  Object.defineProperty(globalThis, 'CSS', { value: { supports, escape }, configurable: true });
}

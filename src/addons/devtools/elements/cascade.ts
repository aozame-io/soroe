/**
 * The rules that style an element, the strongest first. A page can ask the browser whether a selector
 * matches, but not which rule wins, so layers, specificity and order are weighed here.
 */
import { compareSpecificity, type Specificity, specificityOf, splitOutside } from './specificity';

export type MatchMedia = (query: string) => { matches: boolean };

/** A rule with declarations, and where it stands. */
export type PlacedRule = {
  rule: CSSRule;
  style: CSSStyleDeclaration;
  /** As written: a nested one with its `&`. */
  selector: string;
  /** With the selectors around it in place of `&`. */
  full: string;
  context: string[];
  source: string;
  /** The place of its layer at each level. A rule outside of layers comes last. */
  layer: readonly number[];
  /** Whether its conditions hold now. */
  on: boolean;
  /** In an `@container`, whose size nothing tells: it may not hold. */
  unsure: boolean;
};

export type MatchedRule = PlacedRule & { specificity: Specificity };

type Around = Pick<PlacedRule, 'context' | 'source' | 'layer' | 'on' | 'unsure'> & {
  selector?: string;
  /** The selector as written, for declarations that stand between nested rules. */
  written?: string;
  scope?: string;
};

const ruleName = (rule: CSSRule): string => rule.constructor.name;

const hasStyle = (rule: CSSRule): rule is CSSRule & { style: CSSStyleDeclaration } =>
  'style' in rule;
const innerRules = (rule: CSSRule): CSSRule[] =>
  'cssRules' in rule && rule.cssRules instanceof CSSRuleList ? [...rule.cssRules] : [];

const readRules = (sheet: CSSStyleSheet): CSSRule[] => {
  try {
    return [...sheet.cssRules];
  } catch {
    return []; // from another origin
  }
};

/** `&` stands for the rule around; without one the selector is for what is inside of it. */
function resolved(selector: string, around: string | undefined): string {
  if (around === undefined) return selector;
  return splitOutside(selector, ',')
    .map((one) =>
      one.includes('&') ? one.replaceAll('&', `:is(${around})`) : `:is(${around}) ${one}`,
    )
    .join(', ');
}

/** The places of the layers in the order in which their names come up. */
function createLayers(): (inside: readonly number[], name: string) => number[] {
  const places = new Map<string, number>();
  const counts = new Map<string, number>();
  let unnamed = 0;
  return (inside, name) => {
    const names = name === '' ? [`(${String((unnamed += 1))})`] : name.split('.');
    const path = [...inside];
    names.forEach((part) => {
      const parent = path.join('.');
      const key = `${parent}/${part}`;
      const place = places.get(key) ?? counts.get(parent) ?? 0;
      if (!places.has(key)) {
        places.set(key, place);
        counts.set(parent, place + 1);
      }
      path.push(place);
    });
    return path;
  };
}

function sourceOf(sheet: CSSStyleSheet): string {
  const name = sheet.href?.split(/[?#]/u)[0]?.split('/').at(-1);
  return name === undefined || name === '' ? '<style>' : decodeURIComponent(name);
}

const mediaHolds = (media: MediaList, matchMedia: MatchMedia): boolean =>
  media.mediaText === '' || matchMedia(media.mediaText).matches;

/** All rules of `sheets` with declarations, in order. */
export function placedRules(
  sheets: readonly CSSStyleSheet[],
  matchMedia: MatchMedia,
): PlacedRule[] {
  const layerIn = createLayers();
  const ofSheet = (sheet: CSSStyleSheet, around: Omit<Around, 'source'>): PlacedRule[] =>
    sheet.disabled
      ? []
      : readRules(sheet).flatMap((rule) =>
          ofRule(rule, {
            ...around,
            on: around.on && mediaHolds(sheet.media, matchMedia),
            source: sourceOf(sheet),
          }),
        );

  const ofRule = (rule: CSSRule, around: Around): PlacedRule[] => {
    const within = (more: Partial<Around>, words?: string): PlacedRule[] => {
      const next: Around = {
        ...around,
        ...more,
        context: words === undefined ? around.context : [...around.context, words],
      };
      return innerRules(rule).flatMap((inner) => ofRule(inner, next));
    };
    const { context, source, layer, on, unsure } = around;
    if (rule instanceof CSSStyleRule) {
      const full = resolved(rule.selectorText, around.selector);
      const own = { rule, style: rule.style, selector: rule.selectorText, full };
      return [
        { ...own, context, source, layer, on, unsure },
        ...within({ selector: full, written: rule.selectorText }),
      ];
    }
    if (rule instanceof CSSImportRule) {
      if (rule.styleSheet === null) return [];
      const name = 'layerName' in rule ? rule.layerName : null;
      return ofSheet(rule.styleSheet, {
        ...around,
        layer: name === null ? layer : layerIn(layer, name),
      });
    }
    if (rule instanceof CSSMediaRule)
      return within(
        { on: on && mediaHolds(rule.media, matchMedia) },
        `@media ${rule.media.mediaText}`,
      );
    switch (ruleName(rule)) {
      case 'CSSSupportsRule': {
        const condition = 'conditionText' in rule ? String(rule.conditionText) : '';
        return within({ on: on && CSS.supports(condition) }, `@supports ${condition}`);
      }
      case 'CSSContainerRule': {
        const condition = 'conditionText' in rule ? String(rule.conditionText) : '';
        return within({ unsure: true }, `@container ${condition}`);
      }
      case 'CSSLayerStatementRule': {
        // Only sets the order
        if ('nameList' in rule && Array.isArray(rule.nameList))
          rule.nameList.forEach((name) => {
            layerIn(layer, String(name));
          });
        return [];
      }
      case 'CSSLayerBlockRule': {
        const name = 'name' in rule ? String(rule.name) : '';
        return within({ layer: layerIn(layer, name) }, `@layer ${name}`.trim());
      }
      case 'CSSNestedDeclarations': {
        return hasStyle(rule) && around.selector !== undefined
          ? [
              {
                rule,
                style: rule.style,
                selector: around.written ?? around.selector,
                full: around.selector,
                context,
                source,
                layer,
                on,
                unsure,
              },
            ]
          : [];
      }
      default: {
        return [];
      } // keyframes, fonts, pages
    }
  };
  return sheets.flatMap((sheet) =>
    ofSheet(sheet, { context: [], layer: [], on: true, unsure: false }),
  );
}

const matches = (el: Element, selector: string): boolean => {
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
};

/** `:host` and `:host(…)`, seen from inside the shadow root. */
function hostMatches(el: Element, selector: string): boolean {
  const { condition } = /^:host(?:\((?<condition>.+)\))?$/u.exec(selector)?.groups ?? {};
  return selector === ':host' || (condition !== undefined && matches(el, condition));
}

/** `rules` that match `el`. `asHost`: they are those of its own shadow root. */
export const matching = (
  rules: readonly PlacedRule[],
  el: Element,
  asHost = false,
): MatchedRule[] =>
  rules.flatMap((placed) => {
    if (!placed.on) return [];
    const fits = asHost ? hostMatches : matches;
    const [best] = splitOutside(placed.full, ',')
      .filter((one) => fits(el, one))
      .map(specificityOf)
      .toSorted((a, b) => compareSpecificity(b, a));
    return best === undefined ? [] : [{ ...placed, specificity: best }];
  });

/** A rule outside of every layer at some level is stronger than the layers there. */
export function compareLayers(a: readonly number[], b: readonly number[]): number {
  const at = a.findIndex((place, i) => place !== b[i]);
  if (at === -1) return b.length > a.length ? 1 : 0;
  const other = b[at];
  return other === undefined ? -1 : (a[at] ?? 0) - other;
}

/** The strongest first. The rules came in the order in which they stand. */
export const strongestFirst = <T extends MatchedRule>(rules: readonly T[]): T[] =>
  rules
    .toReversed()
    .toSorted(
      (a, b) => compareLayers(b.layer, a.layer) || compareSpecificity(b.specificity, a.specificity),
    );

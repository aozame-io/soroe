/** The rules of an element as the panel shows them: its own, then what it takes from its ancestors. */
import type { Declaration, StyleRule } from '../shared';
import {
  compareLayers,
  type MatchedRule,
  matching,
  type MatchMedia,
  placedRules,
  type PlacedRule,
  strongestFirst,
} from './cascade';
import {
  type Declared,
  declarationsOf,
  isImportant,
  longhandsOf,
  variablesIn,
} from './declarations';

/** What an element takes from the one around it, apart from variables. */
const INHERITED =
  /^(?:color|cursor|direction|font(?:-.+)?|letter-spacing|line-height|list-style(?:-.+)?|quotes|text-(?:align|align-last|indent|transform|wrap|shadow|rendering)|visibility|white-space(?:-collapse)?|word-(?:break|spacing)|overflow-wrap|hyphens|fill|stroke(?:-.+)?)$/u;

const isInherited = (prop: string): boolean => INHERITED.test(prop);

/** Of Tailwind's inner workings, and Soroe's own on the page of the preview. */
const HIDDEN = /^--(?:tw|soroe)-/u;

type Rooted = Document | ShadowRoot;

const rootOf = (el: Element): Rooted => {
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? root : document;
};
const sheetsOf = (root: Rooted): CSSStyleSheet[] => [
  ...root.styleSheets,
  ...root.adoptedStyleSheets,
];

/** The element around `el`, out of a shadow root too. */
export function parentOf(el: Element): Element | undefined {
  if (el.parentElement !== null) return el.parentElement;
  const root = el.getRootNode();
  return root instanceof ShadowRoot ? root.host : undefined;
}
const ancestorsOf = (el: Element): Element[] => {
  const parent = parentOf(el);
  return parent === undefined ? [] : [parent, ...ancestorsOf(parent)];
};

const allRoots = (root: Rooted = document): Rooted[] => [
  root,
  ...[...root.querySelectorAll('*')].flatMap((el) =>
    el.shadowRoot === null ? [] : allRoots(el.shadowRoot),
  ),
];

const topSheet = (sheet: CSSStyleSheet): CSSStyleSheet =>
  sheet.parentStyleSheet === null ? sheet : topSheet(sheet.parentStyleSheet);

/** Whether a save of the style sheet, or a change in the page, has not put another in its place. */
export const isOnPage = (rule: CSSRule): boolean =>
  rule.parentStyleSheet !== null &&
  allRoots().some((root) => {
    const sheet = rule.parentStyleSheet;
    return sheet !== null && sheetsOf(root).includes(topSheet(sheet));
  });

export const allRules = (matchMedia: MatchMedia): PlacedRule[] =>
  allRoots().flatMap((root) => placedRules(sheetsOf(root), matchMedia));

/** A rule or a `style` attribute that styles the element, or one around it. */
type Source = {
  /** Undefined: a `style` attribute. */
  rule?: MatchedRule | undefined;
  /** What has the attribute. */
  el: Element;
  from?: Element | undefined;
  declared: Declared[];
};

export type StyleParts = {
  ruleId: (source: Source) => string;
  editOf: (style: CSSStyleDeclaration, prop: string) => string | undefined;
  nameOf: (el: Element) => string;
  matchMedia: MatchMedia;
};

const styleOf = (el: Element): CSSStyleDeclaration | undefined =>
  el instanceof HTMLElement || el instanceof SVGElement ? el.style : undefined;

/** Which declarations of the sources lose, each as `source/prop`. The nearest sources come first. */
function losers(sources: readonly Source[]): Set<string> {
  const lost = new Set<string>();
  const taken = new Set<string>();
  /** The element's own come before those of the one around it, whatever is important there. */
  const nearest = Map.groupBy(
    sources.map((source, at) => ({ source, at })),
    ({ source }) => source.from ?? source.el,
  );
  nearest.forEach((group) => {
    const inline = group.filter(({ source }) => source.rule === undefined);
    const rules = group.filter(({ source }) => source.rule !== undefined);
    const weigh = (important: boolean): void => {
      // Among important ones the first layer wins, and those outside of layers come last
      const ordered = important
        ? rules.toSorted((a, b) =>
            compareLayers(a.source.rule?.layer ?? [], b.source.rule?.layer ?? []),
          )
        : rules;
      [...inline, ...ordered].forEach(({ source, at }) => {
        source.declared
          .filter(([, value]) => isImportant(value) === important)
          .toReversed()
          .forEach(([prop]) => {
            const names = longhandsOf(prop);
            if (names.every((name) => taken.has(name))) lost.add(`${String(at)}/${prop}`);
            if (source.rule?.unsure !== true)
              names.forEach((name) => {
                taken.add(name);
              });
          });
      });
    };
    weigh(true);
    weigh(false);
  });
  return lost;
}

/** `known` and all that their values name in turn. */
function reached(known: ReadonlySet<string>, values: ReadonlyMap<string, string[]>): Set<string> {
  const next = new Set([
    ...known,
    ...[...known].flatMap((name) => (values.get(name) ?? []).flatMap(variablesIn)),
  ]);
  return next.size === known.size ? next : reached(next, values);
}

function sourcesOf(el: Element, matchMedia: MatchMedia): Source[] {
  const byRoot = new Map<Rooted, PlacedRule[]>();
  const rulesIn = (root: Rooted): PlacedRule[] => {
    const known = byRoot.get(root) ?? placedRules(sheetsOf(root), matchMedia);
    byRoot.set(root, known);
    return known;
  };
  return [el, ...ancestorsOf(el)].flatMap((at): Source[] => {
    const from = at === el ? undefined : at;
    const inside = at.shadowRoot === null ? [] : matching(rulesIn(at.shadowRoot), at, true);
    const rules = [
      // What the page says about a host is stronger than what the host says about itself
      ...strongestFirst(matching(rulesIn(rootOf(at)), at)),
      ...strongestFirst(inside),
    ];
    const style = styleOf(at);
    const written = rules.map((rule): Source => ({
      el: at,
      from,
      rule,
      declared: declarationsOf(rule.style),
    }));
    const own: Source[] =
      style === undefined ? [] : [{ el: at, from, declared: declarationsOf(style) }];
    own.push(...written);
    return own;
  });
}

export function rulesFor(el: Element, parts: StyleParts): StyleRule[] {
  const all = sourcesOf(el, parts.matchMedia);
  /** What stands on the element itself, and of what is around it the properties that `keep` names. */
  const only = (keep: (prop: string) => boolean): Source[] =>
    all.map(({ el: at, rule, from, declared }) => ({
      el: at,
      rule,
      from,
      declared: from === undefined ? declared : declared.filter(([prop]) => keep(prop)),
    }));
  // Of the variables around it only those that something here uses: a theme can have hundreds
  const values = new Map<string, string[]>();
  all.forEach(({ declared }) => {
    declared.forEach(([prop, value]) => {
      if (prop.startsWith('--')) values.set(prop, [...(values.get(prop) ?? []), value]);
    });
  });
  const used = reached(
    new Set(
      only(isInherited).flatMap(({ declared }) =>
        declared.flatMap(([, value]) => variablesIn(value)),
      ),
    ),
    values,
  );
  const sources = only((prop) => isInherited(prop) || used.has(prop));
  const lost = losers(sources);
  return sources.flatMap((source, at): StyleRule[] => {
    const { rule, from, declared } = source;
    // The element's own attribute is there even when it is empty, to add to
    if (declared.length === 0 && (rule !== undefined || from !== undefined)) return [];
    const style = rule?.style ?? styleOf(source.el);
    return [
      {
        id: parts.ruleId(source),
        selector: rule?.selector,
        context: rule?.context ?? [],
        source: rule?.source ?? '',
        from: from === undefined ? undefined : parts.nameOf(from),
        declarations: declared.map(([prop, value]): Declaration => ({
          prop,
          value,
          over: lost.has(`${String(at)}/${prop}`),
          edit: style === undefined ? undefined : parts.editOf(style, prop),
        })),
      },
    ];
  });
}

/** The CSS variables that have a value at `el`, to choose from. */
export function variablesAt(el: Element, matchMedia: MatchMedia): string[] {
  const computed = getComputedStyle(el);
  const names = allRules(matchMedia).flatMap(({ style }) =>
    Array.from({ length: style.length }, (_, i) => style.item(i)).filter(
      (name) => name.startsWith('--') && !HIDDEN.test(name),
    ),
  );
  return [...new Set(names)].filter((name) => computed.getPropertyValue(name) !== '').toSorted();
}

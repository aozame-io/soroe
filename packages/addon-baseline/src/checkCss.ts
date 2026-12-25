/** The CSS features that apply to the elements of the story: declarations, functions, units, selectors, at-rules. */
import generate from 'css-tree/generator';
import parse, { type CssNode } from 'css-tree/parser';
import walk from 'css-tree/walker';

import type { Lookup } from './lookup';
import type { Cover, Use } from './shared';

/** States a rule waits for: `.button:hover` belongs to the button although nobody points at it. */
const STATES =
  /:(?:hover|focus(?:-visible|-within)?|active|visited|target|checked|disabled|enabled|open|popover-open|modal|(?:user-)?(?:in)?valid|placeholder-shown|autofill|indeterminate|fullscreen|picture-in-picture|playing|paused)(?![\w-])/gu;
const PSEUDO_ELEMENTS = /::[\w-]+(?:\([^)]*\))?/gu;
const PSEUDOS = /::?(?<name>[a-z][\w-]*)/gu;
const FUNCTION_NAMES = /(?<name>[a-z][\w-]*)\(/gu;

type Scope = { selectors: string[] | undefined; cover: Cover | undefined; atRules: string[] };

const none = (): void => undefined;
const textOf = (node: CssNode | null | undefined): string =>
  node === null || node === undefined ? '' : generate(node);
const childrenOf = (node: CssNode | null | undefined): CssNode[] => [...(node?.children ?? [])];

/** The elements a selector is about, whatever state they are in. */
export function restingSelector(selector: string): string {
  const base = selector.replaceAll(PSEUDO_ELEMENTS, '').replaceAll(STATES, '').trim();
  return base === '' || /[>+~\s(,]$/u.test(base) ? `${base}*` : base;
}

/** Nested selectors: `&` stands for the parent, and one without it is a descendant. */
const nested = (
  selectors: string[],
  parents: string[] | undefined,
  self: '&' | ':scope',
): string[] =>
  parents === undefined
    ? selectors
    : selectors.flatMap((s) =>
        parents.map((p) => (s.includes(self) ? s.replaceAll(self, `:is(${p})`) : `:is(${p}) ${s}`)),
      );

/** The index of the `}` that closes the `{` at `open`; braces in strings do not count. */
function closing(text: string, open: number): number {
  let depth = 0;
  let quote = '';
  // oxlint-disable-next-line no-restricted-syntax -- jumps over escaped letters, and stops at the bracket that closes
  for (let i = open; i < text.length; i += 1) {
    const c = text[i];
    if (c === '\\') i += 1;
    else if (quote !== '') quote = c === quote ? '' : quote;
    else if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length;
}

/**
 * css-tree reads a nested rule only when it starts with `&`: others (`.a { .b { … } }`) come as text,
 * together with what follows up to a semicolon. Returns the rule and the rest, read again.
 */
function unfold(text: string): CssNode[] {
  const open = text.indexOf('{');
  if (open === -1) return [];
  const end = closing(text, open);
  const [rule] = childrenOf(parse(text.slice(0, end + 1), { onParseError: none }));
  const [rest] = childrenOf(parse(`x{${text.slice(end + 1)}}`, { onParseError: none }));
  return [...(rule === undefined ? [] : [rule]), ...childrenOf(rest?.block)];
}

export type Matches = (selector: string) => boolean;

/** The uses in the declarations of one block, with those that an earlier one of the same property backs up. */
function declarationUses(
  declarations: CssNode[],
  selector: string,
  scope: Pick<Scope, 'cover'>,
  { has, functionKey, unitKey }: Lookup,
): Use[] {
  const uses: Use[] = [];
  const seen = new Set<string>();
  declarations.forEach(({ property = '', value }) => {
    // Custom properties are only names; prefixed ones are written for one browser on purpose
    if (property.startsWith('-') || typeof value !== 'object') return;
    const backed: Cover | undefined = seen.has(property) ? 'fallback' : undefined;
    seen.add(property);
    const code = `${property}: ${textOf(value)}`;
    const add = (key: string | undefined, cover = scope.cover): void => {
      if (key !== undefined && has(key)) uses.push({ key, code, cover, selector });
    };
    add(`css.properties.${property}`);
    const cover = scope.cover ?? backed;
    walk(value, (node) => {
      const { type, name = '', unit = '' } = node;
      if (type === 'Identifier') add(`css.properties.${property}.${name}`, cover);
      else if (type === 'Function') add(functionKey(property, name), cover);
      else if (type === 'Dimension') add(unitKey(unit), cover);
      // Syntax newer than the parser, such as `if()`: its functions by name
      else if (type === 'Raw' && typeof node.value === 'string')
        [...node.value.matchAll(FUNCTION_NAMES)].forEach((m) => {
          add(functionKey(property, m.groups?.['name'] ?? ''), cover);
        });
    });
  });
  return uses;
}

/** A `style` attribute. */
export function checkStyle(text: string, selector: string, lookup: Lookup): Use[] {
  const list = parse(text, { context: 'declarationList', onParseError: none });
  return declarationUses(childrenOf(list), selector, { cover: undefined }, lookup);
}

export function checkSheet(text: string, matches: Matches, lookup: Lookup): Use[] {
  const uses: Use[] = [];

  const own = (declarations: CssNode[], { selectors, cover, atRules }: Scope): void => {
    if (declarations.length === 0 || selectors === undefined) return;
    const live = selectors
      .map((s) => [s, restingSelector(s)] as const)
      .filter(([, s]) => matches(s));
    const [first] = live;
    if (first === undefined) return;
    live.forEach(([selector, resting]) => {
      [...selector.matchAll(PSEUDOS)].forEach((m) => {
        const key = `css.selectors.${m.groups?.['name'] ?? ''}`;
        if (lookup.has(key)) uses.push({ key, code: selector, cover, selector: resting });
      });
    });
    atRules.forEach((key) => {
      if (lookup.has(key))
        uses.push({
          key,
          code: `@${key.slice('css.at-rules.'.length).replace('.', ' ')}`,
          cover,
          selector: first[1],
        });
    });
    uses.push(...declarationUses(declarations, first[1], { cover }, lookup));
  };

  const block = (node: CssNode | null | undefined, scope: Scope): void => {
    const declarations: CssNode[] = [];
    childrenOf(node).forEach((child) => {
      if (child.type === 'Declaration') declarations.push(child);
      else visit(child, scope, declarations);
    });
    own(declarations, scope);
  };

  const atRule = ({ name = '', prelude, block: body }: CssNode, scope: Scope): void => {
    if (body === null || body === undefined) return;
    // Not about elements: animations, fonts, printed pages
    if (/^(?:-|keyframes$|font-|property$|page$|counter-style$|position-try$)/u.test(name)) return;
    if (name === 'supports') {
      // `not (…)` is where the feature is missing: nothing of it is used there
      const cover = /^\s*not\b/u.test(textOf(prelude)) ? scope.cover : 'supports';
      block(body, { ...scope, cover });
      return;
    }
    const atRules = [...scope.atRules, `css.at-rules.${name}`];
    if (name === 'media' && prelude !== null && prelude !== undefined)
      // The range syntax (`width >= 1px`) is not looked at: Bun writes `min-width` that way
      walk(prelude, ({ type, name: feature = '' }) => {
        if (type === 'Feature') atRules.push(`css.at-rules.media.${feature}`);
      });
    if (name === 'scope') {
      const root = /^\s*\((?<root>.*?)\)\s*(?:to\b|$)/u.exec(textOf(prelude))?.groups?.['root'];
      block(body, { ...scope, atRules, selectors: root === undefined ? undefined : [root] });
      return;
    }
    block(body, { ...scope, atRules });
  };

  /** `declarations`: those of the block the node is in. */
  const visit = (node: CssNode, scope: Scope, declarations: CssNode[] = []): void => {
    if (node.type === 'Raw' && typeof node.value === 'string') {
      unfold(node.value).forEach((child) => {
        if (child.type === 'Declaration') declarations.push(child);
        else visit(child, scope, declarations);
      });
    } else if (node.type === 'Atrule') atRule(node, scope);
    else if (node.type === 'Rule') {
      const { prelude } = node;
      const list = childrenOf(prelude).map(textOf);
      const inScope = scope.atRules.includes('css.at-rules.scope');
      const selectors = nested(
        // `> b, > i`: not a selector on its own, so it comes as text
        list.length === 0
          ? textOf(prelude)
              .split(',')
              .map((s) => s.trim())
          : list,
        scope.selectors,
        inScope && list.some((s) => s.includes(':scope')) ? ':scope' : '&',
      );
      block(node.block, { ...scope, selectors });
    }
  };

  const sheet = parse(text, { onParseError: none });
  childrenOf(sheet).forEach((node) => {
    visit(node, { selectors: undefined, cover: undefined, atRules: [] });
  });
  return uses;
}

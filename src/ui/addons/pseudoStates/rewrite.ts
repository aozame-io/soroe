/**
 * Selector rewriting for the pseudo-states addon. DOM-free, so it can be unit tested.
 *
 * `.btn:hover` gets two extra variants that classes can turn on:
 * - `.btn.pseudo-hover`        → the element itself carries the class (`parameters.pseudo.hover: ['.btn']`)
 * - `.pseudo-hover-all .btn`   → anything under a root that carries the class (`hover: true`)
 */
export const PSEUDO_STATES = [
  'hover',
  'active',
  'focus-visible',
  'focus-within',
  'focus',
  'visited',
  'link',
  'target',
] as const;

export type PseudoState = (typeof PSEUDO_STATES)[number];

// Longest names first, so `:focus` does not eat `:focus-visible`.
const STATE_RE = new RegExp(`:(${PSEUDO_STATES.join('|')})(?![\\w-])`, 'gu');
const NEGATED_RE = new RegExp(`:not\\([^)]*:(?:${PSEUDO_STATES.join('|')})(?![\\w-])`, 'u');

/** Splits a selector list on top-level commas (not inside `:is(a, b)` or `[attr="a,b"]`). */
export function splitSelectors(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote: string | undefined;
  let start = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner: what a sign means depends on the quote and brackets before it
  for (let i = 0; i < list.length; i += 1) {
    const c = list[i];
    if (quote !== undefined) {
      if (c === quote) quote = undefined;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '(' || c === '[') depth += 1;
    else if (c === ')' || c === ']') depth -= 1;
    else if (c === ',' && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(list.slice(start).trim());
  return out.filter((s) => s !== '');
}

export function statesIn(selector: string): PseudoState[] {
  const found = new Set<PseudoState>();
  [...selector.matchAll(STATE_RE)].forEach((m) => {
    const name = PSEUDO_STATES.find((s) => s === m[1]);
    if (name !== undefined) found.add(name);
  });
  return [...found];
}

const isCombinator = (t: string | undefined): boolean => t !== undefined && /^[>+~]$/u.test(t);

/** `a :hover` without the state would leave an empty compound; use `*` there instead. */
function fillEmptyCompounds(selector: string): string {
  const spaced = selector.replaceAll('()', '(*)').replaceAll(/\s*([>+~])\s*/gu, ' $1 ');
  const tokens = spaced
    .trim()
    .split(/\s+/u)
    .filter((t) => t !== '');
  const out = tokens.flatMap((t, i) =>
    isCombinator(t) && (i === 0 || isCombinator(tokens[i - 1])) ? ['*', t] : [t],
  );
  // A trailing combinator or descendant space (`a :hover` → `a `) needs a subject too.
  if (out.length === 0 || isCombinator(out.at(-1)) || /\s$/u.test(selector)) out.push('*');
  return out.join(' ');
}

function variants(selector: string): string[] {
  if (NEGATED_RE.test(selector)) return [];
  const states = statesIn(selector);
  if (states.length === 0) return [];
  const own = selector.replaceAll(STATE_RE, (_m, name: string) => `.pseudo-${name}`);
  const root = states.map((s) => `.pseudo-${s}-all`).join('');
  const stripped = fillEmptyCompounds(selector.replaceAll(STATE_RE, ''));
  // Nested rules (`&:hover`) keep `&` at the front so the root class lands on an ancestor.
  const under = stripped.startsWith('&') ? `:where(${root}) ${stripped}` : `${root} ${stripped}`;
  return [own, under];
}

/**
 * The selector list to add next to a rule, or `undefined` when the rule has no pseudo-state.
 * Selectors that negate a state (`:not(:hover)`) are left alone.
 */
export function rewriteSelector(selectorText: string): string | undefined {
  const extra = splitSelectors(selectorText).flatMap((s) => variants(s));
  return extra.length === 0 ? undefined : extra.join(', ');
}

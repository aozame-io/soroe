/** Object literals of a tokenized file: their members, with the ranges they take in the text. */
import { next, reads, type Tokens } from './tokens';

/** Tokens from `from` up to (not including) `to`. */
export type Range = { from: number; to: number };

export type Member = Range &
  (
    | { kind: 'prop'; key: string; value: Range }
    | { kind: 'spread'; value: Range }
    /** Shorthand, method, computed key, …: `key` when it can be read. */
    | { kind: 'other'; key: string | undefined }
  );

export type ObjectLiteral = { open: number; close: number; members: Member[] };

export function textOf({ code, list }: Tokens, { from, to }: Range): string {
  return code.slice(list[from]?.start, list[to - 1]?.end);
}

function keyAt({ list }: Tokens, i: number): string | undefined {
  const t = list[i];
  if (t?.kind === 'word') return t.text;
  // a key written with escapes is not worth reading
  return t?.kind === 'string' && !t.text.includes('\\') ? t.text.slice(1, -1) : undefined;
}

function memberOf(tokens: Tokens, range: Range): Member {
  const { from, to } = range;
  if (reads(tokens, from, '...'))
    return { ...range, kind: 'spread', value: { from: from + 1, to } };
  // `['label']: …` is the key `label`
  const computed = reads(tokens, from, '[');
  const at = computed ? from + 1 : from;
  const key = computed && tokens.list[at]?.kind !== 'string' ? undefined : keyAt(tokens, at);
  const colon = computed ? next(tokens, from) : from + 1;
  if (key !== undefined && reads(tokens, colon, ':'))
    return { ...range, kind: 'prop', key, value: { from: colon + 1, to } };
  const modifier = ['async', 'get', 'set', '*'].includes(tokens.list[from]?.text ?? '');
  return { ...range, kind: 'other', key: modifier && from + 1 < to ? undefined : key };
}

function objectAt(tokens: Tokens, open: number): ObjectLiteral {
  const close = tokens.closing.get(open) ?? open;
  const members: Member[] = [];
  let from = open + 1;
  // oxlint-disable-next-line no-restricted-syntax -- `next` jumps over what is in brackets
  for (let i = from; i <= close; i = next(tokens, i)) {
    if (i !== close && !reads(tokens, i, ',')) continue;
    if (i > from) members.push(memberOf(tokens, { from, to: i }));
    from = i + 1;
  }
  return { open, close, members };
}

/**
 * The object literal an expression is, through parentheses and `as` / `satisfies`; `undefined`
 * for any other expression.
 */
export function objectIn(tokens: Tokens, { from, to }: Range): ObjectLiteral | undefined {
  const wrapped = reads(tokens, from, '(');
  if (!wrapped && !reads(tokens, from, '{')) return undefined;
  const after = next(tokens, from);
  const cast = reads(tokens, after, 'as') || reads(tokens, after, 'satisfies');
  if (after !== to && !cast) return undefined;
  return wrapped ? objectIn(tokens, { from: from + 1, to: after - 1 }) : objectAt(tokens, from);
}

/** The members that set `key`. */
export const membersNamed = (object: ObjectLiteral, key: string): Member[] =>
  object.members.filter((m) => m.kind !== 'spread' && m.key === key);

/** Whether a member after `member` could set the same key again. */
export const mayBeOverridden = (object: ObjectLiteral, member: Member): boolean =>
  object.members.some(
    (m) =>
      m.from > member.from && (m.kind === 'spread' || (m.kind === 'other' && m.key === undefined)),
  );

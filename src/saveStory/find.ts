/** Finds a story export and its `args` in a tokenized CSF file. */
import { SaveStoryError } from './error';
import {
  mayBeOverridden,
  membersNamed,
  objectIn,
  textOf,
  type ObjectLiteral,
  type Range,
} from './objects';
import { next, reads, type Tokens } from './tokens';

export type StoryDeclaration = {
  /** The variable that holds the story (`export { Local as Primary }` renames it). */
  local: string;
  /** `: Story`, as written. */
  annotation: string;
  init: Range;
  /** The story's object: the variable's value, or the argument of `meta.story()` / `.extend()`. */
  object: ObjectLiteral | undefined;
  /** `meta.story()` without an argument: index of its `(`. */
  emptyCall: number | undefined;
  /** Index of the token after the statement. */
  end: number;
};

/** Where the story's args are: an object to edit, or what has to be written to have one. */
export type ArgsPlace =
  | { kind: 'object'; object: ObjectLiteral }
  /** No args yet; `spread` is the story the object starts from (`{ ...Primary }`). */
  | { kind: 'missing'; spread: string | undefined };

type Exported = { local: string; exported: string };

/** Local and exported names of the `export { … }` lists. */
function exportLists(tokens: Tokens): Exported[] {
  const names: Exported[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- `next` jumps over what is in brackets
  for (let i = 0; i < tokens.list.length; i = next(tokens, i)) {
    if (!reads(tokens, i, 'export', '{')) continue;
    const close = tokens.closing.get(i + 1) ?? i;
    // oxlint-disable-next-line no-restricted-syntax -- a name takes one token, or three with `as`
    for (let j = i + 2; j < close; j += 1) {
      const local = tokens.list[j]?.text ?? '';
      if (reads(tokens, j + 1, 'as')) j += 2;
      names.push({ local, exported: tokens.list[j]?.text ?? '' });
      j += 1;
    }
  }
  return names;
}

function localName(tokens: Tokens, exportName: string): string {
  const lists = exportLists(tokens);
  const local = lists.find((e) => e.exported === exportName)?.local ?? exportName;
  const other = lists.find((e) => e.local === local && e.exported !== exportName)?.exported;
  if (other !== undefined)
    throw new SaveStoryError(
      `Cannot save story ${exportName}: ${other} is the same story under another name.`,
    );
  return local;
}

/** Index of the token after the expression that starts at `from` (a declaration's value). */
function expressionEnd(tokens: Tokens, from: number): number {
  let i = from;
  // oxlint-disable-next-line no-restricted-syntax -- `next` jumps over what is in brackets
  while (i < tokens.list.length) {
    if (reads(tokens, i, ';') || reads(tokens, i, ',')) return i;
    const after = next(tokens, i);
    // Without a semicolon, the next statement starts on a new line with a word
    const [last, following] = [tokens.list[after - 1], tokens.list[after]];
    if (last === undefined || following === undefined) return after;
    const newLine = tokens.code.slice(last.end, following.start).includes('\n');
    const goesOn =
      ['as', 'satisfies', 'in', 'instanceof'].includes(following.text) ||
      (last.kind === 'punct' && ![')', ']', '}', '>'].includes(last.text));
    if (newLine && following.kind === 'word' && !goesOn) return after;
    i = after;
  }
  return i;
}

/** `meta.story(` / `Primary.extend(` around the whole value: index of its `(`. */
function factoryCall(tokens: Tokens, init: Range): number | undefined {
  let i = init.from;
  // oxlint-disable-next-line no-restricted-syntax -- steps along `a.b.c` as long as it goes on
  while (tokens.list[i]?.kind === 'word' && reads(tokens, i + 1, '.')) i += 2;
  const call = i > init.from && (reads(tokens, i, 'story', '(') || reads(tokens, i, 'extend', '('));
  if (!call) return undefined;
  const after = next(tokens, i + 1);
  const whole =
    after === init.to || reads(tokens, after, 'as') || reads(tokens, after, 'satisfies');
  return whole ? i + 1 : undefined;
}

export function findStory(tokens: Tokens, exportName: string): StoryDeclaration {
  const local = localName(tokens, exportName);
  // oxlint-disable-next-line no-restricted-syntax -- `next` jumps over what is in brackets
  for (let i = 0; i < tokens.list.length; i = next(tokens, i)) {
    const declared = ['const', 'let', 'var'].some((kind) => reads(tokens, i, kind, local));
    if (!declared) continue;
    let equals = i + 2;
    // oxlint-disable-next-line no-restricted-syntax -- as above
    while (equals < tokens.list.length && !reads(tokens, equals, '='))
      equals = next(tokens, equals);
    const init = { from: equals + 1, to: expressionEnd(tokens, equals + 1) };
    if (reads(tokens, init.to, ',')) break;
    const annotation = textOf(tokens, { from: i + 2, to: equals });
    const call = factoryCall(tokens, init);
    const emptyCall = call !== undefined && reads(tokens, call + 1, ')') ? call : undefined;
    let value: Range = init;
    if (call !== undefined) {
      const close = next(tokens, call) - 1;
      // `meta.story({ … },)`
      value = { from: call + 1, to: reads(tokens, close - 1, ',') ? close - 1 : close };
    }
    const object = emptyCall === undefined ? objectIn(tokens, value) : undefined;
    const end = reads(tokens, init.to, ';') ? init.to + 1 : init.to;
    return { local, annotation: equals === i + 2 ? '' : annotation, init, object, emptyCall, end };
  }
  throw new SaveStoryError(`Cannot save story ${exportName}: it is not declared in this file.`);
}

/** Values of the `Primary.args = …` statements. */
function assignedArgs(tokens: Tokens, { local }: StoryDeclaration, exportName: string): Range[] {
  const values: Range[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- `next` jumps over what is in brackets
  for (let i = 0; i < tokens.list.length; i = next(tokens, i)) {
    if (!reads(tokens, i, local, '.', 'args') || reads(tokens, i - 1, '.')) continue;
    if (reads(tokens, i + 3, '=')) values.push({ from: i + 4, to: expressionEnd(tokens, i + 4) });
    else if (/^[.[]$/u.test(tokens.list[i + 3]?.text ?? '') && assigns(tokens, i + 3))
      throw new SaveStoryError(
        `Cannot save story ${exportName}: other code in the file changes its args.`,
      );
  }
  return values;
}

/** Whether the member access that goes on at `i` is written to (`.args.label = …`). */
function assigns(tokens: Tokens, i: number): boolean {
  let j = i;
  // oxlint-disable-next-line no-restricted-syntax -- steps along `.a[b]` as long as it goes on
  while (reads(tokens, j, '.') || reads(tokens, j, '['))
    j = reads(tokens, j, '.') ? j + 2 : next(tokens, j);
  return reads(tokens, j, '=');
}

export function findArgs(tokens: Tokens, story: StoryDeclaration, exportName: string): ArgsPlace {
  const { object } = story;
  const own = object === undefined ? [] : membersNamed(object, 'args');
  const assigned = assignedArgs(tokens, story, exportName);
  const [member] = own;
  if (own.length + assigned.length > 1)
    throw new SaveStoryError(`Cannot save story ${exportName}: it sets its args more than once.`);
  if (object !== undefined && member !== undefined && mayBeOverridden(object, member))
    throw new SaveStoryError(
      `Cannot save story ${exportName}: a spread in the story could override its args.`,
    );
  const value = member?.kind === 'prop' ? member.value : assigned[0];
  if (value === undefined && member === undefined) {
    const spreads = object?.members.filter((m) => m.kind === 'spread') ?? [];
    const [spread] = spreads;
    if (spread === undefined) return { kind: 'missing', spread: undefined };
    const name = textOf(tokens, spread.value);
    if (spreads.length > 1 || !/^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u.test(name))
      throw new SaveStoryError(
        `Cannot save story ${exportName}: its args come from a spread that cannot be read.`,
      );
    return { kind: 'missing', spread: name };
  }
  const args = value === undefined ? undefined : objectIn(tokens, value);
  if (args === undefined)
    throw new SaveStoryError(
      `Cannot save story ${exportName}: its args are not an object written in the story itself (a constant shared with other stories, for example).`,
    );
  return { kind: 'object', object: args };
}

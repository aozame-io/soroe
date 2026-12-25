/** Storybook's "Update story": writes new values for a story's args to its file. */
import type { Args } from '../types';
import { SaveStoryError } from './error';
import { findArgs, findStory, type StoryDeclaration } from './find';
import { mayBeOverridden, membersNamed, type ObjectLiteral } from './objects';
import { printKey, printValue, styleOf, type Style } from './print';
import {
  addMembers,
  apply,
  endOf,
  indentAt,
  insertArgs,
  printArgs,
  printProp,
  read,
  startOf,
  type Edit,
} from './textEdits';
import { next, reads, type Tokens } from './tokens';

/** Replaces the values of the args an object already has. */
function setMembers(
  tokens: Tokens,
  object: ObjectLiteral,
  args: Args,
  exportName: string,
  style: Style,
): Edit[] {
  return Object.entries(args).flatMap(([key, value]) => {
    const [member, second] = membersNamed(object, key);
    if (member === undefined) return [];
    if (second !== undefined)
      throw new SaveStoryError(`Cannot save arg "${key}" of story ${exportName}: it is set twice.`);
    if (mayBeOverridden(object, member))
      throw new SaveStoryError(
        `Cannot save arg "${key}" of story ${exportName}: a spread after it could override it.`,
      );
    const range = member.kind === 'prop' ? member.value : member;
    const start = startOf(tokens, range.from);
    const text = printValue(value, style, indentAt(tokens.code, start));
    const end = endOf(tokens, range.to - 1);
    // `{ label }` becomes `{ label: 'Hi' }`
    return [
      { start, end, text: member.kind === 'prop' ? text : `${printKey(key, style)}: ${text}` },
    ];
  });
}

/** Adds args to the args object a story has. */
function addArgs(
  code: string,
  exportName: string,
  added: [string, unknown][],
  style: Style,
  jsx: boolean,
): string {
  const tokens = read(code, jsx);
  const place = findArgs(tokens, findStory(tokens, exportName), exportName);
  if (place.kind !== 'object') return code;
  const print = (indent: string): string[] =>
    added.map(([key, value]) => printProp(key, value, style, indent));
  return apply(code, addMembers(tokens, place.object, style, print));
}

/** A CSF 2 story: a function, or `Template.bind({})`. Its args are assigned after it. */
function isCsf2(tokens: Tokens, { init }: StoryDeclaration): boolean {
  if (reads(tokens, init.from, 'function') || reads(tokens, init.from + 1, '.', 'bind', '('))
    return true;
  // oxlint-disable-next-line no-restricted-syntax -- `next` jumps over what is in brackets
  for (let i = init.from; i < init.to; i = next(tokens, i)) if (reads(tokens, i, '=>')) return true;
  return false;
}

/** Sets args of a story to new values. */
export function updateArgs(code: string, exportName: string, args: Args, jsx = true): string {
  if (Object.keys(args).length === 0) return code;
  const tokens = read(code, jsx);
  const style = styleOf(code);
  const story = findStory(tokens, exportName);
  const place = findArgs(tokens, story, exportName);
  if (place.kind === 'object') {
    const { object } = place;
    const added = Object.entries(args).filter(([key]) => membersNamed(object, key).length === 0);
    const set = apply(code, setMembers(tokens, object, args, exportName, style));
    return added.length === 0 ? set : addArgs(set, exportName, added, style, jsx);
  }
  const spread = place.spread === undefined ? [] : [`...${place.spread}.args`];
  if (story.object === undefined && story.emptyCall === undefined && !isCsf2(tokens, story))
    throw new SaveStoryError(
      `Cannot save story ${exportName}: it is not written as an object in this file.`,
    );
  return apply(
    code,
    insertArgs(tokens, story, (indent) => printArgs(args, style, indent, spread), style),
  );
}

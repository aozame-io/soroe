/** Storybook's "Create new story": a copy of a story with other args, at the end of its file. */
import type { Args } from '../types';
import { SaveStoryError } from './error';
import { findArgs, findStory } from './find';
import { membersNamed, textOf, type Member, type ObjectLiteral } from './objects';
import { printLines, styleOf, type Style } from './print';
import {
  apply,
  endOf,
  indentAt,
  insertArgs,
  printArgs,
  read,
  startOf,
  type Edit,
} from './textEdits';
import { reads, type Tokens } from './tokens';

/** Removes a member with the comma and space that follow it (or come before it, for the last one). */
function removeMember(tokens: Tokens, object: ObjectLiteral, member: Member): Edit {
  const i = object.members.indexOf(member);
  const [before, after] = [object.members[i - 1], object.members[i + 1]];
  if (after !== undefined)
    return { start: startOf(tokens, member.from), end: startOf(tokens, after.from), text: '' };
  if (before !== undefined)
    return { start: endOf(tokens, before.to - 1), end: endOf(tokens, member.to - 1), text: '' };
  const comma = reads(tokens, member.to, ',');
  const end = comma ? member.to : member.to - 1;
  return { start: endOf(tokens, object.open), end: endOf(tokens, end), text: '' };
}

/** Whether the file declares, imports or uses `name` as a variable. */
function usesName({ list }: Tokens, name: string): boolean {
  return list.some(
    (t, i) =>
      t.kind === 'word' &&
      t.text === name &&
      !['.', '?.'].includes(list[i - 1]?.text ?? '') &&
      // a key of an object, not the type of a variable
      (list[i + 1]?.text !== ':' || ['const', 'let', 'var'].includes(list[i - 1]?.text ?? '')),
  );
}

/** Replaces the whole `args` of a story object; one written on one line is spread over several. */
function replaceArgs(
  tokens: Tokens,
  object: ObjectLiteral,
  print: (indent: string) => string,
  style: Style,
): Edit {
  const { code } = tokens;
  const start = startOf(tokens, object.open);
  const end = endOf(tokens, object.close);
  const source = code.slice(start, end);
  if (!/\n|\/\*/u.test(source)) {
    const outer = indentAt(code, start);
    const items = object.members.map((m) =>
      m.kind !== 'spread' && m.key === 'args'
        ? `args: ${print(outer + style.indent)}`
        : textOf(tokens, m),
    );
    return { start, end, text: printLines(items, ['{', '}'], outer, style) };
  }
  const args = membersNamed(object, 'args').find((m) => m.kind === 'prop');
  if (args?.kind !== 'prop') return { start: end, end, text: '' };
  const from = startOf(tokens, args.value.from);
  return { start: from, end: endOf(tokens, args.value.to - 1), text: print(indentAt(code, from)) };
}

export type NewStory = {
  name: string;
  /** Values changed in the Controls panel. */
  changed: Args;
  /** The other args of the story; those the source story writes itself keep their source text. */
  unchanged: Args;
};

/** Adds a copy of a story with other args at the end of the file. */
export function duplicateStory(
  code: string,
  exportName: string,
  { name, changed, unchanged }: NewStory,
  jsx = true,
): string {
  const tokens = read(code, jsx);
  const style = styleOf(code);
  if (usesName(tokens, name))
    throw new SaveStoryError(`The file already uses the name ${name}. Choose another name.`);
  const story = findStory(tokens, exportName);
  const { object } = story;
  if (object === undefined && story.emptyCall === undefined)
    throw new SaveStoryError(
      `Cannot create a story from ${exportName}: only stories written as an object can be copied.`,
    );
  const place = findArgs(tokens, story, exportName);
  const members = place.kind === 'object' ? place.object.members : [];
  const kept = members.filter(
    (m) => m.kind === 'spread' || m.key === undefined || !Object.hasOwn(changed, m.key),
  );
  const written = new Set(kept.flatMap((m) => (m.kind === 'spread' ? [] : [m.key])));
  const spread =
    place.kind === 'missing' && place.spread !== undefined ? [`...${place.spread}.args`] : [];
  // As in Storybook, the new story spells out the args it gets from the meta
  const args = {
    ...Object.fromEntries(Object.entries(unchanged).filter(([k]) => !written.has(k))),
    ...changed,
  };
  const first = [...spread, ...kept.map((m) => textOf(tokens, m))];
  const print = (indent: string): string =>
    first.length === 0 && Object.keys(args).length === 0
      ? '{}'
      : printArgs(args, style, indent, first);

  const edits: Edit[] = [];
  const own = object === undefined ? [] : membersNamed(object, 'args');
  if (object === undefined || own.length === 0)
    edits.push(...insertArgs(tokens, story, print, style));
  else edits.push(replaceArgs(tokens, object, print, style));
  const edited = apply(code, edits);
  const from = startOf(tokens, story.init.from);
  const rest = code.length - endOf(tokens, story.init.to - 1);
  const copy = edited.slice(from, edited.length - rest);
  const added = `${code.trimEnd()}\n\nexport const ${name}${story.annotation} = ${copy};\n`;
  return withoutName(added, name, jsx);
}

/** The copy gets its name from its export, not from the story it was made from. */
function withoutName(code: string, exportName: string, jsx: boolean): string {
  const tokens = read(code, jsx);
  const { object } = findStory(tokens, exportName);
  if (object === undefined) return code;
  return apply(
    code,
    membersNamed(object, 'name').map((m) => removeMember(tokens, object, m)),
  );
}

/**
 * Per-file facts for the CSF helpers in `csfSource.ts`: the export declarations and the
 * `Story.storyName = …` / `Story.play = …` assignments of a file, each found in one pass.
 */

import { codeMask, unescape } from './codeMask';

/**
 * Facts about one file's text that every per-export lookup needs, found in one pass each instead
 * of one regular-expression search over the whole file per export and lookup. The indexer asks
 * about every export of a file in a row, so remembering the last file is enough.
 */
export type FileFacts = {
  code: string;
  /** First `export const|let|var|function|class Name` per name. */
  decls: Map<string, { index: number; plain: boolean }>;
  /** First `Name.storyName = '…'` per name. */
  assignedNames: Map<string, string>;
  /** Names with `Name.play = …`. */
  playAssigned: Set<string>;
  objects: Map<string, string | undefined>;
};

/** A JavaScript name, in any script (`export const 通常 = {}`), up to its end. */
export const IDENTIFIER = String.raw`[$_\p{ID_Start}][$\p{ID_Continue}]*(?![$\p{ID_Continue}])`;

const DECL = new RegExp(
  String.raw`export\s+(?<async>async\s+)?(?<kind>const|let|var|function\*?|class)\s+(?<name>${IDENTIFIER})`,
  'gu',
);
const NAME_VALUE = /\s*=\s*(?<q>['"`])(?<s>(?:\\.|(?!\k<q>).)*)\k<q>/uy;
const ASSIGN = /\s*=/uy;
const IDENT_START = /[$_\p{ID_Start}]/u;
const IDENT_CHAR = /[$\p{ID_Continue}]/u;

/**
 * Each `Name<member>` in `mask` (`member` like `.play`), with the index just past it, in order.
 * Looks for the literal member first: a regular expression starting with an identifier would be
 * tried at every word of the file. `other.Name.play` is a member of another object, not of `Name`.
 */
function memberUses(mask: string, member: string): { story: string; index: number; end: number }[] {
  const uses: { story: string; index: number; end: number }[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- speed: jumps from place to place through the whole file
  for (let i = mask.indexOf(member); i !== -1; i = mask.indexOf(member, i + 1)) {
    let start = i;
    // oxlint-disable-next-line no-restricted-syntax -- steps back to where the name starts
    while (start > 0 && IDENT_CHAR.test(mask[start - 1] ?? '')) start -= 1;
    if (start < i && IDENT_START.test(mask[start] ?? '') && mask[start - 1] !== '.')
      uses.push({ story: mask.slice(start, i), index: start, end: i + member.length });
  }
  return uses;
}

/** `member` of each use followed by `re` (sticky). */
function usesFollowedBy(
  code: string,
  member: string,
  re: RegExp,
): { story: string; index: number; match: RegExpExecArray }[] {
  return memberUses(codeMask(code), member).flatMap((use) => {
    re.lastIndex = use.end;
    const match = re.exec(code);
    return match === null ? [] : [{ ...use, match }];
  });
}

let lastFacts: FileFacts | undefined;

export function factsOf(code: string): FileFacts {
  if (lastFacts?.code === code) return lastFacts;
  const decls = new Map<string, { index: number; plain: boolean }>();
  [...codeMask(code).matchAll(DECL)].forEach((m) => {
    const name = m.groups?.['name'] ?? '';
    const kind = m.groups?.['kind'] ?? '';
    if (!decls.has(name))
      decls.set(name, {
        index: m.index,
        // what `extractStorySource` accepts: no `async`, no `class`, no generator
        plain: m.groups?.['async'] === undefined && kind !== 'class' && kind !== 'function*',
      });
  });
  const assignedNames = new Map<string, string>();
  // Storybook reads `Name.storyName = '…'` and nothing else that is assigned later
  usesFollowedBy(code, '.storyName', NAME_VALUE).forEach(({ story, match }) => {
    if (!assignedNames.has(story)) assignedNames.set(story, unescape(match.groups?.['s'] ?? ''));
  });
  const playAssigned = new Set(usesFollowedBy(code, '.play', ASSIGN).map((u) => u.story));
  lastFacts = { code, decls, assignedNames, playAssigned, objects: new Map() };
  return lastFacts;
}

/** `re` (sticky) matched at the export declaration of `name`, if `name` is declared with `const`. */
export function atConstDecl(code: string, name: string, re: RegExp): RegExpExecArray | null {
  const decl = factsOf(code).decls.get(name);
  if (decl === undefined) return null;
  re.lastIndex = decl.index;
  return re.exec(code);
}

/**
 * Per-file facts for the CSF helpers in `csfSource.ts`: the export declarations and the
 * `Story.storyName = …` / `Story.play = …` assignments of a file, each found in one pass.
 */

/**
 * Facts about one file's text that every per-export lookup needs, found in one pass each instead
 * of one regular-expression search over the whole file per export and lookup. The indexer asks
 * about every export of a file in a row, so remembering the last file is enough.
 */
export type FileFacts = {
  code: string;
  /** First `export const|let|var|function|class Name` per name. */
  decls: Map<string, { index: number; plain: boolean }>;
  /** First `Name.storyName = '…'` / `Name.name = '…'` per name. */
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
 * Each `Name<member>` in `code` (`member` like `.play`), with the index just past it, in order.
 * Looks for the literal member first: a regular expression starting with an identifier would be
 * tried at every word of the file.
 */
function memberUses(code: string, member: string): { story: string; index: number; end: number }[] {
  const uses: { story: string; index: number; end: number }[] = [];
  for (let i = code.indexOf(member); i !== -1; i = code.indexOf(member, i + 1)) {
    let start = i;
    while (start > 0 && IDENT_CHAR.test(code[start - 1] ?? '')) start -= 1;
    if (start < i && IDENT_START.test(code[start] ?? ''))
      uses.push({ story: code.slice(start, i), index: start, end: i + member.length });
  }
  return uses;
}

/** `member` of each use followed by `re` (sticky). */
function usesFollowedBy(
  code: string,
  member: string,
  re: RegExp,
): { story: string; index: number; match: RegExpExecArray }[] {
  return memberUses(code, member).flatMap((use) => {
    re.lastIndex = use.end;
    const match = re.exec(code);
    return match === null ? [] : [{ ...use, match }];
  });
}

let lastFacts: FileFacts | undefined;

export function factsOf(code: string): FileFacts {
  if (lastFacts?.code === code) return lastFacts;
  const decls = new Map<string, { index: number; plain: boolean }>();
  for (const m of code.matchAll(DECL)) {
    const name = m.groups?.['name'] ?? '';
    const kind = m.groups?.['kind'] ?? '';
    if (!decls.has(name))
      decls.set(name, {
        index: m.index,
        // what `extractStorySource` accepts: no `async`, no `class`, no generator
        plain: m.groups?.['async'] === undefined && kind !== 'class' && kind !== 'function*',
      });
  }
  const assignedNames = new Map<string, string>();
  const nameAssigns = [
    ...usesFollowedBy(code, '.storyName', NAME_VALUE),
    ...usesFollowedBy(code, '.name', NAME_VALUE),
  ].toSorted((a, b) => a.index - b.index);
  for (const { story, match } of nameAssigns) {
    if (!assignedNames.has(story)) assignedNames.set(story, match.groups?.['s'] ?? '');
  }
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

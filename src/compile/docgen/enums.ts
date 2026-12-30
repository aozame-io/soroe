/** The type of a prop with its names looked up. For a TypeScript `enum`: its values as the choices, and a default written as `Tone.Neutral`. */
import { describeType, matching, splitMembers, stripComments } from '../../shared/docgen/source';
import { aliasText, withConstValues } from './constValues';
import { escapeRe, locate, type FileCtx } from './declarations';
import type { DocgenType } from './types';

/**
 * The members of `enum Name { A = 'a', B }` (here or where it is imported from) with their values as
 * written in a type (`"a"`, `1`), or undefined. A member computed from something else ends the list.
 */
function enumMembers(name: string, ctx: FileCtx): Map<string, string> | undefined {
  return locate(name, ctx, (n, c) => {
    const found = new RegExp(
      String.raw`(?:^|\n)[ \t]*(?:export\s+)?(?:declare\s+)?(?:const\s+)?enum\s+${escapeRe(n)}\s*\{`,
      'u',
    ).exec(c.src);
    if (found === null) return undefined;
    const open = found.index + found[0].length - 1;
    const members = new Map<string, string>();
    let next: number | undefined = 0;
    // oxlint-disable-next-line no-restricted-syntax -- each value follows from the one before, and the first computed one ends it
    for (const { part } of splitMembers(c.src.slice(open + 1, matching(c.src, open)))) {
      const m = /^(?<q>['"]?)(?<key>[\w$]+)\k<q>\s*(?:=\s*(?<value>[\s\S]+))?$/u.exec(
        stripComments(part).trim(),
      );
      if (m?.groups === undefined) continue;
      const value = m.groups['value']?.trim();
      const text = /^(?<q>['"])(?<inner>[^'"]*)\k<q>$/u.exec(value ?? '')?.groups?.['inner'];
      if (text !== undefined) {
        members.set(m.groups['key'] ?? '', JSON.stringify(text));
        next = undefined;
      } else if (value === undefined ? next !== undefined : /^-?\d+$/u.test(value)) {
        const n2: number = value === undefined ? (next ?? 0) : Number(value);
        members.set(m.groups['key'] ?? '', String(n2));
        next = n2 + 1;
      } else return members.size === 0 ? undefined : members;
    }
    return members.size === 0 ? undefined : members;
  });
}

/** By the type made for an `enum`: its members, to show a default written as `Tone.Neutral` by its value. */
const membersOf = new WeakMap<DocgenType, Map<string, string>>();

/** `Tone.Neutral` → `"neutral"` when `type` is the enum `Tone`; otherwise the text as it is. */
export function enumDefault(type: DocgenType, text: string): string {
  const member = /^[\w$]+\.(?<key>[\w$]+)$/u.exec(text.trim())?.groups?.['key'];
  const value = member === undefined ? undefined : membersOf.get(type)?.get(member);
  // Storybook shows string defaults in single quotes
  return value?.replaceAll('"', "'") ?? text;
}

/** A member typed with an `enum` (`tone: Tone`) shows its values and gets them as options, as Storybook does. */
export function enumType(type: DocgenType, ctx: FileCtx): DocgenType {
  const found = enumMembers(type.name, ctx);
  if (found === undefined) return type;
  const values = [...new Set(found.values())];
  const made: DocgenType = {
    name: 'enum',
    raw: values.join(' | '),
    value: values.map((value) => ({ value })),
  };
  membersOf.set(made, found);
  return made;
}

/** A member's type as written: an alias of a union (`status: OrderStatus`), an `enum` or a union made from a constant shows its values, as Storybook does. */
export function typeOf(written: string, ctx: FileCtx): DocgenType {
  const type = describeType(withConstValues(written, ctx));
  if (type.raw !== type.name || !/^[A-Z][\w$]*$/u.test(type.name)) return type;
  const text = aliasText(type.name, ctx);
  if (text === undefined) return enumType(type, ctx);
  const resolved = describeType(text);
  return resolved.name === 'enum' ? resolved : type;
}

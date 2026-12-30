/**
 * Docgen for Svelte components, as Storybook 11's: the props of `$props()` (from their TypeScript
 * type, a JSDoc `@type` / `@typedef`, or their defaults), and for components without runes the
 * `export let` props, the events they dispatch or forward and their slots. Read from the source
 * text with the type reader the other renderers use; Storybook runs svelte2tsx and TypeScript.
 */
import { matching, splitMembers, stripComments } from '../../shared/docgen/source';
import { jsDoc } from './jsDoc';
import { legacyEvents, legacyProps, legacySlots } from './svelteLegacy';
import {
  braced,
  componentComment,
  defaultText,
  fromType,
  inferred,
  readSource,
  typedef,
  type Source,
  type SvelteDocgen,
  type SvelteProp,
} from './svelteSource';
import { propsWithTags } from './types';

const RUNES = /\$(?:props|state|derived|effect|inspect|host)\b/u;

type Destructured = { name: string; value?: string | undefined; bindable: boolean };

/** `{ a, 'b-c': d = 1, e = $bindable(2), ...rest }` → its props with their defaults. */
function destructured(pattern: string): Destructured[] {
  return splitMembers(pattern).flatMap(({ part }): Destructured[] => {
    const m =
      /^(?:(?<q>['"])(?<quoted>[^'"]+)\k<q>|(?<id>[\w$]+))\s*(?::\s*[\w$]+\s*)?(?:=(?<value>[\s\S]+))?$/u.exec(
        stripComments(part).trim(),
      )?.groups;
    const name = m?.['quoted'] ?? m?.['id'];
    if (name === undefined) return [];
    const value = m?.['value']?.trim();
    const bindable = /^\$bindable\s*(?:<[\s\S]*?>)?\s*\(/u.exec(value ?? '');
    if (value === undefined || bindable === null) return [{ name, value, bindable: false }];
    const open = bindable[0].length - 1;
    const arg = value.slice(open + 1, matching(value, open)).trim();
    return [{ name, value: arg === '' ? undefined : arg, bindable: true }];
  });
}

/** `let … = $props()`: its pattern (when destructured), its type and where it starts. */
function propsRune(script: string): { pattern?: string; type?: string; at: number } | undefined {
  const call = /[=]\s*\$props\s*(?<args><[\s\S]*?>)?\s*\(\s*\)/u.exec(script);
  if (call === null) return undefined;
  const before = script.slice(0, call.index);
  const decl = [...before.matchAll(/(?:^|[\n;}])\s*(?<kw>let|const|var)\s+(?=[{\w$])/gu)].at(-1);
  if (decl === undefined) return undefined;
  const start = decl.index + decl[0].length;
  const at = start - decl[0].length + decl[0].search(/(?:let|const|var)\s/u);
  const open = script[start] === '{';
  const end = open ? matching(script, start) + 1 : start;
  const annotation = /^\s*[\w$]*\s*:(?<type>[\s\S]+)$/u.exec(script.slice(end, call.index));
  const type = annotation?.groups?.['type'] ?? call.groups?.['args']?.slice(1, -1);
  return {
    at,
    ...(open ? { pattern: script.slice(start + 1, end - 1) } : {}),
    ...(type === undefined ? {} : { type }),
  };
}

function runeProps(source: Source, path: string): SvelteProp[] {
  const { script } = source;
  const rune = propsRune(source.instance);
  if (rune === undefined) return [];
  const jsType = braced(jsDoc(source.instance, rune.at).tags['type']?.[0] ?? '')?.type;
  const type = rune.type ?? jsType;
  const declared =
    type === undefined
      ? undefined
      : ((rune.type === undefined ? typedef(type, script) : undefined) ??
        propsWithTags(type, script, path));
  const items = destructured(rune.pattern ?? '');
  // nothing says what the props are, or a package does: what the component reads
  if (declared === undefined)
    return items.map(({ name, value, bindable }) => ({
      name,
      optional: value !== undefined || type !== undefined,
      description: '',
      tags: bindable ? { bindable: [''] } : {},
      type: type === undefined || value !== undefined ? inferred(value) : undefined,
      defaultValue: value === undefined ? undefined : defaultText(value, script),
    }));
  const props = fromType(declared, script, path);
  items.forEach(({ name, value, bindable }) => {
    const prop = props.get(name);
    if (prop === undefined) return;
    if (bindable) prop.tags = { ...prop.tags, bindable: [''] };
    const text = value === undefined ? undefined : defaultText(value, script);
    if (text !== undefined) prop.defaultValue = text;
  });
  return [...props.values()];
}

/** Docgen of a `.svelte` file. */
export function svelteDocgen(src: string, path: string, name: string): SvelteDocgen {
  const source = readSource(src);
  const { description, tags } = componentComment(src);
  const base = { name, description, tags, generics: source.generics };
  if (RUNES.test(stripComments(source.instance)))
    return { ...base, props: runeProps(source, path), events: [], slots: [] };
  const props = legacyProps(source, path);
  return {
    ...base,
    props,
    events: legacyEvents(source, path),
    slots: legacySlots(source, props),
  };
}

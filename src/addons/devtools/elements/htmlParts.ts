/** The parts of a line of HTML that can be written in, one after the other. */
import { type ElementsAction, type HtmlNode, MAX_IN_LINE } from '../shared';

export type Part =
  | { kind: 'name'; name: string }
  | { kind: 'value'; name: string }
  | { kind: 'text' }
  /** An attribute that is not there yet. */
  | { kind: 'new' };

export const keyOf = (part: Part): string =>
  part.kind === 'name' || part.kind === 'value' ? `${part.kind} ${part.name}` : part.kind;

const fits = (value: string): boolean => value.length <= MAX_IN_LINE;

/** Without those that a line cannot hold: they are written with the HTML of the whole element. */
export function partsOf({ tag, attrs, text, fixed }: HtmlNode): Part[] {
  const words: Part[] =
    text !== undefined && fixed !== true && fits(text) ? [{ kind: 'text' }] : [];
  if (tag === undefined) return words;
  return [
    ...attrs.flatMap(([name, value]): Part[] => [
      { kind: 'name', name },
      ...(fits(value) ? [{ kind: 'value', name } as const] : []),
    ]),
    { kind: 'new' },
    ...words,
  ];
}

/** What the Tab key goes to. */
export function nextPart(node: HtmlNode, part: Part, back: boolean): Part | undefined {
  const parts = partsOf(node);
  const at = parts.findIndex((one) => keyOf(one) === keyOf(part));
  return at === -1 ? undefined : parts[at + (back ? -1 : 1)];
}

/** `title="Hello"`, `title=Hello` or only `title`. */
export function attributeIn(typed: string): { name: string; value: string } | undefined {
  const [, name, value = ''] = /^([^\s"'<>/=]+)(?:\s*=\s*(.*))?$/su.exec(typed.trim()) ?? [];
  if (name === undefined) return undefined;
  const quoted = /^(["'])(?<bare>.*)\1$/su.exec(value);
  return { name, value: quoted?.groups?.['bare'] ?? value };
}

/** What a part says after `typed`. Undefined: nothing to say, or not yet. */
export function changeOf(node: HtmlNode, part: Part, typed: string): ElementsAction | undefined {
  const { id, attrs } = node;
  if (part.kind === 'text') return { type: 'setText', node: id, text: typed };
  if (part.kind === 'value') return { type: 'setAttr', node: id, name: part.name, value: typed };
  if (part.kind === 'name' && typed.trim() === '')
    return { type: 'setAttr', node: id, name: part.name };
  const read = attributeIn(typed);
  if (read === undefined) return undefined;
  if (part.kind === 'new') return { type: 'setAttr', node: id, ...read };
  const kept = attrs.find(([name]) => name === part.name)?.[1] ?? '';
  const value = typed.includes('=') ? read.value : kept;
  if (read.name === part.name && value === kept) return undefined;
  return { type: 'setAttr', node: id, name: read.name, value, was: part.name };
}

const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));

/** Whether every tag is finished and closed. Until then the browser would guess what is meant. */
export function isWhole(html: string): boolean {
  const open: string[] = [];
  let elements = 0;
  const rest = html
    .replaceAll(/<!--[\s\S]*?-->/gu, '')
    .replaceAll(
      /<(\/?)([a-z][^\s/>]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/giu,
      (_, slash: string, name: string, attrs: string) => {
        const tag = name.toLowerCase();
        if (slash === '') {
          elements += 1;
          if (!VOID.has(tag) && !attrs.endsWith('/')) open.push(tag);
        } else if (open.at(-1) === tag) open.pop();
        else open.push(`/${tag}`);
        return '';
      },
    );
  return open.length === 0 && elements > 0 && !/<[a-z/!]/iu.test(rest);
}

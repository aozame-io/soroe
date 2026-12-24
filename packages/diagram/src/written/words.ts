/** What the kinds of Mermaid text have in common: how a label is written, and looks. */
import { colorOf } from '../file/color';
import type { SketchLook } from './sketch';

const ENTITIES: Readonly<Record<string, string>> = {
  quot: '"',
  amp: '&',
  lt: '<',
  gt: '>',
  apos: "'",
  nbsp: ' ',
  infin: '∞',
  num: '#',
};
const charOf = (code: number): string | undefined =>
  code > 0 && code <= 0x10_ff_ff ? String.fromCodePoint(code) : undefined;

/** A label as it is read by a person: `<br>` and `\n` are line breaks, `#35;` and `&amp;` are signs. */
export function labelOf(text: string): string {
  const inner = /^"(?<quoted>[\s\S]*)"$/u.exec(text.trim())?.groups?.['quoted'] ?? text.trim();
  const marked = /^`(?<marked>[\s\S]*)`$/u.exec(inner)?.groups?.['marked'];
  // Bold and italic letters of a Markdown text are read, and not drawn
  const clean =
    marked === undefined
      ? inner
      : marked.replaceAll(/(?<mark>\*{1,2}|_{1,2})(?<body>\S(?:.*?\S)?)\k<mark>/gu, '$<body>');
  return clean
    .replaceAll(/<br\s*\/?>|\\n/giu, '\n')
    .replaceAll(/<\/?(?:b|i|u|em|strong|code|span|small|sub|sup)(?:\s[^>]*)?>/giu, '')
    .replaceAll(
      /[&#](?:#?(?<code>\d+)|(?<name>[a-z]+));/giu,
      (whole, code?: string, name?: string) => {
        if (code !== undefined) return charOf(Number(code)) ?? whole;
        return ENTITIES[name?.toLowerCase() ?? ''] ?? whole;
      },
    )
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .trim();
}

const colorIn = (value = ''): string | undefined => (value === 'none' ? value : colorOf(value));

/** `fill:#f9f,stroke:#333,stroke-width:4px` */
export function lookIn(text: string): SketchLook {
  const values = new Map(
    text
      // Neither the commas of `rgb(…)`, nor those with a stroke before them
      .split(/(?<!\\),(?![^(]*\))|;/u)
      .map((part): [string, string] => {
        const at = part.indexOf(':');
        return [part.slice(0, Math.max(0, at)).trim(), part.slice(at + 1).trim()];
      }),
  );
  const color = (name: string) => colorIn(values.get(name));
  const width = Number.parseFloat(values.get('stroke-width') ?? '');
  const dash = (values.get('stroke-dasharray') ?? '').split(/[\s,\\]+/u).map(Number);
  const look = {
    fill: color('fill'),
    stroke: color('stroke'),
    color: color('color'),
    strokeWidth: width >= 0 ? width : undefined,
    dash: dash.length > 1 && dash.every((long) => long > 0) ? dash : undefined,
  };
  return Object.fromEntries(Object.entries(look).filter(([, value]) => value !== undefined));
}

const list = (names: string): string[] =>
  names.split(',').flatMap((name) => (name.trim() === '' ? [] : [name.trim()]));

/** Names given to looks (`classDef`), and who wears them: both can stand anywhere in the text. */
export function classes() {
  const looks = new Map<string, SketchLook>();
  const wearers: [id: string, name: string][] = [];
  const own: [id: string, look: SketchLook][] = [];
  return {
    wear(ids: string, names: string): void {
      for (const id of list(ids)) for (const name of list(names)) wearers.push([id, name]);
    },
    /** Reads a line about looks. `false` when it is about something else. */
    read(line: string): boolean {
      const [, word, names = '', rest = ''] =
        /^(classDef|cssClass|class|style)\s+("[^"]*"|[^\s,]+(?:\s*,\s*[^\s,]+)*)\s+(.+?);?$/u.exec(
          line,
        ) ?? [];
      if (word === undefined) return false;
      const ids = names.replaceAll('"', '');
      if (word === 'classDef') for (const name of list(ids)) looks.set(name, lookIn(rest));
      else if (word === 'style') for (const id of list(ids)) own.push([id, lookIn(rest)]);
      else this.wear(ids, rest);
      return true;
    },
    /** The look of each one that has any. */
    looksOf(ids: Iterable<string>): Map<string, SketchLook> {
      const standard = looks.get('default') ?? {};
      const found = new Map([...ids].map((id) => [id, standard]));
      for (const [id, name] of wearers)
        if (found.has(id)) found.set(id, { ...found.get(id), ...looks.get(name) });
      for (const [id, look] of own) if (found.has(id)) found.set(id, { ...found.get(id), ...look });
      return found;
    },
  };
}
export type Classes = ReturnType<typeof classes>;

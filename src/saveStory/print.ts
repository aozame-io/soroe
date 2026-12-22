/** Prints args as source code, in the style of the file they go to. */
import { isRecord } from '../guards';

export type Style = { indent: string; quote: "'" | '"' };

/** Objects and lines longer than this are broken over several lines. */
export const MAX_WIDTH = 100;

export function styleOf(code: string): Style {
  const indent = /\n(?<indent>\t+| {2,8})\S/u.exec(code)?.groups?.['indent'] ?? '  ';
  const single = [...code.matchAll(/'[^'"\n]*'/gu)].length;
  const double = [...code.matchAll(/"[^'"\n]*"/gu)].length;
  return { indent: indent.startsWith('\t') ? '\t' : indent, quote: double > single ? '"' : "'" };
}

function printString(text: string, { quote }: Style): string {
  const other = quote === "'" ? '"' : "'";
  const use = text.includes(quote) && !text.includes(other) ? other : quote;
  const json = JSON.stringify(text)
    .slice(1, -1)
    .replaceAll('\u2028', String.raw`\u2028`)
    .replaceAll('\u2029', String.raw`\u2029`);
  if (use === '"') return `"${json}"`;
  return `'${json.replaceAll(String.raw`\"`, '"').replaceAll("'", String.raw`\'`)}'`;
}

export function printKey(key: string, style: Style): string {
  // `__proto__: …` would set the prototype
  if (key === '__proto__') return `[${printString(key, style)}]`;
  return /^[A-Za-z_$][\w$]*$/u.test(key) ? key : printString(key, style);
}

/** `items` between brackets: on one line when it fits after `indent`, else one per line. */
function printList(
  items: string[],
  brackets: readonly [string, string],
  indent: string,
  style: Style,
): string {
  const [open, close] = brackets;
  if (items.length === 0) return `${open}${close}`;
  const pad = open === '{' ? ' ' : '';
  const line = `${open}${pad}${items.join(', ')}${pad}${close}`;
  if (!line.includes('\n') && indent.length + line.length <= MAX_WIDTH - 20) return line;
  return printLines(items, brackets, indent, style);
}

export function printLines(
  items: string[],
  [open, close]: readonly [string, string],
  indent: string,
  style: Style,
): string {
  const lines = items.map((item) => `${indent}${style.indent}${item},\n`).join('');
  return `${open}\n${lines}${indent}${close}`;
}

/** Source of a JSON value (or a `Date`) that starts on a line indented with `indent`. */
export function printValue(value: unknown, style: Style, indent = ''): string {
  if (typeof value === 'string') return printString(value, style);
  if (value instanceof Date) return `new Date(${printString(value.toISOString(), style)})`;
  const inner = indent + style.indent;
  if (Array.isArray(value)) {
    const items = value.map((v: unknown) => printValue(v, style, inner));
    return printList(items, ['[', ']'], indent, style);
  }
  if (!isRecord(value)) return JSON.stringify(value);
  const items = Object.entries(value).map(
    ([k, v]) => `${printKey(k, style)}: ${printValue(v, style, inner)}`,
  );
  return printList(items, ['{', '}'], indent, style);
}

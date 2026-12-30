/** The arguments of a console call as text, for the devtools addon and `soroe tools test run`. */
import { serializable } from '../../shared/channel/serialize';
import { isRecord } from '../../shared/guards';

/** Objects longer than this are written over several lines. */
const LINE_LENGTH = 80;

export function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || value === undefined) return String(value);
  if (value instanceof Error) {
    const title = `${value.name}: ${value.message}`;
    const { stack = '' } = value;
    return stack.includes(value.message) ? stack : `${title}\n${stack}`.trim();
  }
  if (value instanceof Map || value instanceof Set)
    return `${value.constructor.name} ${textOf([...value])}`;
  const plain = serializable(value);
  if (isRecord(plain) && typeof plain['__fn'] === 'string') return `ƒ ${plain['__fn']}`;
  if (typeof plain === 'string') return plain;
  const line = JSON.stringify(plain);
  return line.length > LINE_LENGTH ? JSON.stringify(plain, null, 2) : line;
}

const DIRECTIVE = /%(?<type>[sdifoOc%])/gu;

/** The arguments of a console call as one text, with `%s`, `%d`, `%c`, … filled in. */
export function formatMessage(args: readonly unknown[]): string {
  const [first, ...rest] = args;
  if (typeof first !== 'string') return args.map((a) => textOf(a)).join(' ');
  const text = first.replaceAll(DIRECTIVE, (whole, type: string) => {
    if (type === '%') return '%';
    if (rest.length === 0) return whole;
    const value = rest.shift();
    if (type === 'c') return ''; // CSS for the text
    if (type === 'd' || type === 'i') return String(Math.trunc(Number(value)));
    return type === 'f' ? String(Number(value)) : textOf(value);
  });
  return [text, ...rest.map((a) => textOf(a))].join(' ');
}

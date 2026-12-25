/**
 * A value as text, as a console shows it. Getters are not called, and nothing gets too long.
 *
 * It runs inside the sandbox of `runCode` and goes there as its source text: it may use nothing from
 * around it.
 */
export function textOf(given: unknown, isQuoted: boolean): string {
  const MOST = 10_000;
  const ENTRIES = 100;
  const DEEPEST = 4;
  let room = MOST;
  const seen: unknown[] = [];
  const take = (text: string): string => {
    const taken = text.length > room ? `${text.slice(0, Math.max(room, 0))}…` : text;
    room -= text.length + 1;
    return taken;
  };
  const list = (count: number, at: (index: number) => string): string => {
    const parts: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- `at` uses up the room: stops when there is none left
    for (let i = 0; i < Math.min(count, ENTRIES); i += 1) {
      if (room <= 0) break;
      parts.push(at(i));
    }
    if (count > parts.length) parts.push(`… ${String(count - parts.length)} more`);
    return parts.join(', ');
  };
  const objectText = (value: object, depth: number): string => {
    if (value instanceof Date)
      return take(Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString());
    if (value instanceof RegExp) return take(String(value));
    if (value instanceof Error) return take(`${value.name}: ${value.message}`);
    if (typeof Element === 'function' && value instanceof Element) return take(value.outerHTML);
    const made: unknown = Reflect.get(value, 'constructor');
    const name = typeof made === 'function' ? made.name : '';
    if (seen.includes(value)) return '[Circular]';
    if (depth > DEEPEST) return Array.isArray(value) ? '[…]' : `${name} {…}`;
    seen.push(value);
    const show = (inner: unknown): string => valueText(inner, depth + 1, true);
    let text: string;
    if (Array.isArray(value))
      text = `[${list(value.length, (i) => (i in value ? show(value[i]) : 'empty'))}]`;
    else if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
      const count = Number(Reflect.get(value, 'length'));
      text = `${name}(${String(count)}) [${list(count, (i) => show(Reflect.get(value, i)))}]`;
    } else if (value instanceof Map) {
      const keys = value.keys();
      const next = (): string => {
        const key: unknown = keys.next().value;
        return `${show(key)} => ${show(value.get(key))}`;
      };
      text = `Map(${String(value.size)}) {${list(value.size, next)}}`;
    } else if (value instanceof Set) {
      const items = value.values();
      text = `Set(${String(value.size)}) {${list(value.size, () => show(items.next().value))}}`;
    } else {
      const keys = Object.keys(value);
      const pair = (i: number): string => {
        const key = keys[i] ?? '';
        const found = Object.getOwnPropertyDescriptor(value, key);
        const shown = found?.get === undefined ? show(found?.value) : '[Getter]';
        return `${take(/^[\w$]+$/u.test(key) ? key : JSON.stringify(key))}: ${shown}`;
      };
      const inner = keys.length === 0 ? '{}' : `{ ${list(keys.length, pair)} }`;
      text = name === 'Object' || name === '' ? inner : `${name} ${inner}`;
    }
    seen.pop();
    return text;
  };
  const valueText = (value: unknown, depth: number, quoted: boolean): string => {
    if (room <= 0) return '…';
    if (typeof value === 'string')
      return take(quoted ? JSON.stringify(value.slice(0, MOST)) : value);
    if (typeof value === 'bigint') return take(`${String(value)}n`);
    if (typeof value === 'function')
      return take(/^class\b/u.test(String(value)) ? `class ${value.name}` : `ƒ ${value.name}()`);
    if (Object.is(value, -0)) return '-0';
    if (typeof value === 'object' && value !== null) return objectText(value, depth);
    return take(String(value));
  };
  try {
    return valueText(given, 0, isQuoted);
  } catch {
    return '[unreadable]';
  }
}

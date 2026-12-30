/** Finds where a call or its type arguments end in source code, without parsing it. */

/** Where a string, template, comment or regular expression that starts at `i` ends (or `i`). */
function skipLiteral(code: string, i: number): number {
  const ch = code.charAt(i);
  if (ch === '"' || ch === "'") {
    let end = i + 1;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner: a backslash takes the next sign with it
    while (end < code.length && code.charAt(end) !== ch) end += code.charAt(end) === '\\' ? 2 : 1;
    return end + 1;
  }
  if (ch === '`') {
    let end = i + 1;
    // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over `${…}`
    while (end < code.length && code.charAt(end) !== '`') {
      if (code.startsWith('${', end)) end = closing(code, end + 1).end + 1;
      else end += code.charAt(end) === '\\' ? 2 : 1;
    }
    return end + 1;
  }
  if (ch !== '/') return i;
  if (code.startsWith('//', i)) {
    const end = code.indexOf('\n', i);
    return end === -1 ? code.length : end;
  }
  if (code.startsWith('/*', i)) {
    const end = code.indexOf('*/', i + 2);
    return end === -1 ? code.length : end + 2;
  }
  // A regular expression can only follow an operator or an opening bracket
  if (!/[(,=:[!&|?{};>]\s*$/u.test(code.slice(Math.max(0, i - 20), i))) return i;
  const regex = /^\/(?:[^\\/[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\//u.exec(code.slice(i));
  return regex === null ? i : i + regex[0].length;
}

/** The bracket that closes the one at `open`, and how many commas are directly inside. */
export function closing(code: string, open: number): { end: number; commas: number; last: number } {
  let depth = 0;
  let commas = 0;
  let last = open;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that jumps over strings and comments
  for (let i = open; i < code.length;) {
    const next = skipLiteral(code, i);
    if (next !== i) {
      if (!/^\/[/*]/u.test(code.slice(i, i + 2))) last = next - 1;
      i = next;
      continue;
    }
    const ch = code.charAt(i);
    if (/[([{]/u.test(ch)) depth += 1;
    else if (/[)\]}]/u.test(ch)) {
      depth -= 1;
      if (depth === 0) return { end: i, commas, last };
    } else if (ch === ',' && depth === 1) commas += 1;
    if (!/\s/u.test(ch)) last = i;
    i += 1;
  }
  return { end: -1, commas, last };
}

/** Skips the type arguments of `useState<Record<string, () => void>>(`. */
export function afterTypeArguments(code: string, start: number): number {
  if (code.charAt(start) !== '<') return start;
  let depth = 0;
  // oxlint-disable-next-line no-restricted-syntax -- a scanner that counts angle brackets and stops at the one that closes
  for (let i = start; i < code.length; i += 1) {
    if (code.charAt(i) === '<') depth += 1;
    else if (code.charAt(i) === '>' && code.charAt(i - 1) !== '=') {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
  }
  return start;
}

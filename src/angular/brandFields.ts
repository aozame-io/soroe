/**
 * Fields that only mark a type (`declare const tag: unique symbol; class Command<T> { [tag]: T }`).
 * TypeScript writes nothing for them. Bun 1.5.0 leaves `[tag];` in the class, and the name is not
 * defined when it runs.
 */

const BRAND = /\bdeclare\s+const\s+(?<name>[\w$]+)\s*:\s*unique\s+symbol\b/gu;

/** `source` without those fields; lines and columns after them stay where they are. */
export function withoutBrandFields(source: string): string {
  if (!source.includes('unique symbol')) return source;
  return [...source.matchAll(BRAND)].reduce((code, brand) => {
    const name = (brand.groups?.['name'] ?? '').replaceAll('$', String.raw`\$`);
    const field = new RegExp(
      String.raw`^([ \t]*)((?:(?:declare|public|protected|private|readonly)\s+)*\[${name}\]\s*[?!]?\s*:[^;=\n]*;)`,
      'gmu',
    );
    return code.replace(
      field,
      (_whole, indent: string, text: string) => indent + ' '.repeat(text.length),
    );
  }, source);
}

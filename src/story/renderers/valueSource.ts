import { numbersSource } from '../../shared/csf/numbersSource';

/**
 * The value of an arg as it stands between the braces of a source snippet: JSON, with the elements in
 * it as tags. Also deep in an array or an object: Preact's elements point back to the arg once they
 * are drawn, so plain JSON would throw and take the story down with it.
 */
export function valueSource(
  value: unknown,
  elementSource: (value: unknown) => string | undefined = () => undefined,
): string {
  const tags: string[] = [];
  try {
    const json = JSON.stringify(value, (_key, inner: unknown) => {
      const tag = numbersSource(inner) ?? elementSource(inner);
      return tag === undefined ? inner : `\u0000${String(tags.push(tag) - 1)}`;
    });
    return json.replaceAll(/"\\u0000(\d+)"/gu, (_, at) => tags[Number(at)] ?? '');
  } catch {
    return '...'; // a circle, a bigint, or a symbol, for which there is no JSON
  }
}

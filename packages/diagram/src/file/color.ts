/**
 * The colors of a file. Only what is certainly a color gets through: the value ends in an attribute of the picture, where
 * `url(…)` would fetch something.
 */
const COLOR =
  /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/+-]+(?:deg)?[\d\s.,%/+-]*\))$/iu;
/** One color for a light page and one for a dark one: the paper here is light. */
const PAIR = /^light-dark\((?<light>(?:[^(),]|\([^()]*\))+),/iu;

/** The color, or nothing for `none` and for what is no color. `default` is what the caller says. */
export function colorOf(value: string | undefined, standard?: string): string | undefined {
  if (value === undefined) return standard;
  const text = value.trim();
  if (text === 'default') return standard;
  const light = PAIR.exec(text)?.groups?.['light'];
  if (light !== undefined) return colorOf(light, standard);
  if (text === 'none' || text === '' || !COLOR.test(text)) return undefined;
  return text;
}

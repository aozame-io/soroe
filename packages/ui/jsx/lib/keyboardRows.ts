/** The rows of a plane as they are drawn: every key in parts, and the typing keys mixed where asked. */
import type { KeyboardKey, KeyboardKeyParts, KeyboardLayout } from './keyboardKeys';

const partsOf = (key: KeyboardKey): KeyboardKeyParts =>
  typeof key === 'string' ? { type: key } : key;

/** A key that does nothing only keeps its place free. */
export const isGap = (key: KeyboardKeyParts): boolean =>
  (key.type ?? '') === '' &&
  key.act === undefined &&
  key.change === undefined &&
  key.to === undefined;

const widthOf = (keys: readonly KeyboardKey[]): number =>
  keys.reduce((sum, key) => sum + (partsOf(key).span ?? 1), 0);

/** How many columns the widest row of all planes has: the keyboard is as wide on each of them. */
export const columnsOf = (layout: KeyboardLayout): number =>
  Math.max(1, ...Object.values(layout.planes).flatMap((rows) => rows.map(widthOf)));

/** A key that only types one visible character: those change places when the keys are mixed. */
const isMixed = (key: KeyboardKeyParts): boolean =>
  key.type !== undefined && key.type.trim() !== '' && key.label === undefined && !isGap(key);

/** Numbers to mix by, which nobody can foresee. As many as the keys of a large plane. */
export function randoms(): number[] {
  return [...crypto.getRandomValues(new Uint32Array(64))];
}

/**
 * The rows of a plane. With `mix`, the typing keys stand at each other's places, in the order of the
 * numbers: the same numbers give the same order, so that the keys stay where they are while drawn
 * again.
 */
export function rowsOf(
  plane: readonly (readonly KeyboardKey[])[],
  mix?: readonly number[],
): KeyboardKeyParts[][] {
  const rows = plane.map((keys) => keys.map(partsOf));
  if (mix === undefined || mix.length === 0) return rows;
  const typing = rows.flat().filter(isMixed);
  const order = typing
    .map((_, at) => at)
    .toSorted((a, b) => (mix[a % mix.length] ?? 0) - (mix[b % mix.length] ?? 0) || a - b);
  let next = 0;
  return rows.map((keys) =>
    keys.map((key) => {
      if (!isMixed(key)) return key;
      const from = typing[order[next] ?? next] ?? key;
      next += 1;
      // The place keeps its width; the key brings what it types and how it is named
      const { span: _own, ...brought } = from;
      return key.span === undefined ? brought : { ...brought, span: key.span };
    }),
  );
}

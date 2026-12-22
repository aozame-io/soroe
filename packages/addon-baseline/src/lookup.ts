/** Finds the compat key of a CSS function, unit or property value, and of an HTML attribute. */
import type { Entry } from './shared';

const TYPE = /^css\.types\.(?:[\w-]+\.)*(?<name>[a-z][\w-]*)$/u;
const VIEWPORT = 'css.types.length.viewport_percentage_units';
const UNITS: readonly [pattern: RegExp, key: string][] = [
  [/^cq(?:w|h|i|b|min|max)$/u, 'css.types.length.container_query_length_units'],
  [/^dv(?:w|h|i|b|min|max)$/u, `${VIEWPORT}_dynamic`],
  [/^sv(?:w|h|i|b|min|max)$/u, `${VIEWPORT}_small`],
  [/^lv(?:w|h|i|b|min|max)$/u, `${VIEWPORT}_large`],
];

export type Lookup = {
  has: (key: string) => boolean;
  /** The keys of a function in the value of a property. */
  functionKey: (property: string, name: string) => string | undefined;
  unitKey: (unit: string) => string;
};

export function createLookup(keys: Readonly<Record<string, Entry>>): Lookup {
  const functions = new Map<string, string>();
  for (const key of Object.keys(keys)) {
    const name = TYPE.exec(key)?.groups?.['name'];
    if (name === undefined || key.startsWith('css.types.length.')) continue;
    const known = functions.get(name);
    // `css.types.color.oklch` over a detail of something else with the same last name
    if (known === undefined || key.length < known.length) functions.set(name, key);
  }
  const has = (key: string): boolean => Object.hasOwn(keys, key);
  return {
    has,
    functionKey: (property, name) =>
      [`css.properties.${property}.${name}_function`, `css.properties.${property}.${name}`].find(
        has,
      ) ?? functions.get(name),
    unitKey: (unit) =>
      UNITS.find(([pattern]) => pattern.test(unit))?.[1] ?? `css.types.length.${unit}`,
  };
}

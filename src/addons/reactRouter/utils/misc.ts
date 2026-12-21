// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
export function hasOwnProperty<T extends object, K extends PropertyKey>(
  obj: T,
  prop: K,
): obj is T & Record<K, unknown> {
  return Object.hasOwn(obj, prop);
}

/** Throws (and warns, as the original addon does) when a route helper gets an invalid argument. */
export function invariant(value: boolean, message: string): asserts value {
  if (!value) {
    console.warn('Test invariant failed:', message);
    throw new Error(message);
  }
}

export function castArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}

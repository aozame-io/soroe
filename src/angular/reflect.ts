/**
 * The two functions of the `Reflect` metadata proposal that Angular's JIT reads constructor
 * parameter types through (`design:paramtypes`, written by the compiled decorators). Components
 * compiled by the Angular plugin import this file first. A project that loads `reflect-metadata`
 * itself keeps that one.
 */
type Key = string | symbol | undefined;

const store = new WeakMap<object, Map<Key, Map<unknown, unknown>>>();

function entries(
  target: object,
  property: Key,
  create: boolean,
): Map<unknown, unknown> | undefined {
  let byProperty = store.get(target);
  if (byProperty === undefined) {
    if (!create) return undefined;
    byProperty = new Map();
    store.set(target, byProperty);
  }
  let found = byProperty.get(property);
  if (found === undefined && create) {
    found = new Map();
    byProperty.set(property, found);
  }
  return found;
}

const reflect: Record<string, unknown> = Reflect;

if (typeof reflect['metadata'] !== 'function') {
  reflect['metadata'] =
    (key: unknown, value: unknown) =>
    (target: object, property?: Key): void => {
      entries(target, property, true)?.set(key, value);
    };
  reflect['defineMetadata'] = (key: unknown, value: unknown, target: object, property?: Key) => {
    entries(target, property, true)?.set(key, value);
  };
  reflect['getOwnMetadata'] = (key: unknown, target: object, property?: Key): unknown =>
    entries(target, property, false)?.get(key);
}

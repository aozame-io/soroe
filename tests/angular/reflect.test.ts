/** The part of the `Reflect` metadata proposal that Angular's JIT compiler reads. */
import { afterAll, expect, test } from 'bun:test';

type Metadata = {
  metadata: (key: unknown, value: unknown) => (target: object, property?: string) => void;
  defineMetadata: (key: unknown, value: unknown, target: object, property?: string) => void;
  getOwnMetadata: (key: unknown, target: object, property?: string) => unknown;
};
const reflect = Reflect as unknown as Partial<Metadata> & Record<string, unknown>;

afterAll(() => {
  ['metadata', 'defineMetadata', 'getOwnMetadata'].forEach((name) => {
    Reflect.deleteProperty(reflect, name);
  });
});

test('keeps what decorators write, by class and by member', async () => {
  expect(reflect.metadata).toBeUndefined();
  await import('../../src/angular/reflect');
  class A {}
  class B {}
  reflect.metadata?.('design:paramtypes', [String])(A);
  reflect.metadata?.('design:type', Number)(A.prototype, 'count');
  reflect.defineMetadata?.('note', 'x', A, 'field');
  expect(reflect.getOwnMetadata?.('design:paramtypes', A)).toEqual([String]);
  expect(reflect.getOwnMetadata?.('design:type', A.prototype, 'count')).toBe(Number);
  expect(reflect.getOwnMetadata?.('note', A, 'field')).toBe('x');
  // nothing was written for these
  expect(reflect.getOwnMetadata?.('design:paramtypes', B)).toBeUndefined();
  expect(reflect.getOwnMetadata?.('design:type', A.prototype, 'other')).toBeUndefined();
  expect(reflect.getOwnMetadata?.('other', A)).toBeUndefined();
});

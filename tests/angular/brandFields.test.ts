import { expect, test } from 'bun:test';

import { withoutBrandFields } from '../../src/compile/angular/brandFields';
import { compileAngular } from '../../src/compile/plugins/angular';

test('a field that only marks a type is not left in the class, as in TypeScript', () => {
  const code = `declare const tag: unique symbol;
export class Command<T> {
  [tag]: T;
  private readonly [tag]?: T;
  [other]: T;
  constructor(readonly name: string) {}
}
`;
  const out = withoutBrandFields(code);
  expect(out).not.toContain('[tag]');
  expect(out).toContain('  [other]: T;');
  expect(out.length).toBe(code.length);
  const plain = 'const tag = Symbol("tag");\nclass A { [tag]: number; }';
  expect(withoutBrandFields(plain)).toBe(plain);
  expect(compileAngular(`${out}@Injectable() class B {}`, '/a.ts')).not.toContain('tag');
});

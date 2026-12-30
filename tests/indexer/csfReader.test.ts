/** What the index reads from the text of a story file: assignments, comments, `.test()` calls. */
import { describe, expect, test } from 'bun:test';

import { analyzeCsf } from '../../src/compile/indexer/indexer';

describe('analyzeCsf lookups that are found once per file', () => {
  // The answers are Storybook's (11.1): it reads `storyName`, and only on the story itself
  test('first storyName wins; `name`, members of other objects and similar names are not read', () => {
    const code = `
export default { title: 'T' };
export const A = {};
A.storyName = 'First';
A.storyName = 'Second';
export const AB = {};
other.AB.storyName = 'From member';
other.AB.play = () => {};
export const B = () => null;
B.name = 'Assigned name';
export const C = {};
C.names = 'not a name';
C.play2 = () => {};
export const D = {};
D.play = async () => {};
export async function E() {}
`;
    const info = analyzeCsf(code, 'x.stories.ts', 'x.stories.ts');
    const by = new Map(info.stories.map((s) => [s.exportName, s]));
    expect(info.stories.map((s) => s.exportName)).toEqual(['A', 'AB', 'B', 'C', 'D', 'E']);
    expect(by.get('A')?.name).toBe('First');
    expect(by.get('AB')?.name).toBe('AB');
    expect(by.get('AB')?.tags).toEqual([]);
    expect(by.get('B')?.name).toBe('B');
    expect(by.get('C')?.name).toBe('C');
    expect(by.get('C')?.tags).toEqual([]);
    expect(by.get('D')?.tags).toEqual(['play-fn']);
    // an async function has no source to show (only plain declarations do)
    expect(by.get('E')?.source).toBeUndefined();
  });

  // As Storybook's indexer (10.6): Angular story files often export the component they made
  test('exported classes and enums are not stories', () => {
    const code = `
@Component({ selector: 'app-wrapper', template: '' })
export class WrapperComponent {}
export abstract class Base {}
export enum Size { S }
export const enum Tone { Info }
export default { title: 'T' };
// export class Primary {}
export const Primary = {};
`;
    const info = analyzeCsf(code, 'x.stories.ts', 'x.stories.ts');
    expect(info.stories.map((s) => s.exportName)).toEqual(['Primary']);
  });

  test('a comment behind the last value, and tests named in comments', () => {
    const code = `
// Primary.test('commented out', () => {});
export default {
  title: 'Shop/Menu' // the last member has no comma
};
export const Primary = {
  tags: ['a', /* 'ghost', it's */ 'b'] // same here
};
Primary.test('it\\'s real', async () => {});
export const __namedExportsOrder = ['Primary' /* , 'Ghost' */];
`;
    const info = analyzeCsf(code, 'x.stories.ts', 'x.stories.ts');
    expect(info.ownTitle).toBe('Shop/Menu');
    expect(info.stories).toMatchObject([
      { exportName: 'Primary', tags: ['a', 'b'], tests: ["it's real"] },
    ]);
  });

  test('two files in a row do not share what was found', () => {
    const a = analyzeCsf(
      `export default {};\nexport const S = {};\nS.storyName = 'In a';`,
      'a.ts',
      'a.ts',
    );
    const b = analyzeCsf(`export default {};\nexport const S = { name: 'In b' };`, 'b.ts', 'b.ts');
    expect(a.stories[0]?.name).toBe('In a');
    expect(b.stories[0]?.name).toBe('In b');
  });
});

test('a stories file without a default export is an error, as in Storybook', () => {
  const read = (code: string): unknown => analyzeCsf(code, 'x.stories.ts', 'x.stories.ts');
  expect(() => read('export const Primary = {};')).toThrow('missing default export');
  // CSF Factories have none: the meta is the receiver of `.story()`
  const factory =
    "const meta = preview.meta({ title: 'A' });\nexport const Primary = meta.story({});";
  expect(() => read(factory)).not.toThrow();
  expect(() =>
    read('const meta = make();\nexport default meta;\nexport const A = {};'),
  ).not.toThrow();
});

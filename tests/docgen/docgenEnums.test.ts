/** Docgen: unions that include `null`, TypeScript enums and `@ignore` (as Storybook 11.1 shows them). */
import { describe, expect, test } from 'bun:test';

import { componentDocs } from '../../src/compile/docgen/react';
import { describeType } from '../../src/shared/docgen/source';

describe('choices read from types', () => {
  test('null stays a choice of a union of literals and of a boolean (Storybook 11.1)', () => {
    expect(describeType("'solid' | 'ghost' | null")).toEqual({
      name: 'enum',
      raw: '"solid" | "ghost" | null',
      value: [{ value: '"solid"' }, { value: '"ghost"' }, { value: 'null' }],
    });
    expect(describeType('boolean | null | undefined')).toEqual({
      name: 'enum',
      raw: 'boolean | null',
      value: [{ value: 'true' }, { value: 'false' }, { value: 'null' }],
    });
    // Nothing to choose from: these stay what they were
    expect(describeType('string | null').name).toBe('union');
    expect(describeType('null').name).toBe('null');
  });

  test('a prop typed with an enum lists its values; `@ignore` leaves a prop out', () => {
    const src = `
      export enum Tone { Neutral = 'neutral', Danger = 'danger' }
      enum Level { Low, Mid, High = 10, Top }
      type Props = {
        tone?: Tone;
        level?: Level;
        /** @ignore */
        secret?: string;
        /** Shown. */
        label: string;
      };
      export const Badge = ({ tone = Tone.Danger, level = Level.Top, label }: Props) => null;
    `;
    const [doc] = componentDocs(src, '/virtual/Badge.tsx');
    const props = doc?.info.props ?? {};
    expect(Object.keys(props)).toEqual(['tone', 'level', 'label']);
    expect(props['tone']).toMatchObject({
      type: {
        name: 'enum',
        raw: '"neutral" | "danger"',
        value: [{ value: '"neutral"' }, { value: '"danger"' }],
      },
      defaultValue: { value: "'danger'" },
    });
    expect(props['level']).toMatchObject({
      type: { name: 'enum', raw: '0 | 1 | 10 | 11' },
      defaultValue: { value: '11' },
    });
  });
});

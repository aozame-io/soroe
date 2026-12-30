/** The kept docgen of packages gives back every part of a component's docs, or nothing of them. */
import { expect, test } from 'bun:test';

import type { ComponentDoc } from '../../src/compile/docgen/react';
import { Entry } from '../../src/compile/docgen/storedDocs';
import { readJson } from '../../src/shared/model/read';

const doc: ComponentDoc = {
  name: 'Card',
  exported: 'default',
  info: {
    displayName: 'Card',
    description: '',
    props: {
      tones: {
        required: true,
        description: 'Which ones.',
        type: {
          name: 'union',
          raw: "Tone[] | 'all'",
          value: [
            { name: 'Array', value: [{ name: 'string' }] },
            { name: 'enum', value: [{ value: "'all'" }] },
          ],
        },
        defaultValue: { value: "'all'" },
        source: '/p/base.d.ts',
        parent: 'Base',
        tags: { deprecated: ['Use tone', ''] },
      },
    },
    events: { close: { description: 'Closed.' } },
    slots: { default: { description: '' } },
    exposed: { focus: { description: '' } },
  },
  jsDocTags: { summary: ['A card.'] },
  file: '/p/Card.d.ts',
};

const kept = (value: unknown): unknown => readJson(Entry, JSON.stringify(value));

test('a component is read back with everything it was kept with', () => {
  expect(kept({ doc, node: 3 })).toEqual({
    doc,
    node: 3,
  });
  expect(kept({ doc: null, node: 0 })).toEqual({ doc: null, node: 0 });
});

test('one with a part of another shape is not used at all', () => {
  const wrong = { ...doc, info: { ...doc.info, props: 5 } };
  expect(kept({ doc: wrong, node: 3 })).toBeUndefined();
  expect(kept({ doc, node: -1 })).toBeUndefined();
  expect(kept({ doc })).toBeUndefined();
});

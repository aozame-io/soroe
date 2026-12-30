/** Custom Elements Manifests come from many tools: what one wrote in another shape is left out alone. */
import { expect, test } from 'bun:test';

import { manifestDeclaration } from '../../src/shared/docgen/cem';
import { Manifest } from '../../src/shared/docgen/cemModel';
import { read } from '../../src/shared/model/read';

const manifest = read(Manifest, {
  schemaVersion: '1.0.0',
  modules: [
    'not a module',
    {
      path: 'x.js',
      declarations: [
        5,
        {
          name: 'X',
          tagName: 'x-odd',
          description: { text: 'not a text' },
          summary: 'Kept.',
          deprecated: 1,
          mixins: 'none',
          members: [
            { kind: 'field', name: 'size', type: 'string', default: 4, readonly: true },
            { kind: 'accessor', name: 'other' },
            { kind: 'method', name: 'go', parameters: [{ name: 'to' }, { type: 'x' }] },
            { kind: 'field' },
          ],
          events: { name: 'no list' },
          slots: [{ name: '' }],
        },
      ],
      exports: [{ kind: 'js', name: 'X', declaration: 'X' }],
    },
  ],
});

test('parts of the wrong kind are left out, and the element keeps the others', () => {
  if (manifest === undefined) throw new Error('no manifest');
  expect(manifestDeclaration(manifest, 'x-odd')).toEqual({
    name: 'X',
    tagName: 'x-odd',
    summary: 'Kept.',
    members: [
      { kind: 'field', name: 'size', readonly: true },
      { name: 'other' },
      { kind: 'method', name: 'go', parameters: [{ name: 'to' }] },
    ],
    attributes: [],
    events: [],
    slots: [{ name: '' }],
    cssProperties: [],
    cssParts: [],
    cssStates: [],
  });
});

test('data that is no manifest has no elements', () => {
  expect(['text', [], {}, { modules: 5 }].map((v) => read(Manifest, v)?.modules ?? [])).toEqual([
    [],
    [],
    [],
    [],
  ]);
});

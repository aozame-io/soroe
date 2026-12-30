/** Arg types from Compodoc's `documentation.json`, read as `@storybook/angular` reads it. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import type { ArgType, ArgTypes } from '../../src/shared/types';
import { argTypesFor, setCompodocJson } from '../../src/story/angular/compodoc';
import { setupDom } from '../support/dom';

setupDom();

afterEach(() => {
  setCompodocJson(undefined);
});

const member = (name: string, more: Record<string, unknown> = {}): Record<string, unknown> => ({
  name,
  description: '',
  rawdescription: '\n',
  optional: false,
  line: 1,
  ...more,
});

/** A component as Compodoc 1.2 writes it (the keys the reader uses). */
const BUTTON = {
  name: 'ButtonComponent',
  type: 'component',
  propertiesClass: [
    member('internal', { type: 'string', defaultValue: "'x'", optional: true }),
    member('box', { type: 'ElementRef', decorators: [{ name: 'ViewChild' }] }),
    member('items', { decorators: [{ name: 'ContentChildren' }] }),
    member('wrapped', { type: 'Wrapper', decorators: [{ name: 'HostBinding' }] }),
  ],
  methodsClass: [
    member('add', {
      args: [
        { name: 'a', type: 'number' },
        { name: 'b', type: 'number', optional: true },
      ],
      returnType: 'number',
      rawdescription: 'Adds.',
    }),
  ],
  inputsClass: [
    member('label', { type: 'string', defaultValue: "'Button'", rawdescription: 'The text.' }),
    member('disabled', { type: 'boolean', defaultValue: 'false' }),
    member('count', { type: 'number', defaultValue: '3', required: false }),
    member('size', { type: 'ButtonSize', defaultValue: "'md'" }),
    member('accent', { type: 'Accent', defaultValue: 'Accent.Normal' }),
    member('pair', { type: '"a" | "b"' }),
    member('data', { type: 'Record<string, number>', defaultValue: '{}' }),
    member('nothing', { defaultValue: 'null' }),
    member('missing', { defaultValue: 'undefined' }),
    member('flag', { defaultValue: 'true' }),
    member('documented', {
      type: 'string',
      jsdoctags: [
        { tagName: { escapedText: 'deprecated' }, comment: '<p>old</p>' },
        { tagName: { escapedText: 'default' }, comment: '<p>from the doc</p>' },
      ],
    }),
    member('value', {
      type: 'number',
      line: 40,
      description: '<p>The value.</p>',
      rawdescription: undefined,
    }),
  ],
  outputsClass: [
    member('pressed', { type: 'EventEmitter', defaultValue: 'new EventEmitter<Event>()' }),
    member('value', { type: 'number', line: 40 }),
  ],
};

const JSON_DOC = {
  components: [BUTTON, { name: 'Twice', type: 'component', inputsClass: [member('first')] }],
  directives: [{ name: 'Twice', type: 'directive', inputsClass: [member('second')] }],
  pipes: [],
  injectables: [
    {
      name: 'Store',
      type: 'injectable',
      properties: [member('state', { type: 'number', defaultValue: '0' })],
      methods: [member('load', { args: [], returnType: 'void' })],
    },
  ],
  classes: [],
  miscellaneous: {
    typealiases: [
      { name: 'ButtonSize', rawtype: 'Sizes' },
      { name: 'Sizes', rawtype: '"sm" | "md" | "lg"' },
      { name: 'Loop', rawtype: 'Loop' },
    ],
    enumerations: [
      {
        name: 'Accent',
        childs: [
          { name: 'Normal', value: 'normal' },
          { name: 'High', value: 'high' },
        ],
      },
      { name: 'Wrapper', childs: [{ name: 'A' }, { name: 'B' }] },
    ],
  },
};

/** The rows of a class of the file, asked for as the docs do. */
function rowsOf(name: string, json: unknown): ArgTypes {
  setCompodocJson(json);
  const component = class {};
  Object.defineProperty(component, 'name', { value: name });
  return argTypesFor(component) ?? {};
}

const brief = (row: ArgType | undefined): unknown[] => [
  row?.table?.category,
  typeof row?.type === 'object' ? row.type.name : row?.type,
  row?.table?.type?.summary,
  row?.table?.defaultValue?.summary,
];

describe('the rows of a class', () => {
  // read once the DOM is there: a default from a doc comment is HTML
  let rows: Record<string, ArgType> = {};
  beforeAll(() => {
    rows = rowsOf('ButtonComponent', JSON_DOC);
  });

  test("rows come by section, in Storybook's order", () => {
    expect(Object.keys(rows)).toEqual([
      'internal',
      'wrapped',
      'label',
      'disabled',
      'count',
      'size',
      'accent',
      'pair',
      'data',
      'nothing',
      'missing',
      'flag',
      'documented',
      'value',
      'pressed',
      'valueChange',
      'add',
      'box',
      'items',
    ]);
  });

  test('inputs: type, default and description', () => {
    expect(brief(rows['label'])).toEqual(['inputs', 'string', 'string', 'Button']);
    expect(rows['label']?.description).toBe('The text.');
    expect(brief(rows['disabled'])).toEqual(['inputs', 'boolean', 'boolean', 'false']);
    expect(brief(rows['count'])).toEqual(['inputs', 'number', 'number', '3']);
    expect(brief(rows['data'])).toEqual(['inputs', 'other', 'Record<string, number>', '{}']);
    expect(brief(rows['flag'])).toEqual(['inputs', 'boolean', undefined, 'true']);
    expect(brief(rows['nothing'])).toEqual(['inputs', 'other', undefined, undefined]);
    expect(brief(rows['missing'])[3]).toBeUndefined();
    expect(brief(rows['documented'])).toEqual(['inputs', 'string', 'string', 'from the doc']);
    expect(rows['value']?.description).toBe('<p>The value.</p>');
  });

  test('required unless Compodoc says optional or not required', () => {
    expect(rows['label']?.type).toMatchObject({ required: true });
    expect(rows['count']?.type).toMatchObject({ required: false });
    expect(rows['internal']?.type).toMatchObject({ required: false });
    expect(rows['add']?.type).toMatchObject({ required: false });
  });

  test('aliases and enums give their values', () => {
    expect(rows['size']?.type).toMatchObject({ name: 'enum', value: ['sm', 'md', 'lg'] });
    expect(rows['accent']?.type).toMatchObject({ name: 'enum', value: ['normal', 'high'] });
    expect(rows['pair']?.type).toMatchObject({ name: 'enum', value: ['a', 'b'] });
    // an enum without written values, and a type that is no list of literals
    expect(rows['wrapped']?.type).toMatchObject({ name: 'other', value: 'empty-enum' });
    expect(rows['data']?.type).toMatchObject({ name: 'other', value: 'empty-enum' });
  });

  test('outputs are actions; a model is an input and a ...Change output', () => {
    expect(rows['pressed']).toMatchObject({ action: 'pressed', table: { category: 'outputs' } });
    expect(brief(rows['pressed'])[3]).toBeUndefined();
    expect(brief(rows['value'])).toEqual(['inputs', 'number', 'number', undefined]);
    expect(rows['valueChange']).toMatchObject({
      action: 'valueChange',
      table: { category: 'outputs', type: { summary: '(e: number) => void' } },
    });
  });

  test('methods show their signature; queries get their own sections', () => {
    expect(brief(rows['add'])).toEqual([
      'methods',
      'other',
      '(a: number, b?: number) => number',
      undefined,
    ]);
    expect(rows['add']?.description).toBe('Adds.');
    expect(brief(rows['box'])[0]).toBe('view child');
    expect(brief(rows['items'])[0]).toBe('content children');
  });

  test('a service gives its properties and methods', () => {
    const found = rowsOf('Store', JSON_DOC);
    expect(Object.keys(found)).toEqual(['state', 'load']);
    expect(brief(found['load'])[2]).toBe('() => void');
  });

  test('an alias that names itself ends', () => {
    const loop = { name: 'L', type: 'component', inputsClass: [member('a', { type: 'Loop' })] };
    const found = rowsOf('L', { ...JSON_DOC, components: [loop] });
    expect(found['a']?.type).toMatchObject({ value: 'empty-enum' });
  });
});

test('what does not fit is left out, and the rest of the class keeps its rows', () => {
  const odd = {
    name: 'Odd',
    type: 'component',
    inputsClass: [
      member('label', { type: 5, defaultValue: 1, rawdescription: [], description: 'Shown.' }),
      { type: 'string' },
      'text',
      member('empty', { type: 'string', jsdoctags: [{ tagName: { escapedText: 'default' } }] }),
      member('long', { type: 'string', rawdescription: 'a'.repeat(20_001) }),
    ],
    methodsClass: 'none',
  };
  const rows = rowsOf('Odd', { components: [null, { name: 1 }, odd], miscellaneous: [] });
  expect(Object.keys(rows)).toEqual(['label', 'empty', 'long']);
  expect(rows['label']?.description).toBe('Shown.');
  expect(brief(rows['label'])).toEqual(['inputs', 'other', undefined, undefined]);
  // A tag without a text says nothing
  expect(brief(rows['empty'])[3]).toBeUndefined();
  expect(rows['long']?.description).toHaveLength(20_000);
});

describe('argTypesFor', () => {
  class ButtonComponent {}
  class Minified {}
  class Unknown {}
  const docgen = { displayName: 'Unknown', description: '', argTypes: { own: { name: 'own' } } };

  test("Compodoc's rows when the project handed its JSON over", () => {
    setCompodocJson(JSON_DOC);
    expect(Object.keys(argTypesFor(ButtonComponent) ?? {})).toContain('label');
    // components come before directives of the same name, as in Storybook
    class Twice {}
    expect(Object.keys(argTypesFor(Twice) ?? {})).toEqual(['first']);
  });

  test("a class whose name the build shortened is found by its docgen's name", () => {
    setCompodocJson(JSON_DOC);
    Reflect.set(Minified, '__docgenInfo', { displayName: 'ButtonComponent', argTypes: {} });
    expect(Object.keys(argTypesFor(Minified) ?? {})).toContain('label');
  });

  test("Soroe's own docgen otherwise", () => {
    Reflect.set(Unknown, '__docgenInfo', docgen);
    expect(argTypesFor(Unknown)).toEqual({ own: { name: 'own' } });
    setCompodocJson(JSON_DOC);
    expect(argTypesFor(Unknown)).toEqual({ own: { name: 'own' } });
    setCompodocJson('not json');
    expect(argTypesFor(Unknown)).toEqual({ own: { name: 'own' } });
    expect(argTypesFor('app-button')).toBeUndefined();
  });
});

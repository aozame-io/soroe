import { describe, expect, test } from 'bun:test';
/**
 * From docgen to Controls: the arg types Storybook's `extractArgTypes` gives for React and Vue
 * components, how the preview finds a component's docgen (registry), and the controls `prepareStory`
 * ends up with. The modules the build writes beside each story file are in docgenSidecar.test.ts.
 */

import type { DocgenInfo } from '../../src/compile/docgen/types';
import {
  argTypesFromDocgen,
  componentArgTypes,
  docgenDescription,
  vueArgTypes,
} from '../../src/shared/docgen/argTypes';
import { docgenOf, registerDocgen, type DocgenRow } from '../../src/shared/docgen/registry';
import { prepareStory } from '../../src/story/run/compose';
import { rendererOptions } from '../../src/story/run/rendererOptions';

const info = (
  displayName: string,
  props: DocgenInfo['props'] = {},
  description = '',
): DocgenInfo => ({
  displayName,
  description,
  props,
});

const BUTTON = info(
  'Button',
  {
    label: { required: true, description: 'Text', type: { name: 'string' } },
    size: {
      required: false,
      description: '',
      type: {
        name: 'enum',
        raw: '"sm" | "md" | "lg"',
        value: [{ value: '"sm"' }, { value: '"md"' }, { value: '"lg"' }],
      },
      defaultValue: { value: "'md'" },
    },
    count: { required: false, description: '', type: { name: 'number' } },
    on: { required: false, description: '', type: { name: 'boolean' } },
    style: { required: false, description: '', type: { name: 'object', raw: '{ a: 1 }' } },
    items: { required: false, description: '', type: { name: 'Item[]', raw: 'Item[]' } },
    onClick: { required: false, description: '', type: { name: '() => void', raw: '() => void' } },
    run: { required: false, description: '', type: { name: 'Function' } },
    product: { required: false, description: '', type: { name: 'Product', raw: 'Product' } },
  },
  'A button.',
);

describe('argTypesFromDocgen', () => {
  test('turns each prop into a Storybook arg type', () => {
    const Button = Object.assign(() => null, { __docgenInfo: BUTTON });
    const types = argTypesFromDocgen(Button) ?? {};
    expect(types['label']).toEqual({
      name: 'label',
      description: 'Text',
      type: { name: 'string', required: true },
      table: { type: { summary: 'string' } },
    });
    expect(types['size']).toMatchObject({
      type: { name: 'enum', value: ['sm', 'md', 'lg'], required: false },
      table: { type: { summary: '"sm" | "md" | "lg"' }, defaultValue: { summary: "'md'" } },
    });
    expect(
      Object.fromEntries(
        Object.entries(types).map(([k, at]) => [
          k,
          typeof at.type === 'object' ? at.type.name : at.type,
        ]),
      ),
    ).toMatchObject({
      count: 'number',
      on: 'boolean',
      style: 'object',
      items: 'array',
      onClick: 'function',
      run: 'function',
      product: 'other',
    });
    expect(docgenDescription(Button)).toBe('A button.');
    expect(argTypesFromDocgen(() => null)).toBeUndefined();
    expect(
      docgenDescription(Object.assign(() => null, { __docgenInfo: info('X') })),
    ).toBeUndefined();
  });

  test('enum values that are not JSON keep their text', () => {
    const C = Object.assign(() => null, {
      __docgenInfo: info('C', {
        v: {
          required: true,
          description: '',
          type: { name: 'enum', value: [{ value: "'a'" }, { value: '1' }] },
        },
      }),
    });
    expect(argTypesFromDocgen(C)?.['v']?.type).toEqual({
      name: 'enum',
      value: ['a', 1],
      required: true,
    });
  });
});

describe('registry', () => {
  test('ties docgen to the imported components, the meta component and names', () => {
    function Card(): null {
      return null;
    }
    function Renamed(): null {
      return null;
    }
    const ns = { Card, default: Renamed };
    const meta = {
      component: Card,
      subcomponents: { Item: Object.assign(() => null, { displayName: 'Item' }) },
    };
    const rows: DocgenRow[] = [
      [ns, 'Card', info('Card')],
      [ns, 'default', info('Other')],
      [null, 'Item', info('Item')],
    ];
    registerDocgen({ default: meta }, rows);
    expect(docgenOf(Card)).toEqual(info('Card'));
    expect(docgenOf(Renamed)).toEqual(info('Other'));
    expect(docgenOf(meta.subcomponents.Item)).toEqual(info('Item'));
    // a hot update swaps the function: its name still finds the docgen
    const swapped = Object.assign(() => null, { displayName: 'Card' });
    expect(docgenOf(swapped)).toEqual(info('Card'));
    expect(docgenOf(undefined)).toBeUndefined();
    expect(docgenOf(Object.assign(() => null, { __docgenInfo: 'own' }))).toBe('own');
    registerDocgen(undefined, []);
    registerDocgen({ default: 1 }, []);
  });
});

describe('vueArgTypes', () => {
  test('docgen props and events, as Storybook Vue lists them', () => {
    const C = {
      __docgenInfo: { ...info('C', BUTTON.props), events: { click: { description: 'Clicked' } } },
    };
    const types = vueArgTypes(C) ?? {};
    expect(types['label']?.table?.category).toBe('props');
    expect(types['click']).toEqual({
      name: 'click',
      description: 'Clicked',
      type: { name: 'other', value: 'void' },
      control: false,
      table: { category: 'events' },
    });
  });

  test('runtime props when there is no docgen', () => {
    const types = vueArgTypes({
      props: {
        title: String,
        size: { type: [String, Number], default: 2, required: true },
        data: { type: Object, default: () => ({}) },
      },
    });
    expect(types?.['title']).toMatchObject({ type: { name: 'string', required: false } });
    expect(types?.['size']).toMatchObject({
      type: { name: 'union', required: true },
      table: { type: { summary: 'string | number' }, defaultValue: { summary: '2' } },
    });
    expect(types?.['data']?.table?.defaultValue).toBeUndefined();
    expect(Object.keys(vueArgTypes({ props: ['a', 1] }) ?? {})).toEqual(['a']);
    expect(vueArgTypes({})).toBeUndefined();
    expect(vueArgTypes('x')).toBeUndefined();
  });
});

describe('componentArgTypes and prepareStory', () => {
  const Button = Object.assign(() => null, { __docgenInfo: BUTTON });

  test('parameters.docs.extractArgTypes replaces the renderer one', () => {
    expect(componentArgTypes(undefined, {}, argTypesFromDocgen)).toEqual({});
    expect(componentArgTypes(Button, {}, undefined)).toEqual({});
    expect(
      componentArgTypes(
        Button,
        { docs: { extractArgTypes: () => ({ x: { name: 'x' } }) } },
        argTypesFromDocgen,
      ),
    ).toEqual({ x: { name: 'x' } });
    expect(componentArgTypes(Button, { docs: { extractArgTypes: () => 1 } }, undefined)).toEqual(
      {},
    );
  });

  test('docgen gives controls for args the story never set; story argTypes still win', () => {
    const prepared = prepareStory(
      'Primary',
      { args: { label: 'Hi' }, argTypes: { count: { control: { type: 'range' } } } },
      { title: 'Button', component: Button },
      {},
      undefined,
      rendererOptions({
        render: async () => {},
        unmount: () => {},
        extractArgTypes: argTypesFromDocgen,
      }),
    );
    const { argTypes } = prepared;
    expect(argTypes['size']).toMatchObject({
      options: ['sm', 'md', 'lg'],
      control: { type: 'radio' },
    });
    expect(argTypes['on']?.control).toEqual({ type: 'boolean' });
    expect(argTypes['label']?.control).toEqual({ type: 'text' });
    expect(argTypes['count']?.control).toEqual({ type: 'range' });
    expect(argTypes['items']?.control).toEqual({ type: 'object' });
    expect(argTypes['onClick']?.control).toEqual({ type: 'function' });
  });

  test('more than 5 enum values give a select', () => {
    const values = ['a', 'b', 'c', 'd', 'e', 'f'].map((v) => ({ value: JSON.stringify(v) }));
    const Wide = Object.assign(() => null, {
      __docgenInfo: info('Wide', {
        v: { required: false, description: '', type: { name: 'enum', value: values } },
      }),
    });
    const prepared = prepareStory('S', {}, { title: 'W', component: Wide }, {}, undefined, {
      extractArgTypes: argTypesFromDocgen,
    });
    expect(prepared.argTypes['v']?.control).toEqual({ type: 'select' });
  });
});

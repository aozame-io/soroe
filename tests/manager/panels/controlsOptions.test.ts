/** `parameters.controls`: include / exclude / matchers (preview) and expanded / sort / presetColors (panel). */
import { describe, expect, test } from 'bun:test';

import { serializable } from '../../../src/client/serialize';
import { filterArgTypes, groupByCategory } from '../../../src/csf/argTypes';
import { prepareStory } from '../../../src/story/compose';
import type { ArgType } from '../../../src/types';
import { setupDom } from '../../dom';

setupDom('<div id="app"></div>');

const prepare = (controls: Record<string, unknown>, args: Record<string, unknown>) =>
  prepareStory('Primary', { args }, { title: 'Button', parameters: { controls } }, {}, undefined, {
    defaultRender: () => null,
  });

describe('preview side', () => {
  test('include / exclude leave arg types out (array or RegExp, by name)', () => {
    const argTypes = { a: {}, b: { name: 'bee' }, c: {} };
    expect(Object.keys(filterArgTypes(argTypes))).toEqual(['a', 'b', 'c']);
    expect(Object.keys(filterArgTypes(argTypes, ['a', 'bee']))).toEqual(['a', 'b']);
    expect(Object.keys(filterArgTypes(argTypes, undefined, /^b/u))).toEqual(['a', 'c']);
    expect(Object.keys(filterArgTypes(argTypes, /a|c/u, ['c']))).toEqual(['a']);
    const story = prepare({ exclude: ['secret'] }, { label: 'x', secret: 1 });
    expect(Object.keys(story.argTypes)).toEqual(['label']);
    expect(Object.keys(prepare({ include: /^l/u }, { label: 'x', n: 1 }).argTypes)).toEqual([
      'label',
    ]);
    expect(Object.keys(prepare({ include: 'label' }, { label: 'x', n: 1 }).argTypes)).toEqual([
      'label',
      'n',
    ]);
  });

  test('categories keep their order, after the rows without one', () => {
    const at = (category?: string): ArgType =>
      category === undefined ? {} : { table: { category } };
    const groups = groupByCategory([
      ['b', at('events')],
      ['a', at()],
      ['c', at('events')],
    ]);
    expect([...groups].map(([name, rows]) => [name, rows.map(([k]) => k)])).toEqual([
      ['', ['a']],
      ['events', ['b', 'c']],
    ]);
    expect([...groupByCategory([['b', at('events')]]).keys()]).toEqual(['events']);
  });

  test('matchers pick color and date controls by arg name', () => {
    const story = prepare(
      { matchers: { color: /(background|color)$/iu, date: 'Date$' } },
      { iconColor: 'red', count: 1, startDate: 0, background: 3, label: 'x' },
    );
    const control = (k: string): unknown => story.argTypes[k]?.control;
    expect(control('iconColor')).toEqual({ type: 'color' });
    expect(control('startDate')).toEqual({ type: 'date' });
    // A color matcher only applies to strings.
    expect(control('background')).toEqual({ type: 'number' });
    expect(control('label')).toEqual({ type: 'text' });
    expect(control('count')).toEqual({ type: 'number' });
  });

  test('RegExp parameters reach the manager intact', () => {
    expect(serializable({ include: /^a/u })).toEqual({ include: /^a/u });
  });
});

describe('Controls panel', () => {
  const argTypes: Record<string, ArgType> = {
    zeta: { name: 'zeta', control: { type: 'text' }, description: 'Last one' },
    alpha: {
      name: 'alpha',
      control: { type: 'color' },
      table: { defaultValue: { summary: '#fff' } },
    },
    req: { name: 'req', control: { type: 'boolean' }, type: { name: 'boolean', required: true } },
  };
  const render = async (options: unknown, types = argTypes): Promise<HTMLElement> => {
    const { renderControls } = await import('../../../src/client/controls/controls');
    return renderControls({
      options,
      args: {},
      initialArgs: {},
      code: {},
      argTypes: types,
      globals: {},
      onChange: () => undefined,
      onCode: () => undefined,
      onReset: () => undefined,
    });
  };
  const names = (table: HTMLElement): string[] =>
    [...table.querySelectorAll('.soroe-col-name > span:first-child')].map((s) => s.textContent);
  const heads = (table: HTMLElement): string[] =>
    [...table.querySelectorAll('th')].map((th) => th.textContent).filter((t) => t !== '');

  test('compact by default, full documentation with expanded', async () => {
    expect(heads(await render(undefined))).toEqual(['Name', 'Control']);
    const full = await render({ expanded: true });
    expect(heads(full)).toEqual(['Name', 'Description', 'Default', 'Control']);
    expect(full.querySelector('.soroe-col-default code')?.textContent).toBe('#fff');
    // Nothing to control: the table documents the args instead.
    const docs = await render(undefined, { a: { name: 'a', control: false } });
    expect(heads(docs)).toEqual(['Name', 'Description', 'Default', 'Control']);
  });

  test('sort: none, alpha, requiredFirst', async () => {
    expect(names(await render({}))).toEqual(['zeta', 'alpha', 'req']);
    expect(names(await render({ sort: 'alpha' }))).toEqual(['alpha', 'req', 'zeta']);
    expect(names(await render({ sort: 'requiredFirst' }))).toEqual(['req', 'alpha', 'zeta']);
  });

  test('presetColors add swatches unless the control has its own', async () => {
    const table = await render({ presetColors: ['#000', { color: '#f00', title: 'Red' }] });
    const swatches = [...table.querySelectorAll('.soroe-swatch')].map((b) =>
      b.getAttribute('title'),
    );
    expect(swatches).toEqual(['#000', 'Red']);
    const own = await render(
      { presetColors: ['#000'] },
      { c: { name: 'c', control: { type: 'color', presetColors: ['#abc'] } } },
    );
    expect([...own.querySelectorAll('.soroe-swatch')].map((b) => b.getAttribute('title'))).toEqual([
      '#abc',
    ]);
  });
});

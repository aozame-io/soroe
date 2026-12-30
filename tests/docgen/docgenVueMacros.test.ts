/** Vue docgen besides props and emits: `defineModel`, slots, `defineExpose`, and their arg types. */
import { describe, expect, test } from 'bun:test';

import { vueDocgen } from '../../src/compile/docgen/vue';
import { vueArgTypes } from '../../src/shared/docgen/argTypes';

describe('vueDocgen: defineModel, slots and defineExpose', () => {
  test('defineModel is a prop with its update event', () => {
    const info = vueDocgen(
      `const model = defineModel<string>({ default: 'm' });
const open = defineModel<boolean>('open', { required: true });
const n = defineModel('count', { type: Number, default: 0 });
const bare = defineModel('bare');`,
      '/x/B.vue',
      'B',
    );
    expect(info?.props['modelValue']).toEqual({
      required: false,
      description: '',
      type: { name: 'string' },
      defaultValue: { value: "'m'" },
    });
    expect(info?.props['open']).toMatchObject({ required: true, type: { name: 'boolean' } });
    expect(info?.props['count']).toMatchObject({
      type: { name: 'number' },
      defaultValue: { value: '0' },
    });
    expect(info?.props['bare']?.required).toBe(false);
    expect(Object.keys(info?.events ?? {})).toEqual([
      'update:modelValue',
      'update:open',
      'update:count',
      'update:bare',
    ]);
  });

  test('slots come from defineSlots (with comments) and from the template', () => {
    const info = vueDocgen(
      `defineSlots<{
  /** Main content */
  default(props: { count: number }): unknown;
  footer(): unknown;
}>();`,
      '/x/B.vue',
      'B',
      '<div><slot :count="1" /><slot name="footer" /><slot name="extra">x</slot><slot :name="dyn" /></div>',
    );
    expect(info?.slots).toEqual({
      default: { description: 'Main content' },
      footer: { description: '' },
      extra: { description: '' },
    });
    expect(vueDocgen('', '/x/B.vue', 'B', '<p><slot /></p>')?.slots).toEqual({
      default: { description: '' },
    });
    expect(vueDocgen('', '/x/B.vue', 'B', '<p />')).toBeUndefined();
  });

  test('defineExpose lists the exposed names', () => {
    const info = vueDocgen(
      `defineExpose({ reset: () => emit('close'), focus, async load() {}, 'quoted': 1, ...rest });`,
      '/x/B.vue',
      'B',
    );
    expect(Object.keys(info?.exposed ?? {})).toEqual(['reset', 'focus', 'load', 'quoted']);
    expect(info?.slots).toBeUndefined();
  });
});

describe('vueArgTypes: slots and exposed', () => {
  test('slots take text and what is exposed has no control', () => {
    const types =
      vueArgTypes({
        __docgenInfo: {
          displayName: 'C',
          description: '',
          props: {},
          slots: { footer: { description: 'Below' } },
          exposed: { reset: { description: '' } },
        },
      }) ?? {};
    expect(types['footer']).toEqual({
      name: 'footer',
      description: 'Below',
      type: { name: 'other', value: 'slot' },
      control: 'text',
      table: { category: 'slots' },
    });
    expect(types['reset']).toEqual({
      name: 'reset',
      description: '',
      control: false,
      table: { category: 'exposed' },
    });
  });
});

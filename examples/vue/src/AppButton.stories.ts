import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { h } from 'vue';

import AppButton from './AppButton.vue';

type Args = {
  variant: 'primary' | 'secondary' | 'danger';
  size: 'small' | 'medium' | 'large';
  disabled: boolean;
  /** Text for the default slot. */
  default: string;
  onClick: (event: MouseEvent) => void;
};

/** A single-file component (`<script setup lang="ts">` + `<style scoped>`), compiled by the Vue plugin. */
const meta: Meta<Args> = {
  tags: ['autodocs'],
  title: 'vue/AppButton',
  component: AppButton,
  args: { variant: 'primary', size: 'medium', disabled: false, default: 'Save', onClick: fn() },
  argTypes: {
    variant: { control: 'select', options: ['primary', 'secondary', 'danger'] },
    size: { control: 'radio', options: ['small', 'medium', 'large'] },
  },
  parameters: { layout: 'centered' },
};
export default meta;

type Story = StoryObj<Args>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', default: 'Cancel' } };
export const Danger: Story = { args: { variant: 'danger', default: 'Delete' } };
export const Disabled: Story = { args: { disabled: true } };

/** A render function returns a VNode built with `h`. */
export const Toolbar: Story = {
  render: ({ default: label, ...args }) =>
    h('div', { style: 'display: flex; gap: 8px' }, [
      h(AppButton, { ...args, size: 'small' }, () => label),
      h(AppButton, { ...args, variant: 'secondary', size: 'small' }, () => 'Cancel'),
    ]),
};

/** The usual Vue story shape: a component with a `template` string (`vue` is Vue's full build here). */
export const WithTemplate: Story = {
  render: (args) => ({
    components: { AppButton },
    setup: () => ({ args }),
    template:
      '<p class="note">Template: <AppButton v-bind="args">{{ args.default }}</AppButton></p>',
  }),
  decorators: [() => ({ template: '<div class="framed" style="padding: 8px"><story /></div>' })],
};

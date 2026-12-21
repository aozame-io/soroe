import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { fieldTypes } from '../../../shared/plays';
import './TextField';

type Args = {
  label: string;
  type?: 'text' | 'email' | 'password';
  value?: string;
  placeholder?: string | undefined;
  hint?: string;
  error?: string;
  onInput: (v: string) => void;
};

const meta = {
  title: 'Components/TextField',
  component: 'ui-text-field',
  args: { label: 'Email', placeholder: 'you@shop.dev', onInput: fn() },
  argTypes: { type: { control: 'select', options: ['text', 'email', 'password'] } },
  render: (a) =>
    html`<ui-text-field
      label=${a.label}
      type=${a.type ?? 'text'}
      value=${a.value ?? ''}
      placeholder=${ifDefined(a.placeholder)}
      hint=${ifDefined(a.hint)}
      error=${ifDefined(a.error)}
      @ui-input=${(e: CustomEvent<string>) => a.onInput(e.detail)}
    ></ui-text-field>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const WithHint: Story = { args: { hint: 'We never share your email.' } };
export const WithError: Story = { args: { value: 'aiko@', error: 'Enter a valid email address' } };
export const Password: Story = {
  args: { label: 'Password', type: 'password', placeholder: undefined },
};
export const Typing: Story = { play: fieldTypes };

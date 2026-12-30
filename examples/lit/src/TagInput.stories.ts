import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { html } from 'lit';

import './TagInput';

type Args = {
  label: string;
  tags: string[];
  max: number;
  disabled: boolean;
  onChange: (e: Event) => void;
};

/**
 * `component` is the tag name: args become properties, `onChange` listens to `change`.
 * Lit patches the same element on every arg change, so tags you typed stay.
 */
const meta: Meta<Args> = {
  tags: ['autodocs'],
  title: 'lit/TagInput',
  component: 'tag-input',
  args: { label: 'Skills', tags: ['lit', 'bun'], max: 5, disabled: false, onChange: fn() },
  argTypes: { max: { control: { type: 'range', min: 1, max: 10 } } },
  parameters: { layout: 'centered' },
};
export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {};
export const Empty: Story = { args: { tags: [] } };
export const Full: Story = { args: { tags: ['a', 'b', 'c'], max: 3 } };
export const Disabled: Story = { args: { disabled: true } };

/** A render function returns a Lit `html` template. */
export const InACard: Story = {
  render: (args) => html`
    <div style="padding: 16px; border: 1px solid #e3e6ea; border-radius: 12px">
      <h3 style="margin: 0 0 8px; font: 600 16px system-ui">Profile</h3>
      <tag-input
        .label=${args.label}
        .tags=${args.tags}
        .max=${args.max}
        ?disabled=${args.disabled}
        @change=${args.onChange}
      ></tag-input>
    </div>
  `,
};

export const EnterAddsATag: Story = {
  play: async ({ canvasElement, step }) => {
    const el = canvasElement.querySelector('tag-input');
    const input = el?.shadowRoot?.querySelector('input');
    if (!el || !input) throw new Error('tag-input is not rendered');
    await step('type and press Enter', () => {
      input.value = 'vite';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    });
    await step('has 3 tags', async () => {
      await waitFor(() => expect(el.tags).toHaveLength(3));
    });
  },
};

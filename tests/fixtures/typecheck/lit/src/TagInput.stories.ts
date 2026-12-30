import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';

import './TagInput';

type Args = { label: string; tags: string[]; onChange: (event: Event) => void };

const meta: Meta<Args> = {
  component: 'tag-input',
  args: { label: 'Skills', tags: ['lit', 'bun'], onChange: fn() },
};
export default meta;

type Story = StoryObj<Args>;

export const Default: Story = {};
export const WithRender: Story = {
  render: ({ label, tags }) => html`<tag-input .label=${label} .tags=${tags}></tag-input>`,
};

// @ts-expect-error -- `tags` is a list
export const Wrong: Story = { args: { tags: 'lit' } };

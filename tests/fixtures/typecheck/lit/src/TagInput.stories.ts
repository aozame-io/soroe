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

// A tag name says nothing about the args: a story of such a meta may give any
const tagged = { component: 'tag-input', args: { label: 'Skills' } } satisfies Meta<Args>;
export const Tagged: StoryObj<typeof tagged> = { args: { tags: ['lit'] } };
// `render` does
const rendered = {
  render: ({ label, tags }) => html`<tag-input .label=${label} .tags=${tags}></tag-input>`,
  args: { label: 'Skills', onChange: fn() },
} satisfies Meta<Args>;
export const Rendered: StoryObj<typeof rendered> = { args: { tags: ['lit'] } };
// @ts-expect-error -- no `tags`
export const Forgotten: StoryObj<typeof rendered> = {};

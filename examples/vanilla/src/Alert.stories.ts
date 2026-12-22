import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { message: string; kind: 'info' | 'success' | 'error'; dismissible: boolean };

const COLORS = { info: '#1f5fd6', success: '#1f7a45', error: '#a3182f' };

/** Stories can return an HTML string... */
const meta: Meta<Args> = {
  tags: ['autodocs'],
  title: 'HTML/Alert',
  args: { message: 'Saved successfully.', kind: 'success', dismissible: true },
  argTypes: { kind: { options: ['info', 'success', 'error'] } },
  // Read by the sample addon in addons/outline-count (its panel shows this note).
  parameters: { outlineCount: 'Alerts are a single element, so the outline is easy to see.' },
  render: ({ message, kind, dismissible }) => `
    <div role="alert" style="display:flex;gap:12px;align-items:center;padding:12px 16px;border-radius:8px;border-left:4px solid ${COLORS[kind]};background:#f6f7f9;font:14px system-ui">
      <span>${message}</span>
      ${dismissible ? '<button aria-label="Dismiss" style="margin-left:auto;border:0;background:none;cursor:pointer">✕</button>' : ''}
    </div>`,
};
export default meta;

export const Success: StoryObj<Args> = {};
export const Error: StoryObj<Args> = { args: { kind: 'error', message: 'Something went wrong.' } };

/** ...or a DOM node built imperatively. */
export const AsDomNode: StoryObj<Args> = {
  render: ({ message }) => {
    const el = document.createElement('p');
    el.textContent = `DOM node: ${message}`;
    return el;
  },
};

/** On the docs page in an iframe of its own: `position: fixed` stays inside it. */
export const Toast: StoryObj<Args> = {
  args: { kind: 'info', message: 'Copied to the clipboard.' },
  parameters: { docs: { story: { inline: false, height: '120px' } } },
  decorators: [
    (story) => `<div style="position:fixed;right:16px;bottom:16px">${String(story())}</div>`,
  ],
};

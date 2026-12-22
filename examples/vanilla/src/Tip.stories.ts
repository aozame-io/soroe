import type { Meta, StoryObj } from '@soroe/soroe';

import { swap } from './swap';

import './tip.css';

/** Uses new HTML, CSS and JavaScript on purpose: the Baseline panel tells how new. */
const meta: Meta = {
  title: 'HTML/Tip',
};
export default meta;

export const Default: StoryObj = {
  render: () => {
    const tip = document.createElement('p');
    tip.className = 'acme-tip';
    tip.textContent = 'Click to change this text.';
    const button = document.createElement('button');
    button.textContent = 'Change';
    button.addEventListener('click', () => {
      swap(() => {
        tip.textContent = 'Changed.';
      });
    });
    const root = document.createElement('div');
    root.append(tip, button);
    return root;
  },
};

/** Everything here has been in every browser for years. */
export const Plain: StoryObj = {
  parameters: { baseline: { test: 'error' } },
  render: () => '<p style="padding: 12px">Plain text.</p>',
};

// Preview settings shared by both tools: theme CSS, a theme toolbar and the wrapper that applies it.
import { html, type TemplateResult } from 'lit';

import '../../shared/theme.css';

export const globalTypes = {
  theme: {
    description: 'Color theme',
    toolbar: {
      title: 'Theme',
      items: [
        { value: 'light', title: 'Light' },
        { value: 'dark', title: 'Dark' },
      ],
    },
  },
};
export const initialGlobals = { theme: 'light' };
export const parameters = { layout: 'centered' };

export const decorators = [
  (story: () => TemplateResult, { globals }: { globals: Record<string, unknown> }) =>
    html`<div class="app-root" data-theme=${globals['theme'] === 'dark' ? 'dark' : 'light'}>
      ${story()}
    </div>`,
];

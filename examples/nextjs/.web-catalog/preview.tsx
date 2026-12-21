import type { Preview } from 'web-catalog';

import '../src/app/globals.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    a11y: { test: 'error' },
  },
};

export default preview;

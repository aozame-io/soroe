import type { Preview } from '@soroe/soroe';

import '../src/tokens/fonts.css';
import '../src/tokens.css';
import { withSurface } from '../stories/withSurface';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    controls: { expanded: true },
  },
  decorators: [withSurface],
};

export default preview;

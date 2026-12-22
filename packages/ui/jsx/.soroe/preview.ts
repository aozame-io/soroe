import type { Preview } from '@soroe/soroe';

import '../../src/tokens/fonts.css';
import '../../src/tokens.css';
import { withSurface } from '../stories/withSurface';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    // 24px targets are in WCAG 2.2 AA; axe leaves that rule off
    a11y: { test: 'error', rules: { 'target-size': { enabled: true } } },
    controls: { expanded: true },
  },
  decorators: [withSurface],
};

export default preview;

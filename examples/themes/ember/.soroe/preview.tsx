import type { Preview } from '@soroe/soroe';

import '../../../apps/shared/theme.css';
import '../brand.css';
import { theme } from './theme';

const preview: Preview = {
  // A docs page for every component
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    // Docs pages in the same theme as the catalog UI
    docs: { theme },
  },
  decorators: [
    (Story) => (
      <div className="app-root">
        <Story />
      </div>
    ),
  ],
};

export default preview;

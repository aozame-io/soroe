/** ツールバーのメニューは、docs/essentials/toolbars-and-globals.md のコードと同じもの。 */
import type { Preview } from '@soroe/soroe';

import '../../../../../examples/apps/shared/theme.css';

const preview: Preview = {
  globalTypes: {
    density: {
      description: 'Spacing of components',
      toolbar: {
        title: 'Density',
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
      },
    },
  },
  initialGlobals: { density: 'comfortable' },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story, { globals }) => (
      <div
        className="app-root"
        data-theme="light"
        style={{ padding: globals.density === 'compact' ? 4 : 16 }}
      >
        <Story />
      </div>
    ),
  ],
};

export default preview;

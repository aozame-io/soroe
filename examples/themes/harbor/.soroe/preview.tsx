import type { Preview } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';

import '../../../apps/shared/theme.css';
import '../brand.css';
import { dark, light } from './theme';

const preview: Preview = {
  // Answers `parameters.msw` of the stories, as in examples/apps/react
  loaders: [mswLoader()],
  // A docs page for every component
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    // The catalog UI's themes, and `body.dark` in the canvas for the components (../brand.css)
    darkMode: { light, dark, stylePreview: true },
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

import type { Preview } from '@storybook/preact-vite';
import { mswLoader } from 'msw-storybook-addon/csf3';

import { decorators, globalTypes, initialGlobals, parameters } from '../src/preview';

const preview: Preview = {
  decorators,
  globalTypes,
  initialGlobals,
  parameters,
  tags: ['autodocs'],
  loaders: [mswLoader()],
};
export default preview;

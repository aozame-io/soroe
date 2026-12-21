import { mswLoader } from 'msw-storybook-addon/csf3';
import type { Preview } from 'web-catalog';

import { decorators, globalTypes, initialGlobals, parameters } from '../src/preview';

const preview: Preview = {
  // Answers `parameters.msw` with a real Mock Service Worker (msw-storybook-addon, CSF 3).
  loaders: [mswLoader()],
  decorators,
  globalTypes,
  initialGlobals,
  parameters,
  tags: ['autodocs'],
};
export default preview;

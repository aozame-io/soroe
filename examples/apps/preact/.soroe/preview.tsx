import type { Preview } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';

import { decorators, globalTypes, initialGlobals, parameters } from '../src/preview';

const preview: Preview = {
  // Answers `parameters.msw` with a real Mock Service Worker (the msw addon, CSF 3).
  loaders: [mswLoader()],
  decorators,
  globalTypes,
  initialGlobals,
  parameters,
  tags: ['autodocs'],
};
export default preview;

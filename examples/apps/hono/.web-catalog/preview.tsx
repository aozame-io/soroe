import type { Preview } from 'web-catalog';

import { decorators, globalTypes, initialGlobals, parameters } from '../src/preview';

const preview: Preview = {
  decorators,
  globalTypes,
  initialGlobals,
  parameters,
  tags: ['autodocs'],
};
export default preview;

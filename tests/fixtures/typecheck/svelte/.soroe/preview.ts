import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { layout: 'centered' },
  globalTypes: { theme: { defaultValue: 'light', toolbar: { items: ['light', 'dark'] } } },
};

export default preview;

import type { Decorator, Preview } from '@soroe/soroe';

const framed: Decorator = (Story) => (
  <div style={{ padding: 16 }}>
    <Story />
  </div>
);

const preview: Preview = {
  decorators: [framed],
  parameters: { layout: 'centered', a11y: { test: 'error' } },
};

export default preview;

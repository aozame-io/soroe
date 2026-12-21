import type { Preview } from '@soroe/soroe';

import '../src/app/globals.css';

const preview: Preview = {
  parameters: {
    layout: 'padded',
    // app/ だけのプロジェクトなので、Storybook と同じく全部のストーリーで next/navigation を使う
    nextjs: { appDirectory: true },
    a11y: { test: 'error' },
  },
};

export default preview;

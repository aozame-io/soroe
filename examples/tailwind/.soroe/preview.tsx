import type { Preview } from '@soroe/soroe';

// Tailwind の入口。プロジェクトのアプリと同じ CSS をそのまま読む。
import '../src/app.css';

const preview: Preview = {
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' },
  },
  globalTypes: {
    theme: {
      description: 'Color theme',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
      },
    },
  },
  decorators: [
    (Story, { globals }) => {
      const { theme }: { theme?: unknown } = globals;
      return (
        <div
          data-theme={theme === 'dark' ? 'dark' : 'light'}
          className="rounded-xl bg-white p-6 text-slate-900 dark:bg-slate-900 dark:text-slate-100"
        >
          <Story />
        </div>
      );
    },
  ],
};

export default preview;

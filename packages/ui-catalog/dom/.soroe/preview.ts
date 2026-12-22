import type { Preview } from '@soroe/soroe';

import '@soroe/ui/fonts.css';
import '@soroe/ui/tokens.css';
import { withSurface } from '../stories/withSurface';

const preview: Preview = {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    controls: { expanded: true },
    // English, and with it the words of `UiProvider`: the play functions look for them
    i18n: {
      defaultLocale: 'en-US',
      locales: {
        'en-US': 'English',
        'ja-JP': '日本語',
        'zh-CN': '简体中文',
        'de-DE': 'Deutsch',
        'ar-EG': 'العربية',
        'th-TH': 'ไทย',
      },
    },
  },
  decorators: [withSurface],
};

export default preview;

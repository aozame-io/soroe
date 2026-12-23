import type { Preview } from '@soroe/soroe';
import { NextIntlClientProvider } from 'next-intl';

import '@/app/globals.css';
import en from '@/messages/en.json';
import ja from '@/messages/ja.json';

const preview: Preview = {
  parameters: { nextjs: { appDirectory: true } },
  initialGlobals: { locale: 'en' },
  globalTypes: { locale: { toolbar: { items: ['en', 'ja'] } } },
  decorators: [
    (Story, { globals }) => (
      <NextIntlClientProvider
        locale={String(globals['locale'])}
        messages={globals['locale'] === 'ja' ? ja : en}
      >
        <Story />
      </NextIntlClientProvider>
    ),
  ],
};
export default preview;

import { ja, UiProvider, zhHans } from '@najimu/ui/react';
import { definePreview, sb } from '@soroe/soroe';
import { useDarkMode } from '@soroe/soroe/addons/dark-mode';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';
import { withThemeByDataAttribute } from '@soroe/soroe/addons/themes';
import { DEVICE_VIEWPORTS } from '@soroe/soroe/viewport';

import { tokensOf } from '../../apps/shared/soroeTheme';

import '@najimu/theme/fonts.css';
import '../src/showcase.css';
import { docsTexts } from './docsTexts';
import i18n from './i18next';
import { inWordsOf, sampleTexts } from './sampleTexts';

/** What Najimu's components say themselves */
const uiWords = { ja, 'zh-Hans': zhHans };

type DocsWords = { kind: string; id: string; text: string };

// The session is a spy in the catalog: stories choose who is signed in.
sb.mock(import('../src/lib/session'));

/** Docs pages in the language of the Locale menu. Titles and names of stories stay as in the code. */
function translate({ kind, id, text }: DocsWords, { globals }: { globals: { locale?: string } }) {
  if (kind === 'title' || kind === 'name') return undefined;
  const byId = kind === 'component' || kind === 'story';
  return docsTexts[globals.locale ?? '']?.[byId ? id : text];
}

const preview = definePreview({
  tags: ['autodocs'],
  loaders: [mswLoader()],
  initialGlobals: {
    locale: 'en',
    locales: { en: 'English', ja: '日本語', 'zh-CN': '简体中文', ar: 'العربية' },
  },
  parameters: {
    layout: 'centered',
    i18n,
    // The sun / moon button puts `dark` / `light` on the canvas's body (src/showcase.css)
    darkMode: { stylePreview: true },
    a11y: { test: 'error' },
    // Panels that only some stories need
    reactRouter: { disable: true },
    controls: { presetColors: ['#5050c0', '#1a6b43', '#a93b0c', '#1d2330'] },
    docs: { toc: { headingSelector: 'h2, h3', title: 'On this page' }, translate },
    backgrounds: {
      options: {
        paper: { name: 'Paper', value: '#faf6ef' },
        mint: { name: 'Mint', value: '#e6f5ec' },
        night: { name: 'Night', value: '#14161b' },
      },
      grid: { cellSize: 16 },
    },
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        tablet: { name: 'Tablet', styles: { width: '820px', height: '1180px' }, type: 'tablet' },
        desktop: { name: 'Desktop', styles: { width: '1280px', height: '800px' }, type: 'desktop' },
        ...DEVICE_VIEWPORTS,
      },
    },
  },
  decorators: [
    // The sample texts of the args, in the language of the Locale menu
    (Story, { args, globals: { locale } }) => {
      const texts = sampleTexts[String(locale)] ?? {};
      return (
        <Story
          args={Object.fromEntries(Object.entries(args).map(([k, v]) => [k, inWordsOf(texts, v)]))}
        />
      );
    },
    // Najimu's components in Soroe's look (soroeTheme.ts). Not for the whole page: docs pages have a look of their own
    (Story, { globals: { locale, theme } }) => (
      <UiProvider
        page={false}
        locale={String(locale)}
        theme={useDarkMode() ? 'dark' : 'light'}
        tokens={tokensOf(theme, locale)}
        words={uiWords}
      >
        <div className="app">
          <Story />
        </div>
      </UiProvider>
    ),
    // The Theme menu: the brand color, as an attribute on <html>
    withThemeByDataAttribute({
      attributeName: 'data-brand',
      themes: { Indigo: 'indigo', Forest: 'forest', Sunset: 'sunset' },
      defaultTheme: 'Indigo',
    }),
  ],
});

export default preview;

import { definePreview, sb } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';
import { withThemeByDataAttribute } from '@soroe/soroe/addons/themes';
import { DEVICE_VIEWPORTS } from '@soroe/soroe/viewport';

import '../src/showcase.css';
import { docsTexts } from './docsTexts';
import i18n from './i18next';
import { inWordsOf, sampleTexts } from './sampleTexts';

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
    controls: { presetColors: ['#5b5bd6', '#1f7a4d', '#b8420f', '#23262f'] },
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
    (Story) => (
      <div className="app">
        <Story />
      </div>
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

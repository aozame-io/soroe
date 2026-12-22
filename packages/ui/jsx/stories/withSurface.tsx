/** @jsxImportSource #jsx */
import { withTheme } from '@soroe/soroe/addons/themes';

import { ja, UiProvider, zhHans, type Theme } from '../index';

import s from '../../stories/surface.module.css';

const WORDS = { ja, 'zh-Hans': zhHans };
const THEMES: Record<string, Theme> = { Light: 'light', Dark: 'dark' };

/** Puts each story on the UI's background, in the theme and the language chosen in the toolbar. */
export const withSurface = withTheme({
  themes: THEMES,
  defaultTheme: 'Light',
  apply: (Story, theme, _name, { globals }) => {
    const { locale } = globals;
    return (
      <UiProvider
        theme={theme}
        words={WORDS}
        locale={typeof locale === 'string' && locale !== '' ? locale : 'en-US'}
      >
        <div className={s['surface']}>
          <Story />
        </div>
      </UiProvider>
    );
  },
});

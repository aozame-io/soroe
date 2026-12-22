/** @jsxImportSource #jsx */
import { withTheme } from '@soroe/soroe/addons/themes';

import s from '../../stories/surface.module.css';

/** Puts each story on the UI's background, in the theme chosen in the toolbar. */
export const withSurface = withTheme({
  themes: { Light: 'light', Dark: 'dark' },
  defaultTheme: 'Light',
  apply: (Story, theme) => (
    <div className={s['surface']} data-soroe-theme={theme}>
      <Story />
    </div>
  ),
});

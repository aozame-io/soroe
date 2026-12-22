import { withTheme } from '@soroe/soroe/addons/themes';
import { h } from '@soroe/ui';

import s from '../../stories/surface.module.css';

/**
 * Puts each story on the panel's background, in the theme chosen in the toolbar. Around the story,
 * not on <body>: docs pages show stories on their own, light page.
 */
export const withSurface = withTheme({
  themes: { Light: 'light', Dark: 'dark' },
  defaultTheme: 'Light',
  apply: (Story, theme) => {
    const story: unknown = Story();
    return h(
      'div',
      { class: s['surface'], 'data-soroe-theme': theme },
      story instanceof Node ? story : String(story),
    );
  },
});

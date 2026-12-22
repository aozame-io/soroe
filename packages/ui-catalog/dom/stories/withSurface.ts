import type { Decorator } from '@soroe/soroe';
import { h } from '@soroe/ui';

import { themeOf } from '../../stories/themeOf';

import s from '../../stories/surface.module.css';

/** Puts each story on the panel's background, light or dark as the UI is. */
export const withSurface: Decorator = (Story, { globals }) => {
  const theme = themeOf(globals);
  const story: unknown = Story();
  return h(
    'div',
    { class: s['surface'], 'data-soroe-theme': theme },
    story instanceof Node ? story : String(story),
  );
};

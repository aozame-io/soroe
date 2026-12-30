/**
 * `@soroe/soroe/addons/themes/react`: theme switching through a React context provider
 * (styled-components, emotion, MUI, …).
 *
 *   withThemeFromJSXProvider({ themes: { light, dark }, defaultTheme: 'light', Provider: ThemeProvider, GlobalStyles })
 */
import { createElement, Fragment, type ComponentType, type ReactNode } from 'react';

import type { Decorator } from '../../../shared/types';
import { withTheme } from './index';

export function withThemeFromJSXProvider<T>(o: {
  themes: Record<string, T>;
  defaultTheme?: string;
  // oxlint-disable-next-line typescript/no-explicit-any -- 利用者の Provider の props（theme 以外）は分からないので any で受ける
  Provider?: ComponentType<any>;
  GlobalStyles?: ComponentType;
}): Decorator {
  return withTheme({
    themes: o.themes,
    ...(o.defaultTheme === undefined ? {} : { defaultTheme: o.defaultTheme }),
    apply: (Story, theme) => {
      const children: ReactNode[] = [
        o.GlobalStyles === undefined ? null : createElement(o.GlobalStyles, { key: 'global' }),
        createElement(Story, { key: 'story' }),
      ];
      return o.Provider === undefined
        ? createElement(Fragment, null, ...children)
        : createElement(o.Provider, { theme }, ...children);
    },
  });
}

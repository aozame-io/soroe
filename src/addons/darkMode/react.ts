/** `@soroe/soroe/addons/dark-mode/react`: `useDarkMode()` for React components, as in `storybook-dark-mode`. */
import { useEffect, useState } from 'react';

import { addons } from '../../previewApi';
import { DARK_MODE_EVENT_NAME, readStore } from './shared';

export function useDarkMode(): boolean {
  const [isDark, setIsDark] = useState(() => readStore().current === 'dark');
  useEffect(() => {
    const channel = addons.getChannel();
    const listener = (dark: boolean): void => {
      setIsDark(dark);
    };
    channel.on(DARK_MODE_EVENT_NAME, listener);
    return () => {
      channel.off(DARK_MODE_EVENT_NAME, listener);
    };
  }, []);
  return isDark;
}

import { useEffect, useState } from '#jsx';
import { useUi } from '#soroe-ui';

/** Whether this element is drawn in the dark theme, now. */
export function isDarkAt(element: Element): boolean {
  const scheme = getComputedStyle(element).colorScheme;
  const [canLight, canDark] = [/\blight\b/u.test(scheme), /\bdark\b/u.test(scheme)];
  return canDark && (!canLight || matchMedia('(prefers-color-scheme: dark)').matches);
}

/**
 * Whether the element is drawn in the dark theme. It asks the style of the page, which knows the provider,
 * an app that sets `data-soroe-theme` itself, and the setting of the device.
 */
export function useDark(ref: { readonly current: HTMLElement | null }): boolean {
  const { theme } = useUi();
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const device = matchMedia('(prefers-color-scheme: dark)');
    const look = (): void => {
      if (ref.current !== null) setIsDark(isDarkAt(ref.current));
    };
    look();
    device.addEventListener('change', look);
    const page = new MutationObserver(look);
    page.observe(document.documentElement, { attributeFilter: ['data-soroe-theme'] });
    return () => {
      device.removeEventListener('change', look);
      page.disconnect();
    };
  }, [ref, theme]);
  return isDark;
}

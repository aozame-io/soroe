import { useEffect, useMemo, useState } from '#jsx';

import { htmlWith, themeText, type FrameInjection, type FrameScript } from './frameInject';
import type { FrameLink } from './frameLink';

type Wanted = {
  html: string | undefined;
  css: string | undefined;
  theme: boolean;
  scripts: readonly FrameScript[] | undefined;
};

/** The theme where the frame is, as CSS for the page inside. It follows a change of light and dark. */
function useThemeText(
  boxRef: { readonly current: HTMLElement | null },
  theme: boolean,
): string | undefined {
  const [text, setText] = useState<string>();
  useEffect(() => {
    const box = boxRef.current;
    if (!theme || box === null) {
      setText(undefined);
      return undefined;
    }
    const read = (): void => setText(themeText(box));
    read();
    // The theme is an attribute or a style somewhere above the frame, or the system's choice
    const watcher = new MutationObserver(read);
    watcher.observe(document.documentElement, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-soroe-theme', 'style'],
    });
    const system =
      typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : undefined;
    system?.addEventListener('change', read);
    return () => {
      watcher.disconnect();
      system?.removeEventListener('change', read);
    };
  }, [boxRef, theme]);
  return text;
}

/**
 * Puts the CSS, the theme and the scripts of a `Frame` into its page. HTML is written with them, and
 * the hook gives that HTML back; a page from an address gets them through the link, now and whenever
 * `again` changes (a page has come into the frame).
 */
export function useFrameInject(
  boxRef: { readonly current: HTMLElement | null },
  link: Pick<FrameLink, 'inject'>,
  { html, css, theme, scripts }: Wanted,
  again: unknown,
): string | undefined {
  const themeCss = useThemeText(boxRef, theme);
  // The app writes the list anew at each draw: only other code is another list
  const codes = (scripts ?? []).map(({ code }) => code).join('\n');
  const wanted = useMemo<FrameInjection>(
    () => ({ css, theme: themeCss, scripts }),
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- `codes` stands for `scripts`
    [css, themeCss, codes],
  );
  useEffect(() => {
    if (html === undefined) link.inject(wanted);
  }, [html, link, wanted, again]);
  return useMemo(() => (html === undefined ? undefined : htmlWith(html, wanted)), [html, wanted]);
}

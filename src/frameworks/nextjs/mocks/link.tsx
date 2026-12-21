/* oxlint-disable react/only-export-components -- next/link と同じ形（Link と useLinkStatus）を 1 つのモジュールから出す */
/**
 * `next/link` for the catalog: an `<a>` whose clicks go to the mocked router
 * (Actions panel: `nextNavigation.push` / `replace`) instead of leaving the story.
 */
import {
  cloneElement,
  isValidElement,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { appRouter, formatHref, type Href } from './state';

export type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  href: Href;
  as?: Href | undefined;
  replace?: boolean | undefined;
  scroll?: boolean | undefined;
  prefetch?: boolean | 'auto' | null | undefined;
  shallow?: boolean | undefined;
  locale?: string | false | undefined;
  legacyBehavior?: boolean | undefined;
  passHref?: boolean | undefined;
  onNavigate?: ((e: { preventDefault: () => void }) => void) | undefined;
  children?: ReactNode;
};

function isModified(e: MouseEvent<HTMLAnchorElement>): boolean {
  const target = e.currentTarget.getAttribute('target');
  return (
    (target !== null && target !== '_self') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
  );
}

export default function Link(props: LinkProps): ReactNode {
  const {
    href,
    as,
    replace,
    scroll,
    prefetch: _prefetch,
    shallow: _shallow,
    locale: _locale,
    legacyBehavior,
    passHref: _passHref,
    onNavigate,
    onClick,
    children,
    ...rest
  } = props;
  const url = formatHref(as ?? href);
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || isModified(e)) return;
    e.preventDefault();
    const navigation = { prevented: false };
    onNavigate?.({
      preventDefault: () => {
        navigation.prevented = true;
      },
    });
    if (navigation.prevented) return;
    const options = scroll === undefined ? undefined : { scroll };
    if (replace === true) appRouter.replace(url, options);
    else appRouter.push(url, options);
  };
  if (legacyBehavior === true && isValidElement<Record<string, unknown>>(children))
    return cloneElement(children, { href: url, onClick: handleClick });
  return (
    <a {...rest} href={url} onClick={handleClick}>
      {children}
    </a>
  );
}

/** Next.js reports whether the link's navigation is pending; in the catalog it never is. */
export function useLinkStatus(): { pending: boolean } {
  return { pending: false };
}

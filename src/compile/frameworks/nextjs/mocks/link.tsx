/** @jsxRuntime automatic */
/** @jsxImportSource react */
/* oxlint-disable react/only-export-components -- next/link と同じ形（Link と useLinkStatus）を 1 つのモジュールから出す */
/**
 * `next/link` for the catalog, as Storybook mocks it: an `<a>` whose clicks don't leave the story
 * but call the `next/link::Link` spy with the href and the navigation options.
 */
import {
  cloneElement,
  forwardRef,
  isValidElement,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { fn } from '../../../../story/testing/spy';
import { settings } from './settings';
import { formatHref, type Href } from './state';

/** Called on every click of a `<Link>` (Storybook's `next/link::Link`). */
export const linkAction = fn(
  (_href: string, _options: Record<string, unknown>): void => undefined,
).mockName('next/link::Link');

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
  children?: ReactNode;
};

/** Next.js's `normalizePathTrailingSlash`: no trailing slash, or always one with `trailingSlash`. */
export function normalizePath(path: string): string {
  if (!path.startsWith('/') || settings.skipTrailingSlashRedirect) return path;
  const end = path.search(/[?#]/u);
  const pathname = end === -1 ? path : path.slice(0, end);
  const rest = end === -1 ? '' : path.slice(end);
  const trimmed = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  // `/logo.png` names a file, which never gets one
  const slash = settings.trailingSlash && trimmed !== '/' && !/\.[^/]+$/u.test(trimmed);
  return `${trimmed}${slash ? '/' : ''}${rest}`;
}

/** Next.js's `addBasePath` (`basePath` of `next.config`), which `next/form` applies to its action. */
export function addBasePath(path: string): string {
  return normalizePath(path.startsWith('/') ? `${settings.basePath}${path}` : path);
}

const Link = forwardRef<HTMLAnchorElement, LinkProps>(function NextLink(props, ref) {
  const {
    href,
    as,
    replace,
    scroll,
    shallow,
    prefetch,
    passHref,
    legacyBehavior,
    locale,
    onClick,
    children,
    ...rest
  } = props;
  const url = normalizePath(formatHref(as ?? href));
  const navigate = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented) return;
    e.preventDefault();
    linkAction(url, { replace, scroll, shallow, prefetch, locale });
  };
  if (legacyBehavior === true && isValidElement<Record<string, unknown>>(children)) {
    const own = children.props['onClick'];
    const withHref = passHref === true || (children.type === 'a' && !('href' in children.props));
    // oxlint-disable-next-line react/refs -- ref は読まずに子へ渡すだけ（next/link の legacyBehavior と同じ）
    return cloneElement(children, {
      ref,
      onClick: (e: MouseEvent<HTMLAnchorElement>) => {
        if (typeof own === 'function') Reflect.apply(own, undefined, [e]);
        navigate(e);
      },
      ...rest,
      ...(withHref ? { href: url } : {}),
    });
  }
  return (
    <a
      ref={ref}
      href={url}
      onClick={(e) => {
        onClick?.(e);
        navigate(e);
      }}
      {...rest}
    >
      {children}
    </a>
  );
});
Link.displayName = 'NextLink';

export default Link;

/** Next.js reports whether the link's navigation is pending; in the catalog it never is. */
export const useLinkStatus = fn((): { pending: boolean } => ({ pending: false })).mockName(
  'next/link::useLinkStatus',
);

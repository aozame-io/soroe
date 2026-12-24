/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { useLoading } from './imageLoading';
import { Skeleton } from './skeleton';

import s from './linkCard.module.css';

export type LinkCardProps = {
  /** The address. It becomes a link only when it is a web address or a path of your own site. */
  href: string;
  /** What the page calls itself. Left out, its address. */
  title?: string | undefined;
  /** What the page says is on it. A long one is cut off. */
  description?: string | undefined;
  /** The address of its picture. One that cannot be loaded is left out. */
  image?: string | undefined;
  /** What the picture shows, if the page says so. */
  imageAlt?: string | undefined;
  /** The name of the site. The host of the address always stands beside it. */
  siteName?: string | undefined;
  /** The address of the small sign of the site. */
  icon?: string | undefined;
  /** `large` puts the picture above the words, `small` a square beside them. */
  card?: 'large' | 'small';
  /** While the app is asking for the page: the address can be followed already. */
  loading?: boolean;
  /** At the end of the card: an `IconButton` that takes it away. */
  actions?: ReactNode;
  /** `_blank` opens the page in a new tab. */
  target?: string;
  /** What the link is to your page, as in `<a rel>`: `nofollow ugc` for one that a visitor wrote. */
  rel?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};

/** Stands for the host of your own site, which a path does not say. */
const OWN = 'own.invalid';

/** The address if a press may follow it (no script, no file), and the host it leads to. */
function linkOf(address: string): { follow?: { href: string }; host?: string } {
  const base = `https://${OWN}`;
  const url = URL.canParse(address, base) ? new URL(address, base) : undefined;
  if (url === undefined || !/^https?:$/u.test(url.protocol)) return {};
  return {
    follow: { href: address },
    ...(url.hostname === OWN ? {} : { host: url.host.replace(/^www\./u, '') }),
  };
}

/** A picture of another site. It may be gone by now, or refuse to be shown here: then nothing is there. */
function Remote({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string | undefined;
}) {
  const { imgRef, is, setState } = useLoading(src);
  if (is === 'failed') return null;
  return (
    <img
      ref={imgRef}
      className={className}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      // The other site need not know on which page its link is read
      referrerPolicy="no-referrer"
      onError={() => {
        setState({ src, is: 'failed' });
      }}
    />
  );
}

/**
 * A link with what the page behind it says about itself: title, description and picture. The app asks for
 * those on its server and hands them over; this component loads nothing but the pictures.
 */
export function LinkCard({
  href,
  title,
  description,
  image,
  imageAlt = '',
  siteName,
  icon,
  card = 'small',
  loading = false,
  actions,
  target,
  rel,
  className,
}: LinkCardProps) {
  const link = linkOf(href);
  const name = siteName === '' || siteName === link.host ? undefined : siteName;
  return (
    <div
      className={cx(s['link-card'], s[`is-${card}`], className)}
      aria-busy={loading ? 'true' : undefined}
    >
      {image === undefined || image === '' ? null : (
        <Remote key={image} src={image} alt={imageAlt} className={s['picture']} />
      )}
      <div className={s['words']}>
        <a {...link.follow} className={s['title']} target={target} rel={rel} dir="auto">
          {title === undefined || title === '' ? href : title}
        </a>
        {loading ? (
          <Skeleton lines={2} />
        ) : description === undefined || description === '' ? null : (
          <p className={s['text']} dir="auto">
            {description}
          </p>
        )}
        {name !== undefined || link.host !== undefined ? (
          <p className={s['site']}>
            {icon === undefined || icon === '' ? null : (
              <Remote key={icon} src={icon} alt="" className={s['icon']} />
            )}
            {name === undefined ? null : <span className={s['name']}>{name}</span>}
            {name === undefined || link.host === undefined ? null : ' · '}
            {link.host === undefined ? null : <span className={s['host']}>{link.host}</span>}
          </p>
        ) : null}
      </div>
      {actions === undefined ? null : <div className={s['actions']}>{actions}</div>}
    </div>
  );
}

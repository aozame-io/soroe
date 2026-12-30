/** The icon of the browser's tab, while the project has none of its own (../../build/favicon.ts). */
import { LOGO_ICON } from '../../../shared/options/logo';

/** A wider logo would be a thin line in a tab. */
const MAX_RATIO = 1.25;

let logo: string | undefined;

/** The page's icon, when it is Soroe's to change: the project's own icon stays as it is. */
function soroeLink(): HTMLLinkElement | undefined {
  const links = document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
  const [link] = links;
  if (link === undefined || links.length > 1) return undefined;
  link.dataset['soroe'] ??= String(link.getAttribute('href') === LOGO_ICON);
  return link.dataset['soroe'] === 'true' ? link : undefined;
}

function show(link: HTMLLinkElement, href: string): void {
  if (link.getAttribute('href') !== href) link.setAttribute('href', href);
}

/** Puts the logo of the sidebar (`brandImage`) in the tab too, if it is about as wide as high. */
export function showLogoInTab(image: string | undefined): void {
  if (logo === image) return;
  logo = image;
  const link = soroeLink();
  if (link === undefined) return;
  show(link, LOGO_ICON);
  if (image === undefined) return;
  const loaded = new Image();
  loaded.addEventListener('load', () => {
    const { naturalWidth: width, naturalHeight: height } = loaded;
    const isSquare = width > 0 && Math.max(width / height, height / width) <= MAX_RATIO;
    if (isSquare && logo === image) show(link, image);
  });
  loaded.src = image;
}

/** A dot of this color in the corner of Soroe's own icon. A project's logo is left alone. */
export function showDotInTab(color: string | undefined): void {
  const link = soroeLink();
  if (link === undefined || link.getAttribute('href') === logo) return;
  const dot = `<circle cx='12' cy='12' r='3.5' fill='${color ?? ''}' stroke='white'/></svg>`;
  show(
    link,
    color === undefined ? LOGO_ICON : LOGO_ICON.replace(/%3C\/svg%3E$/u, encodeURIComponent(dot)),
  );
}

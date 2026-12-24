/**
 * What a page says about itself to the sites and apps where its link is pasted: Open Graph (ogp.me), which
 * nearly all of them read, the one tag that X needs besides, and the address of an oEmbed answer.
 * As data, for JSX and for whoever writes HTML as text.
 */

export type SharePicture = {
  /** The file, as PNG or JPEG: many sites show no SVG. An address without a host is taken from that of the page. */
  src: string;
  /** What the picture shows, in words, for those who do not see it. */
  alt: string;
  /** The size of the file in pixels. With both, a site has the right room for it at the first share. */
  width?: number;
  height?: number;
  /** The format of the file: `image/png`. */
  type?: string;
};

export type ShareInfo = {
  /** What the page is called, without the name of the site. */
  title: string;
  /** The whole address of the page with its `https://`, without what only tracks or signs in the visitor. */
  url: string;
  /** What is on the page, in one or two sentences. */
  description?: string;
  /** The picture of the card. 1200 by 630 fits most sites. */
  image?: SharePicture;
  /** The name of the site or the app. */
  siteName?: string;
  /** The language of the page: `ja`, `en-US`. */
  locale?: string;
  /** `article` for a post or a piece of news. */
  type?: 'website' | 'article';
  /** On X: a `large` picture above the words, or a `small` square beside them. Left out, `large` with a picture. */
  card?: 'large' | 'small';
  /** The address of the page's oEmbed answer, for places that show the page itself. */
  embed?: string;
};

/** An element for the `<head>`. */
export type ShareTag = { tag: 'meta' | 'link'; attributes: Readonly<Record<string, string>> };

/** The address with its host. A site that gets another kind shows no card and says nothing, so this does. */
function whole(name: string, address: string, page?: string): string {
  const url = URL.canParse(address, page) ? new URL(address, page) : undefined;
  if (url !== undefined && /^https?:$/u.test(url.protocol)) return url.href;
  throw new Error(`${name} has to be an http or https address: ${address.slice(0, 80)}`);
}

/** `ja` → `ja_JP`: Open Graph wants a country too. `undefined` where there is none, as for Esperanto. */
function territory(locale: string): string | undefined {
  try {
    const { language, region } = new Intl.Locale(locale).maximize();
    return region !== undefined && /^[A-Z]{2}$/u.test(region) ? `${language}_${region}` : undefined;
  } catch {
    return undefined;
  }
}

const meta = (key: 'property' | 'name', name: string, content: string): ShareTag => ({
  tag: 'meta',
  attributes: { [key]: name, content },
});

/** The elements for the `<head>`, in their order: what belongs to the picture has to follow it. */
export function shareTags(info: ShareInfo): ShareTag[] {
  const { title, description, image, siteName, embed } = info;
  const url = whole('url', info.url);
  const locale = info.locale === undefined ? undefined : territory(info.locale);
  const about: [name: string, value: string | number | undefined][] = [
    ['og:title', title],
    ['og:type', info.type ?? 'website'],
    ['og:url', url],
    ['og:description', description],
    ['og:site_name', siteName],
    ['og:locale', locale],
    ['og:image', image && whole('image.src', image.src, url)],
    ['og:image:type', image?.type],
    ['og:image:width', image?.width],
    ['og:image:height', image?.height],
    ['og:image:alt', image?.alt],
  ];
  const card = info.card ?? (image === undefined ? 'small' : 'large');
  return [
    ...about.flatMap(([name, value]) =>
      value === undefined || value === '' ? [] : [meta('property', name, String(value))],
    ),
    // X takes the rest from Open Graph
    meta('name', 'twitter:card', card === 'large' ? 'summary_large_image' : 'summary'),
    ...(embed === undefined
      ? []
      : [
          {
            tag: 'link' as const,
            attributes: {
              rel: 'alternate',
              type: 'application/json+oembed',
              href: whole('embed', embed, url),
              title,
            },
          },
        ]),
  ];
}

const ESCAPES: Readonly<Record<string, string>> = { '&': '&amp;', '"': '&quot;', '<': '&lt;' };
const escaped = (text: string): string =>
  text.replaceAll(/[&"<]/gu, (sign) => ESCAPES[sign] ?? sign);

/** The same elements as HTML, a line for each, for a page that is written as text. */
export const shareTagsHtml = (info: ShareInfo): string =>
  shareTags(info)
    .map(({ tag, attributes }) => {
      const all = Object.entries(attributes).map(([name, value]) => `${name}="${escaped(value)}"`);
      return `<${tag} ${all.join(' ')}>`;
    })
    .join('\n');

/** Text that means only itself in Markdown, on one line. */
const plain = (text: string): string =>
  text
    .trim()
    .replaceAll(/\s+/gu, ' ')
    .replaceAll(/[\\`*_[\]()<>&~|!:#@$]/gu, String.raw`\$&`);
const target = (address: string): string => address.replaceAll('(', '%28').replaceAll(')', '%29');

/**
 * The card as Markdown, for where a link stays a line of text, as in an issue or a comment on GitHub:
 * the picture and the title, both linked to the page.
 */
export function shareMarkdown(info: Pick<ShareInfo, 'title' | 'url' | 'image'>): string {
  const url = whole('url', info.url);
  const link = `[**${plain(info.title)}**](${target(url)})`;
  if (info.image === undefined) return link;
  const src = whole('image.src', info.image.src, url);
  return `[![${plain(info.image.alt)}](${target(src)})](${target(url)})\n\n${link}`;
}

/** 記事の URL。`$lib` から読む */
export function postHref(slug: string): string {
  return `/blog/${encodeURIComponent(slug)}`;
}

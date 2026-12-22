/**
 * Heading ids like Storybook's (github-slugger, as rehype-slug gives MDX headings): lower case,
 * punctuation removed, spaces to `-`, and `-1`, `-2`… on repeats within one page.
 */
export type Slugger = { slug: (text: string) => string };

export function createSlugger(): Slugger {
  const seen = new Map<string, number>();
  return {
    slug(text) {
      const base = text
        .toLowerCase()
        .replaceAll(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
        .replaceAll(' ', '-');
      let slug = base;
      while (seen.has(slug)) {
        const count = (seen.get(base) ?? 0) + 1;
        seen.set(base, count);
        slug = `${base}-${String(count)}`;
      }
      seen.set(slug, 0);
      return slug;
    },
  };
}

const IN_STORY = '.soroe-docs-mount *, .soroe-mdx-component *, .sb-unstyled *, .skip-toc';

/**
 * Gives every heading of the page (outside stories) an id, as rehype-slug does for MDX. The headings
 * of the page itself name theirs in `data-slug`, so that it is the same in every UI language.
 */
export function slugHeadings(root: HTMLElement, slugger: Slugger): void {
  for (const heading of root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6')) {
    if (heading.id === '' && !heading.matches(IN_STORY))
      heading.id = slugger.slug(heading.dataset['slug'] ?? heading.textContent);
  }
}

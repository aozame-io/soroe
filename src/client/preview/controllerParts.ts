/** Small pieces of the preview controller. */

/** Holds one pending async cleanup (e.g. what the story's beforeEach hooks returned). */
export function cleanupSlot(): {
  set: (cleanup: (() => Promise<void>) | undefined) => void;
  run: () => Promise<void>;
} {
  let pending: (() => Promise<void>) | undefined;
  return {
    set: (cleanup) => {
      pending = cleanup;
    },
    run: async () => {
      const cleanup = pending;
      pending = undefined;
      await cleanup?.();
    },
  };
}

/** A standalone Markdown page, pre-rendered on the server by Bun.markdown. */
export function markdownArticle(html: string): HTMLElement {
  const article = document.createElement('article');
  article.className = 'wc-docs wc-markdown';
  article.innerHTML = html;
  return article;
}

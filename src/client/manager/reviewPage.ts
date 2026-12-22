/**
 * The review page (`?path=/review/`): the review's title and summary, its groups of stories as
 * live previews, and banners for a newer review and for files changed since this one was made.
 */
import type { IndexEntry, StoryIndex } from '../../types';
import { t } from '../i18n';
import { h, icon } from './dom';
import { copy } from './ui';

type Collection = { title: string; rationale: string; storyIds: string[] };

export type ReviewView = {
  review: {
    title: string;
    description: string;
    collections: Collection[];
    createdAt?: number;
    stale?: boolean;
  } | null;
  /** A newer review waits. */
  pending: boolean;
  index: StoryIndex;
  /** Open the story at this place of the review. */
  open: (slot: number) => void;
  close: () => void;
  accept: () => Promise<void>;
  dismiss: () => Promise<void>;
};

const REFRESH_PROMPT =
  'Generate a fresh review including my latest changes using the review-create tool.';

/** `**bold**`, `_italic_` and `` `code` `` of the description; the rest is text. */
export function inlineMarkdown(text: string): Node[] {
  const out: Node[] = [];
  const re = /\*\*(?<b>[^*]+)\*\*|_(?<i>[^_]+)_|`(?<c>[^`]+)`/gu;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push(document.createTextNode(text.slice(last, m.index)));
    const { b, i, c } = m.groups ?? {};
    if (b !== undefined) out.push(h('strong', null, b));
    else if (i === undefined) {
      out.push(h('code', null, c ?? ''));
    } else {
      out.push(h('em', null, i));
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(document.createTextNode(text.slice(last)));
  return out;
}

/** "just now", "5m ago", "2h ago", "3d ago". */
export function ago(createdAt: number | undefined, now = Date.now()): string {
  if (createdAt === undefined) return '';
  const minutes = Math.floor((now - createdAt) / 60_000);
  if (minutes < 1) return t('just now');
  if (minutes < 60) return t('{n}m ago', { n: minutes });
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? t('{n}h ago', { n: hours }) : t('{n}d ago', { n: Math.floor(hours / 24) });
}

function card(entry: IndexEntry | undefined, id: string, onOpen: () => void): HTMLElement {
  const component = entry?.title.split('/').at(-1) ?? id;
  const label = entry === undefined ? id : `${component} / ${entry.name}`;
  return h(
    'div',
    { class: 'soroe-review-cell' },
    h(
      'button',
      {
        class: 'soroe-review-card',
        title: t('Review story {name}', { name: label }),
        'aria-label': t('Review story {name}', { name: label }),
        onClick: onOpen,
      },
      h(
        'span',
        { class: 'soroe-review-frame' },
        h('iframe', {
          src: `iframe.html?id=${encodeURIComponent(id)}&viewMode=story`,
          title: label,
          loading: 'lazy',
          tabindex: -1,
        }),
      ),
    ),
    h(
      'span',
      { class: 'soroe-review-label' },
      h('strong', null, component),
      entry === undefined ? '' : ` / ${entry.name}`,
    ),
  );
}

function banner(view: ReviewView): HTMLElement | undefined {
  if (view.pending)
    return h(
      'div',
      { class: 'soroe-review-banner', role: 'status' },
      h('span', null, t('A new review is available.')),
      h('button', { class: 'soroe-btn', onClick: () => void view.accept() }, t('Update')),
    );
  if (view.review?.stale !== true) return undefined;
  return h(
    'div',
    { class: 'soroe-review-banner is-stale', role: 'status' },
    icon('warn', 16),
    h('span', null, t('Code changes detected. This review may be stale.')),
    h(
      'button',
      {
        class: 'soroe-btn',
        title: t('Copy prompt to refresh this review'),
        onClick: () => void copy(REFRESH_PROMPT, t('Prompt copied')),
      },
      icon('copy', 16),
      t('Copy prompt'),
    ),
  );
}

function collection(view: ReviewView, c: Collection, index: number, first: number): HTMLElement {
  const id = `review-collection-title-${String(index)}`;
  const body = h(
    'div',
    { class: 'soroe-review-grid' },
    c.storyIds.map((storyId, i) =>
      card(view.index.entries[storyId], storyId, () => view.open(first + i)),
    ),
  );
  const toggle = h(
    'button',
    { class: 'soroe-tool', 'aria-expanded': 'true', 'aria-controls': id, title: t('Collapse') },
    icon('chevron'),
  );
  const section = h(
    'section',
    { class: 'soroe-review-collection', 'aria-labelledby': id },
    h(
      'header',
      null,
      h('h2', { id }, c.title),
      h('span', { class: 'soroe-review-count' }, String(c.storyIds.length)),
      toggle,
    ),
    h('p', { class: 'soroe-review-rationale' }, c.rationale),
    body,
  );
  toggle.addEventListener('click', () => {
    const open = section.classList.toggle('is-collapsed');
    toggle.setAttribute('aria-expanded', String(!open));
  });
  return section;
}

export function renderReviewPage(view: ReviewView): Node {
  const { review } = view;
  if (review === null)
    return h(
      'div',
      { class: 'soroe-review is-empty' },
      view.pending
        ? banner(view)
        : h(
            'p',
            { class: 'soroe-review-waiting' },
            t('Waiting for the agent to display a review…'),
          ),
    );
  const count = review.collections.reduce((n, c) => n + c.storyIds.length, 0);
  let first = 0;
  const sections = review.collections.map((c, i) => {
    const el = collection(view, c, i, first);
    first += c.storyIds.length;
    return el;
  });
  const when = ago(review.createdAt);
  return h(
    'div',
    { class: 'soroe-review' },
    h(
      'header',
      { class: 'soroe-review-header' },
      h(
        'button',
        {
          class: 'soroe-tool',
          title: t('Close review screen'),
          'aria-label': t('Close review screen'),
          onClick: view.close,
        },
        icon('back'),
      ),
      h(
        'div',
        null,
        h('h1', null, review.title),
        h(
          'p',
          { class: 'soroe-review-meta' },
          t(
            count === 1
              ? 'Showing {n} story for quick review'
              : 'Showing {n} stories for quick review',
            { n: count },
          ),
          when === '' ? '' : ` • ${when}`,
        ),
      ),
      h(
        'button',
        { class: 'soroe-btn soroe-review-dismiss', onClick: () => void view.dismiss() },
        t('Dismiss'),
      ),
    ),
    banner(view),
    h(
      'div',
      { class: 'soroe-review-summary' },
      h('strong', null, `${t('Summary:')} `),
      ...inlineMarkdown(review.description),
    ),
    sections,
    h(
      'p',
      { class: 'soroe-review-footer' },
      t(
        count === 1
          ? 'This review shows the {n} story most relevant for you to spot-check right now.'
          : 'This review shows the {n} stories most relevant for you to spot-check right now.',
        { n: count },
      ),
      ' ',
      t('Because this is AI-curated, results may be inaccurate or incomplete.'),
    ),
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The review page (`?path=/review/`): the review's title and summary, its groups of stories as
 * live previews, and banners for a newer review and for files changed since this one was made.
 */
import { useEffect, useId, useState } from '#preact';
import { cx } from '#ui';
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon, WarningIcon } from '#ui/icons';
import { Button, Tool } from '#ui/jsx';

import type { ReviewState } from '../../../shared/options/reviews';
import type { IndexEntry, StoryIndex } from '../../../shared/types';
import { t } from '../../common/i18n';
import { Icon } from '../icon';
import { InlineMarkdown } from '../inlineMarkdown';
import { ago } from '../relativeTime';
import { copy } from '../ui';

import s from './review.module.css';

type Review = NonNullable<ReviewState['current']>;

export type ReviewView = {
  review: Review | null;
  /** A newer review waits. */
  pending: boolean;
  index: StoryIndex;
  /** The globals of the previews, such as the language, as in an address. Not known until the canvas is ready. */
  globals: string | undefined;
  /** Open the story at this place of the review. */
  open: (slot: number) => void;
  close: () => void;
  accept: () => Promise<void>;
  dismiss: () => Promise<void>;
};

const REFRESH_PROMPT =
  'Generate a fresh review including my latest changes using the review-create tool.';

type CardProps = {
  entry: IndexEntry | undefined;
  id: string;
  globals: string | undefined;
  onOpen: () => void;
};

function Card({ entry, id, globals, onOpen }: CardProps) {
  const component = entry?.title.split('/').at(-1) ?? id;
  const name = entry === undefined ? id : `${component} / ${entry.name}`;
  const label = t('Review story {name}', { name });
  const src =
    globals === undefined
      ? undefined
      : `iframe.html?id=${encodeURIComponent(id)}&viewMode=story${globals === '' ? '' : `&globals=${globals}`}`;
  return (
    <div class={s['review-cell']}>
      {/* oxlint-disable-next-line react/forbid-elements -- ストーリーの縮小表示を丸ごと押せるようにするもので、ボタンの見た目や高さは要らない */}
      <button
        type="button"
        class={s['review-card']}
        title={label}
        aria-label={label}
        onClick={onOpen}
      >
        <span class={s['review-frame']}>
          {src === undefined ? null : (
            // A new frame for each address: changing `src` would add a step to the browser's history
            // oxlint-disable-next-line react/iframe-missing-sandbox -- 中身は同じカタログの iframe.html。動かすにはスクリプトと同じオリジンの許可が要り、それでは sandbox の意味が無い
            <iframe key={src} loading="lazy" src={src} title={name} tabIndex={-1} />
          )}
        </span>
      </button>
      <span>
        <strong>{component}</strong>
        {entry === undefined ? null : ` / ${entry.name}`}
      </span>
    </div>
  );
}

/** That a newer review waits, or that this one may be out of date. */
function Banner({ view }: { view: ReviewView }) {
  if (view.pending)
    return (
      <div class={s['review-banner']} role="status">
        <span>{t('A new review is available.')}</span>
        <Button onClick={() => void view.accept()}>{t('Update')}</Button>
      </div>
    );
  if (view.review?.stale !== true) return null;
  return (
    <div class={cx(s['review-banner'], s['is-stale'])} role="status">
      <Icon name={WarningIcon} />
      <span>{t('Code changes detected. This review may be stale.')}</span>
      <Button
        title={t('Copy prompt to refresh this review')}
        onClick={() => void copy(REFRESH_PROMPT, t('Prompt copied'))}
      >
        <Icon name={CopyIcon} />
        {t('Copy prompt')}
      </Button>
    </div>
  );
}

type GroupProps = { view: ReviewView; group: Review['collections'][number]; first: number };

/** A group of stories. `first` is the place in the review of its first one. */
function Group({ view, group, first }: GroupProps) {
  const id = useId();
  const [collapsed, setCollapsed] = useState(false);
  // A story can be in a group twice
  const cards = group.storyIds.map((storyId, i) => ({ storyId, place: first + i }));
  return (
    <section
      class={cx(s['review-collection'], collapsed && s['is-collapsed'])}
      aria-labelledby={`${id}-title`}
    >
      <header>
        <h2 id={`${id}-title`}>{group.title}</h2>
        <span class={s['review-count']}>{group.storyIds.length}</span>
        <Tool
          className={s['review-toggle']}
          aria-expanded={collapsed ? 'false' : 'true'}
          aria-controls={id}
          title={t('Collapse')}
          onClick={() => setCollapsed(!collapsed)}
        >
          <Icon name={ChevronRightIcon} size="l" />
        </Tool>
      </header>
      <p class={s['review-rationale']}>{group.rationale}</p>
      <div id={id} class={s['review-grid']}>
        {cards.map(({ storyId, place }) => (
          <Card
            key={place}
            entry={view.index.entries[storyId]}
            id={storyId}
            globals={view.globals}
            onOpen={() => view.open(place)}
          />
        ))}
      </div>
    </section>
  );
}

const count = (groups: Review['collections']): number =>
  groups.reduce((n, group) => n + group.storyIds.length, 0);

/**
 * A play function that focuses something in a preview scrolls this page to it, too: goes back to
 * where the reader was, and takes the focus from the preview.
 */
function useSteadyScroll(): void {
  useEffect(() => {
    let top = 0;
    const onScroll = ({ target }: Event): void => {
      if (!(target instanceof HTMLElement)) return;
      const focused = document.activeElement;
      if (focused instanceof HTMLIFrameElement && target.contains(focused)) {
        focused.blur();
        target.scrollTop = top;
      } else top = target.scrollTop;
    };
    document.addEventListener('scroll', onScroll, true);
    return () => document.removeEventListener('scroll', onScroll, true);
  }, []);
}

function Review({ view, review }: { view: ReviewView; review: NonNullable<ReviewView['review']> }) {
  useSteadyScroll();
  const n = count(review.collections);
  const groups = review.collections.map((group, i) => ({
    group,
    first: count(review.collections.slice(0, i)),
  }));
  const when = ago(review.createdAt);
  const leave = t('Close review screen');
  return (
    <div class={s['review']}>
      <header class={s['review-header']}>
        <Tool title={leave} aria-label={leave} onClick={view.close}>
          <Icon name={ChevronLeftIcon} size="l" />
        </Tool>
        <div>
          <h1>{review.title}</h1>
          <p class={s['review-meta']}>
            {t(
              n === 1
                ? 'Showing {n} story for quick review'
                : 'Showing {n} stories for quick review',
              { n },
            )}
            {when === '' ? '' : ` • ${when}`}
          </p>
        </div>
        <Button onClick={() => void view.dismiss()}>{t('Dismiss')}</Button>
      </header>
      <Banner view={view} />
      <div class={s['review-summary']}>
        <strong>{`${t('Summary:')} `}</strong>
        <InlineMarkdown text={review.description} />
      </div>
      {groups.map(({ group, first }) => (
        <Group key={first} view={view} group={group} first={first} />
      ))}
      <p class={s['review-footer']}>
        {t(
          n === 1
            ? 'This review shows the {n} story most relevant for you to spot-check right now.'
            : 'This review shows the {n} stories most relevant for you to spot-check right now.',
          { n },
        )}{' '}
        {t('Because this is AI-curated, results may be inaccurate or incomplete.')}
      </p>
    </div>
  );
}

export function ReviewPage({ view }: { view: ReviewView }) {
  const { review } = view;
  // Another review starts anew, with all its groups open
  if (review !== null) return <Review key={review.createdAt} view={view} review={review} />;
  return (
    <div class={cx(s['review'], s['is-empty'])}>
      {view.pending ? (
        <Banner view={view} />
      ) : (
        <p class={s['review-waiting']}>{t('Waiting for the agent to display a review…')}</p>
      )}
    </div>
  );
}

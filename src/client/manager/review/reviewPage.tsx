/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The review page (`?path=/review/`): the review's title and summary, its groups of stories as
 * live previews, and banners for a newer review and for files changed since this one was made. In a
 * catalog built with `--review` it lists the stories that a branch changed, and which were seen.
 */
import { useEffect, useId, useState } from '#preact';
import { cx } from '#ui';
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, CopyIcon, WarningIcon } from '#ui/icons';
import { Button, Tool } from '#ui/jsx';

import type { IndexEntry, StoryIndex } from '../../../types';
import { t } from '../../i18n';
import { Icon } from '../icon';
import { InlineMarkdown } from '../inlineMarkdown';
import { ago } from '../relativeTime';
import { copy } from '../ui';
import { Points } from './compareView';

import s from './review.module.css';

type Collection = { title: string; rationale: string; storyIds: string[] };

export type ReviewView = {
  review: {
    title: string;
    description: string;
    collections: Collection[];
    createdAt?: number;
    stale?: boolean;
  } | null;
  /** The review is the list of a branch's changes, not an agent's. */
  changed?:
    | {
        /** Changed files that every story uses. */
        shared: string[];
        /** Changed files that no story uses. */
        unreachable: string[];
        seen: ReadonlySet<string>;
      }
    | undefined;
  /** Chooses the point in the past whose changes are listed, when the catalog has several. */
  points?: ((id: string) => void) | undefined;
  /** The list of changes is still on its way. */
  loading?: boolean;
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

type CardProps = {
  entry: IndexEntry | undefined;
  id: string;
  seen: boolean;
  onOpen: () => void;
};

function Card({ entry, id, seen, onOpen }: CardProps) {
  const component = entry?.title.split('/').at(-1) ?? id;
  const name = entry === undefined ? id : `${component} / ${entry.name}`;
  const label = t('Review story {name}', { name });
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
          {/* oxlint-disable-next-line react/iframe-missing-sandbox -- 中身は同じカタログの iframe.html。動かすにはスクリプトと同じオリジンの許可が要り、それでは sandbox の意味が無い */}
          <iframe
            loading="lazy"
            src={`iframe.html?id=${encodeURIComponent(id)}&viewMode=story`}
            title={name}
            tabIndex={-1}
          />
        </span>
      </button>
      <span>
        <strong>{component}</strong>
        {entry === undefined ? null : ` / ${entry.name}`}
        {seen ? (
          <span class={s['review-seen']}>
            <Icon name={CheckIcon} />
            {t('Seen')}
          </span>
        ) : null}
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

type GroupProps = { view: ReviewView; group: Collection; first: number };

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
            seen={view.changed?.seen.has(storyId) === true}
            onOpen={() => view.open(place)}
          />
        ))}
      </div>
    </section>
  );
}

/** Changed files whose effect the list of stories cannot show. */
function Files({ text, files }: { text: string; files: string[] }) {
  if (files.length === 0) return null;
  return (
    <div class={s['review-files']}>
      <p>{text}</p>
      <ul>
        {files.map((file) => (
          <li key={file}>
            <code>{file}</code>
          </li>
        ))}
      </ul>
    </div>
  );
}

const count = (groups: Collection[]): number =>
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
  const { changed } = view;
  const ids = new Set(review.collections.flatMap((group) => group.storyIds));
  return (
    <div class={s['review']}>
      <header class={s['review-header']}>
        <Tool
          title={t('Close review screen')}
          aria-label={t('Close review screen')}
          onClick={view.close}
        >
          <Icon name={ChevronLeftIcon} size="l" />
        </Tool>
        <div>
          <h1>{review.title}</h1>
          <p class={s['review-meta']}>
            {changed === undefined
              ? t(
                  n === 1
                    ? 'Showing {n} story for quick review'
                    : 'Showing {n} stories for quick review',
                  { n },
                )
              : t('{i} of {n} seen', { i: ids.intersection(changed.seen).size, n: ids.size })}
            {when === '' ? '' : ` • ${when}`}
          </p>
        </div>
        {changed === undefined ? (
          <Button onClick={() => void view.dismiss()}>{t('Dismiss')}</Button>
        ) : null}
        {view.points === undefined ? null : <Points labelled onSource={view.points} />}
      </header>
      <Banner view={view} />
      <div class={s['review-summary']}>
        {changed === undefined ? <strong>{`${t('Summary:')} `}</strong> : null}
        <InlineMarkdown text={review.description} />
        {changed === undefined ? null : (
          <>
            <Files
              text={t('Every story uses these changed files, so look through the others too:')}
              files={changed.shared}
            />
            <Files text={t('No story uses these changed files:')} files={changed.unreachable} />
          </>
        )}
      </div>
      {groups.map(({ group, first }) => (
        <Group key={first} view={view} group={group} first={first} />
      ))}
      {changed === undefined ? (
        <p class={s['review-footer']}>
          {t(
            n === 1
              ? 'This review shows the {n} story most relevant for you to spot-check right now.'
              : 'This review shows the {n} stories most relevant for you to spot-check right now.',
            { n },
          )}{' '}
          {t('Because this is AI-curated, results may be inaccurate or incomplete.')}
        </p>
      ) : null}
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
        <p class={s['review-waiting']}>
          {view.loading === true ? null : t('Waiting for the agent to display a review…')}
        </p>
      )}
    </div>
  );
}

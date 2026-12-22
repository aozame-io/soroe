/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { Button, Icon, ToolButton } from '#ui/jsx';

import type { IndexEntry } from '../../types';
import { t } from '../i18n';

import s from './review.module.css';

type ReviewBarProps = {
  storyId: string;
  entry: IndexEntry | undefined;
  /** The place of the story in the review, and how many there are. */
  index: number;
  count: number;
  onOpen: (index: number) => void;
  onBack: () => void;
  onExit: () => void;
};

/** Over a story opened from the review: back to it, the story's place, the ones next to it. */
export function ReviewBar(props: ReviewBarProps) {
  const { storyId, entry, index, count, onOpen, onBack, onExit } = props;
  return (
    <>
      <button type="button" class={s['review-back']} onClick={onBack}>
        <Icon name="back" size="l" />
        {t('Back to review')}
      </button>
      <span class={s['review-bar-title']}>
        {entry === undefined ? storyId : `${entry.title.split('/').at(-1) ?? ''} / ${entry.name}`}
      </span>
      <span class={s['review-progress']} role="status" aria-label={t('Review progress')}>
        {t('{i} of {n}', { i: index + 1, n: count })}
        <span class={s['review-progress-track']}>
          <span
            class={s['review-progress-fill']}
            style={{ width: `${String(((index + 1) / count) * 100)}%` }}
          />
        </span>
      </span>
      <ToolButton
        icon="back"
        label={t('Previous story')}
        disabled={index === 0}
        onClick={() => onOpen(index - 1)}
      />
      <ToolButton
        icon="chevron"
        label={t('Next story')}
        disabled={index + 1 === count}
        onClick={() => onOpen(index + 1)}
      />
      <Button onClick={onExit}>{t('Exit review')}</Button>
    </>
  );
}

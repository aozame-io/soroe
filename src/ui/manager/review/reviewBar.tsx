/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { ChevronLeftIcon, ChevronRightIcon } from '#ui/icons';
import { Button, ToolButton } from '#ui/jsx';

import type { IndexEntry } from '../../../shared/types';
import { t } from '../../common/i18n';
import { Icon } from '../icon';

import s from './review.module.css';

type ReviewBarProps = {
  storyId: string;
  entry: IndexEntry | undefined;
  /** The place of the story in the review, and how many there are. */
  index: number;
  count: number;
  /** The review is the list of what changed, and the story is compared with its version from before. */
  comparing?: boolean;
  onOpen: (index: number) => void;
  onBack: () => void;
  onExit: () => void;
};

/**
 * Over a story opened from the review: back to it, the story's place, the ones next to it. While comparing,
 * there is no place to tell: nothing keeps which stories were seen, and "7 / 15" reads as if it did.
 */
export function ReviewBar(props: ReviewBarProps) {
  const { storyId, entry, index, count, onOpen, onBack, onExit } = props;
  const comparing = props.comparing === true;
  return (
    <div class={s['review-bar-box']}>
      <Button emphasis="quiet" className={s['review-back']} onClick={onBack}>
        <Icon name={ChevronLeftIcon} size="l" />
        {t(comparing ? 'See all changes' : 'Back to review')}
      </Button>
      <div class={s['review-bar-story']}>
        <span class={s['review-bar-title']} role={comparing ? 'status' : undefined}>
          {entry === undefined ? storyId : `${entry.title.split('/').at(-1) ?? ''} / ${entry.name}`}
        </span>
        {comparing ? null : (
          <span class={s['review-progress']} role="status" aria-label={t('Review progress')}>
            {t('{i} of {n}', { i: index + 1, n: count })}
            <span class={s['review-progress-track']}>
              <span
                class={s['review-progress-fill']}
                style={{ width: `${String(((index + 1) / count) * 100)}%` }}
              />
            </span>
          </span>
        )}
        <ToolButton
          icon={<ChevronLeftIcon />}
          label={t('Previous story')}
          disabled={index === 0}
          onClick={() => onOpen(index - 1)}
        />
        <ToolButton
          icon={<ChevronRightIcon />}
          label={t('Next story')}
          disabled={index + 1 === count}
          onClick={() => onOpen(index + 1)}
        />
      </div>
      <Button onClick={onExit}>{t(comparing ? 'Stop comparing' : 'Exit review')}</Button>
    </div>
  );
}

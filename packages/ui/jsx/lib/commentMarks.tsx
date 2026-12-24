/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { MessageIcon, MessagesIcon } from '#icons';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { Tool } from '../toolbar';
import type { CommentPlace, Comments, CommentThread } from './commentTypes';
import { useWords } from './context';
import { keepFocus } from './popup';
import type { CommentsState } from './useComments';

import s from './comments.module.css';

/** From the left and the top of the element around it, which has to be `position: relative`: `40%`, `12px`. */
export type CommentSpot = { left: string; top: string };

export type CommentPinProps<Place extends CommentPlace = CommentPlace> = {
  thread: CommentThread<Place>;
  state: CommentsState<Place>;
  /** Where the tip of the pin points. Left out, it stands in the line, as beside a line of code. */
  at?: CommentSpot;
};

/** The mark of a comment in the file. A press chooses it and shows it in the list. */
export function CommentPin<Place extends CommentPlace>(props: CommentPinProps<Place>) {
  const { thread, state, at } = props;
  const isSelected = state.selected === thread.id;
  const name = state.nameOf(thread);
  return (
    <button
      type="button"
      className={cx(s['pin'], at !== undefined && s['is-placed'], isSelected && s['is-selected'])}
      style={at}
      title={name}
      aria-label={name}
      aria-pressed={ariaBool(isSelected)}
      onClick={() => state.select(thread.id)}
    >
      <Icon name={MessageIcon} size="s" />
    </button>
  );
}

export type CommentToggleProps<Place extends CommentPlace = CommentPlace> = {
  comments: Comments<Place>;
  state: CommentsState<Place>;
  disabled?: boolean;
};

/** The button in the bar of a viewer that shows the comments, with how many are open. */
export function CommentToggle<Place extends CommentPlace>(props: CommentToggleProps<Place>) {
  const { comments, state, disabled = false } = props;
  const words = useWords();
  const count = comments.threads.filter((thread) => thread.resolved !== true).length;
  return (
    <Tool
      className={s['toggle']}
      title={words.comments}
      aria-label={count === 0 ? words.comments : words.commentCount(count)}
      aria-pressed={ariaBool(state.isOpen)}
      disabled={disabled}
      onClick={state.toggle}
    >
      <Icon name={MessagesIcon} size="l" />
      {count === 0 ? null : <span className={s['count']}>{count}</span>}
    </Tool>
  );
}

export type CommentOfferProps = {
  /** Beside the end of the selected text. */
  at: CommentSpot;
  onPress: () => void;
};

/** A button beside text that was just selected in the file, to comment on it. It leaves the text selected. */
export function CommentOffer({ at, onPress }: CommentOfferProps) {
  const words = useWords();
  return (
    <button
      type="button"
      className={s['offer']}
      style={at}
      onMouseDown={keepFocus}
      onClick={onPress}
    >
      <Icon name={MessageIcon} />
      {words.commentOn}
    </button>
  );
}

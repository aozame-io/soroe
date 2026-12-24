/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CheckIcon, EllipsisIcon, PencilIcon, TrashIcon, UndoIcon } from '#icons';
import { useState } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { IconButton } from '../button';
import { MenuItem } from '../menu';
import { Avatar } from './avatar';
import { ChatText } from './chatText';
import { CommentField } from './commentField';
import type { CommentEntry, CommentPlace, Comments, CommentThread } from './commentTypes';
import { useWords } from './context';
import { useKeptFocus } from './keepFocus';
import { Menu } from './menuButton';
import { RelativeTime } from './relativeTime';
import { useSaving } from './saving';

import s from './comments.module.css';

type EntryProps<Place extends CommentPlace> = {
  entry: CommentEntry;
  thread: CommentThread<Place>;
  comments: Comments<Place>;
  /** The id of the dialog that asks before a text is deleted. */
  dialog: string;
  onDelete: (entry: CommentEntry) => void;
};

const NOBODY: readonly string[] = [];

function Entry<Place extends CommentPlace>(props: EntryProps<Place>) {
  const { entry, thread, comments, dialog, onDelete } = props;
  const { name, src, date, text, edited = false, mine = false } = entry;
  const { onEdit, people } = comments;
  const words = useWords();
  const keptRef = useKeptFocus();
  const [editing, setEditing] = useState<object | undefined>(undefined);
  const end = (): void => setEditing(undefined);
  const canEdit = mine && onEdit !== undefined;
  const canDelete = mine && comments.onDelete !== undefined;
  return (
    <li className={s['entry']}>
      <Avatar name={name} size="s" isNamed {...(src === undefined ? {} : { src })} />
      <div className={s['said']}>
        <div className={s['who']}>
          <span className={s['name']}>{name}</span>
          <span className={s['when']}>
            {date === undefined ? null : <RelativeTime date={date} />}
            {edited ? <span>{words.commentEdited}</span> : null}
          </span>
          {(canEdit || canDelete) && editing === undefined ? (
            <span className={s['more']}>
              <Menu label={words.commentActions} icon={<EllipsisIcon />} align="end">
                {canEdit ? (
                  <MenuItem
                    title={words.commentEdit}
                    icon={<PencilIcon />}
                    onClick={() => setEditing({})}
                  />
                ) : null}
                {canDelete ? (
                  <MenuItem
                    title={words.commentDelete}
                    icon={<TrashIcon />}
                    opens={dialog}
                    onClick={() => onDelete(entry)}
                  />
                ) : null}
              </Menu>
            </span>
          ) : null}
        </div>
        {editing === undefined ? (
          <p className={s['text']}>
            <ChatText mentions={people?.map((person) => person.name) ?? NOBODY}>{text}</ChatText>
          </p>
        ) : (
          <div ref={keptRef}>
            <CommentField
              label={words.commentEdit}
              value={text}
              sendLabel={words.commentSave}
              focus={editing}
              people={people}
              onSend={(next) => (next === text ? undefined : onEdit?.(next, entry, thread))}
              onSent={end}
              onCancel={end}
            />
          </div>
        )}
      </div>
    </li>
  );
}

export type CommentCardProps<Place extends CommentPlace> = {
  thread: CommentThread<Place>;
  comments: Comments<Place>;
  /** Where it is, in words: `Page 3`. */
  place: string;
  /** What it was about is not in the file any more. */
  isLost: boolean;
  isSelected: boolean;
  /** The person chose it: it opens, and its place comes into sight. */
  onSelect: () => void;
  onResolved: (resolved: boolean) => void;
  dialog: string;
  onDelete: (entry: CommentEntry) => void;
};

/** A comment with its replies. Chosen, it shows all of them and a field for another. */
export function CommentCard<Place extends CommentPlace>(props: CommentCardProps<Place>) {
  const { thread, comments, place, isLost, isSelected, onSelect, onResolved } = props;
  const { dialog, onDelete } = props;
  const { entries, resolved = false } = thread;
  const { onResolve, onReply } = comments;
  const words = useWords();
  const saving = useSaving();
  const keptRef = useKeptFocus();
  const shown = isSelected ? entries : entries.slice(0, 1);
  const rest = entries.length - shown.length;
  const quote = thread.place.quote?.text;
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- a shortcut for the pointer: the button in it does the same
    <li
      ref={keptRef}
      className={cx(s['card'], isSelected && s['is-selected'])}
      data-comment={thread.id}
      onClick={(e: { target: unknown }) => {
        const isOnControl =
          e.target instanceof Element && e.target.closest('button, a, textarea, summary') !== null;
        if (!isSelected && !isOnControl) onSelect();
      }}
    >
      <div className={s['head']}>
        <button
          type="button"
          className={s['place']}
          aria-expanded={ariaBool(isSelected)}
          onClick={onSelect}
        >
          <span>{place}</span>
          {quote === undefined ? null : <q className={s['quote']}>{quote}</q>}
        </button>
        {onResolve === undefined ? null : (
          <IconButton
            icon={resolved ? <UndoIcon /> : <CheckIcon />}
            label={resolved ? words.commentReopen : words.commentResolve}
            busy={saving.isBusy}
            onClick={() =>
              saving.run(
                () => onResolve(thread, !resolved),
                () => onResolved(!resolved),
              )
            }
          />
        )}
      </div>
      {isLost ? <p className={s['lost']}>{words.commentLost}</p> : null}
      <ul className={s['entries']}>
        {shown.map((entry) => (
          <Entry key={entry.id} {...{ entry, thread, comments, dialog, onDelete }} />
        ))}
      </ul>
      <div className={s['failed']} role="alert">
        {saving.hasFailed ? words.commentFailed : null}
      </div>
      {rest > 0 ? (
        <button type="button" className={s['rest']} onClick={onSelect}>
          {words.replies(rest)}
        </button>
      ) : null}
      {isSelected && onReply !== undefined ? (
        <CommentField
          label={words.commentReply}
          sendLabel={words.commentReply}
          people={comments.people}
          onSend={(text) => onReply(text, thread)}
        />
      ) : null}
    </li>
  );
}

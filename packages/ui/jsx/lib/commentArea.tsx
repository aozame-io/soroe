/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { CloseIcon, MessagesIcon, PlusIcon } from '#icons';
import { useEffect, useId, useRef, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { Button, IconButton } from '../button';
import { Empty } from '../feedback';
import { SegmentedControl } from '../toggle';
import { CommentCard } from './commentCard';
import { CommentField } from './commentField';
import type { CommentEntry, CommentPlace, Comments, CommentThread } from './commentTypes';
import { useWords } from './context';
import { VisuallyHidden } from './layout';
import { LoadLine } from './loadParts';
import { loadState } from './loadState';
import { ConfirmDialog } from './modals';
import { keepFocus } from './popup';
import { useSaving } from './saving';
import { innerOf, type CommentsState } from './useComments';

import s from './comments.module.css';

export type CommentAreaProps<Place extends CommentPlace = CommentPlace> = {
  /** The comments, as the app gave them to the viewer. Without them only the file is drawn. */
  comments: Comments<Place> | undefined;
  /** What `useComments` gives. The marks in the file use the same. */
  state: CommentsState<Place>;
  /** A place in words: `Page 3`, `Line 12`. Without a thread it is that of a new comment. */
  placeLabel: (place: Place, thread?: CommentThread<Place>) => string;
  /** Where a thread is in the file, as a number: the list is in this order. Left out, as the app gives them. */
  orderOf?: (thread: CommentThread<Place>) => number;
  /** Whether what a thread was about is gone from the file. It stays in the list, which says so. */
  isLost?: (thread: CommentThread<Place>) => boolean;
  /** A thread was chosen in the list: bring its place into sight. */
  onShow: (thread: CommentThread<Place>) => void;
  /**
   * The button for a new comment was pressed. Call `state.start` with what is selected in the file, or
   * `state.pick(true)` to have the person point at it.
   */
  onNew: () => void;
  /** What to do while pointing: `Press where the comment goes.` */
  pickHint: string;
  /** A place that needs no pointing, for the keyboard: the page, the chosen cell. */
  whole?: { label: string; place: Place } | undefined;
  /** The file. It gets the height and the width that the list leaves. */
  children: ReactNode;
};

type PanelProps<Place extends CommentPlace> = Omit<CommentAreaProps<Place>, 'comments'> & {
  comments: Comments<Place>;
};

type Shown = 'open' | 'resolved';

/** The list beside the file, with a field for a new comment below. */
function CommentPanel<Place extends CommentPlace>(props: PanelProps<Place>) {
  const { comments, state, placeLabel, orderOf, isLost, onShow, onNew } = props;
  const { threads, onAdd, onDelete, onRetry } = comments;
  const words = useWords();
  const dialog = useId();
  const load = loadState(words, comments);
  const panelRef = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<Shown>('open');
  const [said, setSaid] = useState('');
  const [doomed, setDoomed] = useState<
    { entry: CommentEntry; thread: CommentThread<Place> } | undefined
  >(undefined);
  const deleting = useSaving();
  const inner = innerOf(state);
  const focus = inner?.focus;
  const { isOpen, draft, isPicking } = state;

  const resolved = threads.filter((thread) => thread.resolved === true);
  // With nothing left under `Resolved` there is no way back to the others
  const now: Shown = resolved.length === 0 ? 'open' : filter;
  const listed = now === 'resolved' ? resolved : threads.filter((one) => one.resolved !== true);
  const ordered =
    orderOf === undefined ? listed : listed.toSorted((a, b) => orderOf(a) - orderOf(b));

  const cardOf = (id: string): HTMLElement | undefined =>
    [...(panelRef.current?.querySelectorAll<HTMLElement>('[data-comment]') ?? [])].find(
      (card) => card.dataset['comment'] === id,
    );
  useEffect(() => {
    if (focus === undefined) return;
    const card = cardOf(focus.id);
    card?.scrollIntoView({ block: 'nearest' });
    // Somebody may be in its field already: a press there can come before this
    if (card?.contains(document.activeElement) === false)
      card.querySelector('button')?.focus({ preventScroll: true });
  }, [focus]);
  // The button that started it was hidden meanwhile, on a small screen
  const wasPickingRef = useRef(false);
  useEffect(() => {
    if (wasPickingRef.current && !isPicking && isOpen && draft === undefined)
      panelRef.current?.querySelector<HTMLElement>('[data-new]')?.focus();
    wasPickingRef.current = isPicking;
  }, [isPicking, isOpen, draft]);
  /** What was written or deleted is gone with the button for it: the keyboard goes on in the list. */
  const settle = (told: string): void => {
    setSaid(told);
    panelRef.current?.focus();
  };

  return (
    <section
      ref={panelRef}
      className={s['panel']}
      aria-label={words.comments}
      tabIndex={-1}
      hidden={!isOpen}
    >
      <div className={s['bar']}>
        <span className={s['title']}>{words.comments}</span>
        {onAdd === undefined ? null : (
          <span onMouseDown={keepFocus} role="none">
            <IconButton icon={<PlusIcon />} label={words.commentAdd} data-new="" onClick={onNew} />
          </span>
        )}
        <IconButton icon={<CloseIcon />} label={words.close} onClick={state.toggle} />
      </div>
      {resolved.length === 0 ? null : (
        <SegmentedControl<Shown>
          className={s['filter']}
          label={words.commentsShown}
          items={[
            { id: 'open', title: words.commentsOpen },
            { id: 'resolved', title: words.commentsResolved },
          ]}
          selected={now}
          onSelect={setFilter}
        />
      )}
      <div className={s['scroll']} aria-busy={load.busy}>
        <LoadLine state={load} onRetry={onRetry} />
        {ordered.length === 0 && load.said === null ? (
          <Empty icon={<MessagesIcon />} title={words.commentsNone} />
        ) : (
          <ul className={s['cards']}>
            {ordered.map((thread) => (
              <CommentCard
                key={thread.id}
                thread={thread}
                comments={comments}
                place={placeLabel(thread.place, thread)}
                isLost={isLost?.(thread) ?? false}
                isSelected={state.selected === thread.id}
                onSelect={() => {
                  inner?.choose(thread.id);
                  onShow(thread);
                }}
                onResolved={(isDone) => {
                  if (state.selected === thread.id) state.select(undefined);
                  setSaid(isDone ? words.commentIsResolved : words.commentIsOpen);
                }}
                dialog={dialog}
                onDelete={(entry) => {
                  deleting.reset();
                  setDoomed({ entry, thread });
                }}
              />
            ))}
          </ul>
        )}
      </div>
      {draft === undefined || onAdd === undefined ? null : (
        <div className={s['draft']}>
          <div className={s['place']}>
            <span>{placeLabel(draft)}</span>
            {draft.quote === undefined ? null : <q className={s['quote']}>{draft.quote.text}</q>}
          </div>
          <CommentField
            label={words.commentNew}
            sendLabel={words.commentSend}
            focus={draft}
            people={comments.people}
            onSend={(text) => onAdd(text, draft)}
            onSent={() => {
              state.stop();
              setFilter('open');
              settle(words.commentAdded);
            }}
            onCancel={() => {
              state.stop();
              settle('');
            }}
          />
        </div>
      )}
      <VisuallyHidden status>{said}</VisuallyHidden>
      {onDelete === undefined ? null : (
        <ConfirmDialog
          id={dialog}
          title={words.commentDeleteAsk}
          description={doomed?.entry.text ?? ''}
          confirmLabel={words.commentDelete}
          busy={deleting.isBusy}
          error={deleting.hasFailed ? words.commentFailed : null}
          onConfirm={() => {
            if (doomed === undefined) return;
            deleting.run(
              () => onDelete(doomed.entry, doomed.thread),
              () => {
                // A dialog gives the keyboard back as it closes, to a button that is gone: so it closes first
                panelRef.current?.querySelector('dialog')?.close();
                settle(words.commentDeleted);
              },
            );
          }}
        />
      )}
      {/* Read with the rest while it loads */}
      <VisuallyHidden status>{load.said}</VisuallyHidden>
    </section>
  );
}

/**
 * Around the file in a viewer: the comments on it in a list at the side, and below it where there is no room.
 * The viewer draws the marks in the file and knows the places; this draws the rest, the same in every viewer.
 */
export function CommentArea<Place extends CommentPlace>(props: CommentAreaProps<Place>) {
  const { comments, state, pickHint, whole, children } = props;
  const words = useWords();
  const hintId = useId();
  const hintRef = useRef<HTMLDivElement>(null);
  const { pick } = state;
  const isPicking = state.isPicking && comments?.onAdd !== undefined;
  useEffect(() => {
    if (!isPicking) return undefined;
    hintRef.current?.querySelector('button')?.focus();
    // Wherever the keyboard is: it may be in the file, looking for the place
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      pick(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isPicking, pick]);
  return (
    <div className={cx(s['area'], isPicking && s['is-picking'])}>
      <div className={s['split']}>
        <div className={s['content']}>
          {isPicking ? (
            <div
              key="hint"
              ref={hintRef}
              className={s['hint']}
              role="group"
              aria-labelledby={hintId}
            >
              <span id={hintId}>{pickHint}</span>
              {whole === undefined ? null : (
                <Button size="s" onClick={() => state.start(whole.place)}>
                  {whole.label}
                </Button>
              )}
              <Button size="s" quiet onClick={() => pick(false)}>
                {words.cancel}
              </Button>
            </div>
          ) : null}
          {/* With a name: hono/jsx else takes the hint for it, and the viewer loses what it put in here */}
          <div key="file" className={s['file']}>
            {children}
          </div>
        </div>
        {comments === undefined ? null : <CommentPanel {...props} comments={comments} />}
      </div>
    </div>
  );
}

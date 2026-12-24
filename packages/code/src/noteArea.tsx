/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import type { ReactNode } from '#jsx';
import {
  CommentArea,
  CommentOffer,
  CommentPin,
  VisuallyHidden,
  type Comments,
  type CommentThread,
} from '#soroe-ui';

import { cx, styleOf } from './cx';
import { heightOf, type LinePlace, type LineSpan } from './places';
import type { Notes } from './useNotes';
import type { CodeWords } from './words';

import s from './code.module.css';

/** The marks of the comments on a line. The place for them is there on every line, so that the numbers stay in line. */
export function Pins<Place extends LinePlace>({ notes, at }: { notes: Notes<Place>; at?: string }) {
  return (
    <span className={s['pins']} style={styleOf({ '--room': String(notes.room) })}>
      {at === undefined
        ? null
        : notes
            .threadsAt(at)
            .map((thread) => <CommentPin key={thread.id} thread={thread} state={notes.state} />)}
    </span>
  );
}

export type NoteAreaProps<Place extends LinePlace> = {
  comments: Comments<Place>;
  notes: Notes<Place>;
  words: CodeWords;
  /** Says a place, whose lines are now these. */
  label: (place: Place, span: LineSpan) => string;
  /** What scrolls, with the lines in it. */
  children: ReactNode;
};

/** The lines with the list of the comments at their side. */
export function NoteArea<Place extends LinePlace>(props: NoteAreaProps<Place>) {
  const { comments, notes, words, label, children } = props;
  const { state, pointed, offer } = notes;
  const say = (place: Place, thread?: CommentThread<Place>): string => {
    const now = thread === undefined ? undefined : notes.located(thread)?.span;
    return label(place, now ?? [place.line, place.line + heightOf(place.quote) - 1]);
  };
  const begin = (): void => {
    const place = notes.selected();
    if (place === undefined) state.pick(true);
    else state.start(place);
  };
  return (
    <div className={cx(s['noted'], state.isPicking && s['is-picking'])}>
      <CommentArea
        comments={comments}
        state={state}
        placeLabel={say}
        orderOf={notes.orderOf}
        isLost={(thread) => notes.located(thread) === undefined}
        onShow={notes.show}
        onNew={begin}
        pickHint={words.pick}
        whole={
          pointed === undefined
            ? undefined
            : { label: words.commentOn(say(pointed)), place: pointed }
        }
      >
        {children}
        {offer === undefined ? null : <CommentOffer at={offer} onPress={begin} />}
      </CommentArea>
      {/* The arrow keys change the button that has the focus, which is not read again by itself */}
      <VisuallyHidden status>
        {pointed === undefined ? '' : `${say(pointed)}: ${pointed.quote?.text ?? ''}`}
      </VisuallyHidden>
    </div>
  );
}

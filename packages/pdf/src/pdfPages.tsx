/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { Button, CommentArea, CommentOffer, Spinner, type Comments } from '#soroe-ui';

import type { PdfPlace } from './commentPlaces';
import { cx } from './cx';
import type { PdfComments } from './usePdfComments';
import type { ViewerState } from './viewerTypes';
import { percentOf, type PdfWords } from './words';

import s from './pdf.module.css';

export type PdfPagesProps = {
  /** What scrolls: viewer.ts puts the pages in it. */
  scrollerRef: { current: HTMLDivElement | null };
  state: ViewerState;
  words: PdfWords;
  locale: string;
  comments: Comments<PdfPlace> | undefined;
  noted: PdfComments;
  /** Opens the file again. */
  onRetry: () => void;
};

/** The pages, with the comments on them at the side, and over them what is said while there are none. */
export function PdfPages(props: PdfPagesProps) {
  const { scrollerRef, state, words, locale, comments, noted, onRetry } = props;
  const { marksRef, located } = noted;
  const ready = state.status === 'ready';
  /** The page a comment is on now, which can be another than when it was written. */
  const pageOf = (place: PdfPlace, id: string | undefined): number => {
    const at = id === undefined ? undefined : located.get(id);
    return typeof at === 'object' ? at.page : place.page;
  };

  return (
    <CommentArea
      comments={comments}
      state={noted.state}
      placeLabel={(place, thread) => words.pageName(pageOf(place, thread?.id))}
      orderOf={(thread) => {
        const at = located.get(thread.id);
        return typeof at === 'object' ? at.page + at.down : thread.place.page;
      }}
      isLost={(thread) => located.get(thread.id) === 'lost'}
      onShow={(thread) => noted.show(thread.id)}
      onNew={() => {
        const place = marksRef.current?.selected();
        if (place === undefined) noted.state.pick(true);
        else noted.state.start(place);
      }}
      pickHint={words.pickHint}
      whole={{ label: words.commentOnPage(state.page), place: { page: state.page } }}
    >
      <div className={cx(s['main'], noted.state.isPicking && s['is-pointing'])}>
        {/* The pages are put in here by viewer.ts: nothing is drawn inside */}
        <div
          ref={scrollerRef}
          className={s['pages']}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- what scrolls has to take the keyboard: the arrow keys and Page Down move the pages
          tabIndex={0}
          role="group"
          aria-label={words.document}
          aria-busy={state.status === 'loading' ? 'true' : undefined}
        />
        <div className={s['cover']} hidden={ready}>
          <p
            className={cx(s['status'], state.status === 'error' ? s['is-error'] : s['is-loading'])}
            role="status"
          >
            {state.status === 'loading' ? <Spinner /> : null}
            {state.status === 'loading' ? (
              <span>
                {words.loading}
                {state.progress === undefined || state.progress >= 1
                  ? ''
                  : ` ${percentOf(state.progress, locale)}`}
              </span>
            ) : null}
            {state.status === 'error' ? words.errors[state.error ?? 'unknown'] : null}
          </p>
          {state.status === 'error' && state.error !== 'password' ? (
            <Button onClick={onRetry}>{words.retry}</Button>
          ) : null}
        </div>
        {noted.offer === undefined ? null : (
          <CommentOffer
            at={noted.offer}
            onPress={() => {
              const place = marksRef.current?.selected();
              if (place !== undefined) noted.state.start(place);
            }}
          />
        )}
      </div>
    </CommentArea>
  );
}

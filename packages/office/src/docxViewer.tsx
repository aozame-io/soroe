/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId, useMemo, useRef } from '#jsx';
import {
  CommentArea,
  CommentOffer,
  CommentPin,
  CommentToggle,
  useLocale,
  type Comments,
} from '#soroe-ui';

import { cx } from './cx';
import { openDocument, type WordDocument } from './document';
import { Blocks } from './docxBlocks';
import { noteId, signId } from './docxIds';
import type { DocxPlace } from './docxPlaces';
import { PlaceLink, type DocxView } from './docxText';
import { useDocxComments, type DocxComments } from './useDocxComments';
import { useOpened } from './useOpened';
import { ViewerFrame, type OfficeViewerProps } from './viewerFrame';
import { wordsOf } from './words';

import s from './office.module.css';

export type DocxViewerProps = OfficeViewerProps & {
  /** The file is open. */
  onLoad?: () => void;
  /**
   * Comments on the file, which the app keeps: the threads, and what to do with a new one, a reply and the
   * rest. Left out, there is nothing about comments in the viewer.
   */
  comments?: Comments<DocxPlace>;
};

const open = (bytes: Uint8Array<ArrayBuffer>, signal: AbortSignal): Promise<WordDocument> =>
  openDocument(bytes, { signal });
const close = ({ pictures }: WordDocument): void => {
  pictures.close();
};

/** The marks of the comments: a color over the words, and a button at the edge of the paper. */
function Remarks({ noted }: { noted: DocxComments }) {
  return (
    // On white paper the colors of the light theme, in both
    <div data-soroe-theme="light">
      {noted.remarks.map(({ thread, isSelected, lines, pin }) => (
        <span key={thread?.id ?? ''}>
          {lines.map(({ left, top, width, height }, line) => (
            <span
              // oxlint-disable-next-line react/no-array-index-key -- the lines of one comment, made anew together
              key={line}
              className={cx(s['remark'], isSelected && s['is-selected'])}
              style={{
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
              }}
            />
          ))}
          {thread === undefined ? null : (
            <CommentPin
              thread={thread}
              state={noted.state}
              at={{
                left: 'calc(100% - var(--soroe-control-s) - 2px)',
                top: `calc(${pin}px + var(--soroe-control-s))`,
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
}

/** The text of a file and its notes. */
function Whole({ view }: { view: DocxView }) {
  const { document: file, words, id } = view;
  return (
    <>
      <Blocks blocks={file.blocks} view={view} counted />
      {file.notes.length === 0 ? null : (
        <section className={s['notes']} aria-label={words.notes}>
          <ol>
            {file.notes.map((blocks, note) => (
              // oxlint-disable-next-line react/no-array-index-key -- a document that is read once and never changes
              <li key={note} id={noteId(id, note)} data-block={String(file.blocks.length + note)}>
                <Blocks blocks={blocks} view={view} />
                <span data-aside="">
                  <PlaceLink to={signId(id, note)} label={words.backToText(note + 1)}>
                    ↩
                  </PlaceLink>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}

/**
 * Shows a Word file (`.docx`) to read: its headings, text, lists, tables, pictures and notes, on one long
 * sheet that is as wide as there is room. It does not copy the pages as Word prints them. Macros in the
 * file never run, and nothing outside the file is fetched.
 */
export function DocxViewer(props: DocxViewerProps) {
  const { src, withCredentials, onLoad, onError, comments, label } = props;
  const locale = useLocale(props.locale);
  const words = wordsOf(locale, props.words);
  const id = useId();
  const deskRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const { state, retry } = useOpened({
    src,
    withCredentials,
    open,
    close,
    onOpen: () => onLoad?.(),
    onError,
  });
  const file = state.status === 'ready' ? state.file : undefined;
  const noted = useDocxComments({ comments, file, deskRef, paperRef });
  const { words: own } = props;
  // Drawn once: a long file is thousands of paragraphs, and what is written in a comment changes none of them
  const whole = useMemo(
    () =>
      file === undefined ? null : (
        <Whole view={{ document: file, words: wordsOf(locale, own), id }} />
      ),
    [file, locale, own, id],
  );
  const nameOf = (block: number): string => {
    if (file === undefined) return '';
    if (block > file.blocks.length) return words.note(block - file.blocks.length);
    return file.blocks[block - 1]?.type === 'table' ? words.table : words.paragraph(block);
  };
  /** A comment can be on another paragraph now than when it was written. */
  const blockOf = (place: DocxPlace, thread: string | undefined): number => {
    const at = noted.located.get(thread ?? '');
    return typeof at === 'object' ? at.block : place.block;
  };
  return (
    <ViewerFrame
      viewer={props}
      ending="docx"
      state={state}
      retry={retry}
      words={words}
      tools={
        comments === undefined ? null : (
          <CommentToggle comments={comments} state={noted.state} disabled={file === undefined} />
        )
      }
    >
      <CommentArea
        comments={comments}
        state={noted.state}
        placeLabel={(place, thread) => nameOf(blockOf(place, thread?.id))}
        orderOf={(thread) => {
          const at = noted.located.get(thread.id);
          return typeof at === 'object' ? at.at : Number.MAX_SAFE_INTEGER;
        }}
        isLost={(thread) => noted.located.get(thread.id) === 'lost'}
        onShow={(thread) => noted.show(thread.id)}
        onNew={noted.begin}
        pickHint={words.pickHint}
        whole={
          noted.top === undefined
            ? undefined
            : { label: words.commentOn(nameOf(noted.top.block)), place: noted.top }
        }
      >
        <div
          ref={deskRef}
          className={cx(s['desk'], noted.state.isPicking && s['is-pointing'])}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- what scrolls has to take the keyboard
          tabIndex={0}
          role="group"
          aria-label={label}
        >
          <div ref={paperRef} className={s['paper']}>
            {whole}
            {file?.isCut === true ? <p className={s['hint']}>{words.cut}</p> : null}
            <Remarks noted={noted} />
          </div>
        </div>
        {noted.offer === undefined ? null : <CommentOffer at={noted.offer} onPress={noted.begin} />}
      </CommentArea>
    </ViewerFrame>
  );
}

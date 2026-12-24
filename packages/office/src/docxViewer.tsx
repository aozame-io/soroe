/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useId } from '#jsx';
import { useLocale } from '#soroe-ui';

import { openDocument, type WordDocument } from './document';
import { Blocks } from './docxBlocks';
import { noteId, signId } from './docxIds';
import { PlaceLink, type DocxView } from './docxText';
import { useOpened } from './useOpened';
import { ViewerFrame, type OfficeViewerProps } from './viewerFrame';
import { wordsOf } from './words';

import s from './office.module.css';

export type DocxViewerProps = OfficeViewerProps & {
  /** The file is open. */
  onLoad?: () => void;
};

const open = (bytes: Uint8Array<ArrayBuffer>, signal: AbortSignal): Promise<WordDocument> =>
  openDocument(bytes, { signal });
const close = ({ pictures }: WordDocument): void => {
  pictures.close();
};

/**
 * Shows a Word file (`.docx`) to read: its headings, text, lists, tables, pictures and notes, on one long
 * sheet that is as wide as there is room. It does not copy the pages as Word prints them. Macros in the
 * file never run, and nothing outside the file is fetched.
 */
export function DocxViewer(props: DocxViewerProps) {
  const { src, withCredentials, onLoad, onError } = props;
  const words = wordsOf(useLocale(props.locale), props.words);
  const id = useId();
  const { state, retry } = useOpened({
    src,
    withCredentials,
    open,
    close,
    onOpen: () => onLoad?.(),
    onError,
  });
  const view: DocxView | undefined =
    state.status === 'ready' ? { document: state.file, words, id } : undefined;
  return (
    <ViewerFrame viewer={props} ending="docx" state={state} retry={retry} words={words}>
      {view === undefined ? null : (
        <div
          className={s['desk']}
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- what scrolls has to take the keyboard
          tabIndex={0}
          role="group"
          aria-label={props.label}
        >
          <div className={s['paper']}>
            <Blocks blocks={view.document.blocks} view={view} counted />
            {view.document.notes.length === 0 ? null : (
              <section className={s['notes']} aria-label={words.notes}>
                <ol>
                  {view.document.notes.map((blocks, note) => (
                    // oxlint-disable-next-line react/no-array-index-key -- a document that is read once and never changes
                    <li key={note} id={noteId(id, note)}>
                      <Blocks blocks={blocks} view={view} />
                      <PlaceLink to={signId(id, note)} label={words.backToText(note + 1)}>
                        ↩
                      </PlaceLink>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {view.document.isCut ? <p className={s['hint']}>{words.cut}</p> : null}
          </div>
        </div>
      )}
    </ViewerFrame>
  );
}

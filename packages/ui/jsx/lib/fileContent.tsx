/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';

import { useLocale, useWords } from './context';
import {
  bytesOf,
  decodeText,
  MAX_BYTES,
  TooLargeError,
  type FileSource,
  type FileViewer,
} from './fileReading';
import type { FileItem } from './files';
import { LoadError, Loading } from './loadParts';
import { Progress } from './progress';
import type { ReadProgress } from './readFile';

import s from './fileContent.module.css';

export type FileContentProps = {
  /** The file. Another `id` is read anew. */
  file: FileItem;
  /** Its address, what fetches it, or the file itself. */
  source: FileSource;
  /** What shows it. */
  viewer: FileViewer;
};

type State =
  | { is: 'loading'; progress?: ReadProgress }
  | { is: 'ready'; bytes: Uint8Array<ArrayBuffer> }
  | { is: 'failed' }
  | { is: 'tooLarge' };

function Read({ file, source, viewer }: FileContentProps) {
  const words = useWords();
  const locale = useLocale(undefined);
  const { maxBytes = MAX_BYTES } = viewer;
  const [state, setState] = useState<State>({ is: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const askedRef = useRef({ source, maxBytes, size: file.size });
  useEffect(() => {
    askedRef.current = { source, maxBytes, size: file.size };
  });
  useEffect(() => {
    const stop = new AbortController();
    const { signal } = stop;
    const put = (next: State): void => {
      if (!signal.aborted) setState(next);
    };
    const run = async (): Promise<void> => {
      const { source: from, maxBytes: most, size = 0 } = askedRef.current;
      try {
        // Known before it is fetched
        if (size > most) throw new TooLargeError();
        const bytes = await bytesOf(from, most, signal, (progress) =>
          put({ is: 'loading', progress }),
        );
        put({ is: 'ready', bytes });
      } catch (error) {
        put({ is: error instanceof TooLargeError ? 'tooLarge' : 'failed' });
      }
    };
    void run();
    return () => stop.abort();
  }, [attempt]);

  if (state.is === 'ready') return <Shown bytes={state.bytes} {...{ file, viewer, locale }} />;
  if (state.is === 'tooLarge') return <p className={s['says']}>{words.fileTooLarge}</p>;
  if (state.is === 'failed')
    return (
      <div className={s['says']}>
        <LoadError
          block
          onRetry={() => {
            setState({ is: 'loading' });
            setAttempt((count) => count + 1);
          }}
        >
          {words.fileFailed}
        </LoadError>
      </div>
    );
  const { received = 0, total } = state.progress ?? {};
  return (
    <div className={s['says']} aria-busy="true">
      <Loading block />
      {total === undefined || received === 0 ? null : (
        <Progress label={words.loading} value={received} max={total} />
      )}
    </div>
  );
}

type ShownProps = Pick<FileContentProps, 'file' | 'viewer'> & {
  bytes: Uint8Array<ArrayBuffer>;
  locale: string | undefined;
};

/** Apart, so that a text is decoded once and not each time something around it changes. */
function Shown({ bytes, file, viewer, locale }: ShownProps): ReactNode {
  const { read } = viewer;
  const text = useMemo(
    () => (read === 'text' ? decodeText(bytes, locale) : ''),
    [bytes, locale, read],
  );
  return <>{viewer.read === 'text' ? viewer.view(text, file) : viewer.view(bytes, file)}</>;
}

/**
 * What is in a file, read and given to a viewer. It says that the file is on its way, that it did not
 * come, and that it is too large. `FilePreview` uses it; alone it is for a file in a page.
 */
export function FileContent(props: FileContentProps) {
  return <Read key={props.file.id} {...props} />;
}

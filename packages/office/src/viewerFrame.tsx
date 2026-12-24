/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { DownloadIcon } from '#icons';
import type { ReactNode } from '#jsx';
import { Button, Spinner, ToolButton } from '#soroe-ui';

import { cx } from './cx';
import type { OfficeError } from './errors';
import type { OfficeSource } from './load';
import { fileNameOf, saveBytes } from './save';
import type { Opened } from './useOpened';
import type { OfficeOwnWords, OfficeWords } from './words';

import s from './office.module.css';

/** What both viewers take. */
export type OfficeViewerProps = {
  /** The file: its address, or its bytes (`Uint8Array`, `ArrayBuffer`, `Blob`). Keep the same object while the file is the same. */
  src: OfficeSource;
  /** What the file is, in a few words: the name of the viewer for screen readers. */
  label: string;
  /** A button that saves the file. A text is the name of the saved file. */
  download?: boolean | string;
  /** Sends the app's cookies along when the file is on another origin. */
  withCredentials?: boolean;
  /** The file could not be shown. `error.kind` says why: `missing`, `network`, `invalid`, `password`, `old`, `large`… */
  onError?: (error: OfficeError) => void;
  /** A locale for the words, the numbers and the days, such as `ja`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** Words of your own in place of ours: `{ download: 'Save' }`. */
  words?: OfficeOwnWords;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

export type ViewerFrameProps = {
  viewer: OfficeViewerProps;
  /** The ending of a saved file that has no name. */
  ending: string;
  state: Opened<unknown>;
  retry: () => void;
  words: OfficeWords;
  /** Buttons in the bar, before that for saving. */
  tools?: ReactNode;
  children: ReactNode;
};

/** What the viewers have around the file: the bar, and what is said while there is nothing to show. */
export function ViewerFrame(props: ViewerFrameProps) {
  const { viewer, ending, state, retry, words, tools = null, children } = props;
  const { label, src, download = false, className } = viewer;
  return (
    <section
      className={cx(s['viewer'], className)}
      aria-label={label}
      aria-busy={state.status === 'loading' ? 'true' : undefined}
    >
      {download === false && tools === null ? null : (
        <div className={s['bar']} role="group" aria-label={words.tools}>
          {tools}
          {download === false ? null : (
            <ToolButton
              icon={<DownloadIcon />}
              label={words.download}
              disabled={state.status !== 'ready'}
              onClick={() => {
                if (state.status === 'ready')
                  saveBytes(state.bytes, fileNameOf(download, src, ending));
              }}
            />
          )}
        </div>
      )}
      <div className={s['main']}>
        {state.status === 'ready' ? children : null}
        <div className={s['cover']} hidden={state.status === 'ready'}>
          <p
            className={cx(s['status'], state.status === 'loading' && s['is-loading'])}
            role="status"
          >
            {state.status === 'loading' ? <Spinner /> : null}
            {state.status === 'loading' ? <span>{words.loading}</span> : null}
            {state.status === 'error' ? words.errors[state.kind] : null}
          </p>
          {state.status === 'error' && ['missing', 'network', 'unknown'].includes(state.kind) ? (
            <Button onClick={retry}>{words.retry}</Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

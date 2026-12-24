/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { cx } from '../../src/dom';
import { useWords } from './context';
import type { Transfer, TransferWords } from './transfer';
import { TransferList, TransferRow, TransferSaid } from './transferParts';

import s from './transfer.module.css';

/** What is being downloaded: on its way (`busy`), arrived (`done`), or not arrived (`error`). */
export type Download = Transfer;

type DownloadCalls<T extends Download> = {
  /** With it, a download that is on its way can be stopped. */
  onCancel?: (item: T) => void;
  /** With it, a download with an `error` gets a button that starts it again. */
  onRetry?: (item: T) => void;
  /** With it, a download that is not on its way can be taken away. */
  onRemove?: (item: T) => void;
  className?: string | undefined;
};

export type DownloadListProps<T extends Download = Download> = DownloadCalls<T> & {
  /** What the list is, for screen readers: `Downloads`. */
  label: string;
  items: readonly T[];
};

export type DownloadStatusProps<T extends Download = Download> = DownloadCalls<T> & {
  /** The download to show. Without one it takes no room. Keep the part itself on the page: it says the end. */
  item: T | undefined;
};

function useDownloadWords(): TransferWords {
  const {
    downloading: going,
    downloaded: arrived,
    downloadDone: done,
    cancelDownload: stop,
  } = useWords();
  return { going, arrived, done, stop };
}

/**
 * What is being downloaded: how far each has come, which ones failed, and buttons to stop, to try
 * again and to take away. It fetches nothing: `useDownloads` or the app does.
 */
export function DownloadList<T extends Download>(props: DownloadListProps<T>) {
  const { label, items, onCancel, onRetry, onRemove, className } = props;
  const words = useDownloadWords();
  return <TransferList {...{ label, items, words, onCancel, onRetry, onRemove, className }} />;
}

/** One download in a narrow place, such as a bar of buttons: the same as a row of a `DownloadList`. */
export function DownloadStatus<T extends Download>(props: DownloadStatusProps<T>) {
  const { item, onCancel, onRetry, onRemove, className } = props;
  const words = useDownloadWords();
  return (
    <div className={cx(item !== undefined && s['alone'], className)} tabIndex={-1}>
      {item === undefined ? null : (
        <TransferRow {...{ item, words, onCancel, onRetry, onRemove }} />
      )}
      <TransferSaid items={item === undefined ? [] : [item]} words={words} />
    </div>
  );
}

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useWords } from './context';
import type { Transfer } from './transfer';
import { TransferList } from './transferParts';

/** A file in an `UploadList`: only chosen, on its way (`busy`), sent (`done`), or not sent (`error`). */
export type Upload = Transfer;

export type UploadListProps<T extends Upload = Upload> = {
  /** What the files are, for screen readers: `Attachments`. */
  label: string;
  items: readonly T[];
  /** With it, a file that is on its way can be stopped. */
  onCancel?: (item: T) => void;
  /** With it, a file with an `error` gets a button that sends it again. */
  onRetry?: (item: T) => void;
  /** With it, a file that is not on its way can be taken off the list. */
  onRemove?: (item: T) => void;
  className?: string | undefined;
};

/**
 * The files that were chosen, below a `DropZone` or a `FileField`: how far each has come, which ones
 * failed, and buttons to stop, to try again and to take away. It sends nothing: the app does.
 */
export function UploadList<T extends Upload>(props: UploadListProps<T>) {
  const { label, items, onCancel, onRetry, onRemove, className } = props;
  const { uploading: going, uploaded: arrived, uploadDone: done, cancelUpload: stop } = useWords();
  const words = { going, arrived, done, stop };
  return <TransferList {...{ label, items, words, onCancel, onRetry, onRemove, className }} />;
}

/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { accepts } from './accepts';
import { inputOf, type FieldEvent } from './input';
import { FileField } from './textFields';

import s from './dropZone.module.css';

export type DropZoneProps = {
  /** What to put in it: `Drop pictures here, or choose them`. */
  title: string;
  /** More about it, such as the kinds and the size. */
  hint?: ReactNode;
  /** As in HTML: `image/*,.pdf`. */
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  onFiles: (files: File[]) => void;
  /** Files that were dropped and that `accept` does not take. Say so, with a `Notice`. */
  onRefuse?: (files: File[]) => void;
};

/** What is used of a drag event, which each framework types in its own way. */
type DragOf = {
  preventDefault: () => void;
  currentTarget: unknown;
  dataTransfer: DataTransfer | null;
  relatedTarget: EventTarget | null;
};
const hasFiles = (e: DragOf): boolean => e.dataTransfer?.types.includes('Files') === true;

/**
 * A place to drop files on. In it is the browser's own button to choose them, for those who do not
 * drag. When there is no room, use a `FileField`: files can be dropped on that too.
 */
export function DropZone(props: DropZoneProps) {
  const { title, hint, accept = '', multiple = false, disabled = false, onFiles, onRefuse } = props;
  const [over, setOver] = useState(false);
  const take = (files: File[]): void => {
    const good = files.filter((file) => accepts(file, accept)).slice(0, multiple ? undefined : 1);
    const refused = files.filter((file) => !good.includes(file));
    if (good.length > 0) onFiles(good);
    if (refused.length > 0) onRefuse?.(refused);
  };
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- 落とすのはマウスだけの近道。キーと読み上げは中の欄を使う
    <div
      className={cx(s['zone'], over && s['is-over'])}
      role="group"
      aria-label={title}
      onDragOver={(e: DragOf) => {
        if (disabled || !hasFiles(e)) return;
        e.preventDefault(); // else the browser does not let it be dropped
        setOver(true);
      }}
      onDragLeave={(e: DragOf) => {
        const isInside =
          e.currentTarget instanceof Node &&
          e.relatedTarget instanceof Node &&
          e.currentTarget.contains(e.relatedTarget);
        if (!isInside) setOver(false);
      }}
      onDrop={(e: DragOf) => {
        if (!hasFiles(e)) return;
        e.preventDefault(); // else the browser leaves the page to open the file
        setOver(false);
        if (!disabled) take([...(e.dataTransfer?.files ?? [])]);
      }}
    >
      <span className={s['title']}>{title}</span>
      <FileField
        aria-label={title}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(e: FieldEvent) => {
          const input = inputOf(e);
          take([...(input?.files ?? [])]);
          if (input !== null) input.value = ''; // so that the same file can be chosen again
        }}
      />
      {hint === undefined ? null : <span className={s['hint']}>{hint}</span>}
    </div>
  );
}
